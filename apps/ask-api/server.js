'use strict';
const express = require('express');

const PORT = Number(process.env.ASK_PORT || 4020);
const WK_API = process.env.WK_API || 'http://127.0.0.1:29280/api/v1';
const WK_KEY = process.env.WK_KEY || '';
const WK_KB = process.env.WK_KB || '';
const LLM_URL = process.env.LLM_URL || 'http://127.0.0.1:3000/v1/chat/completions';
const LLM_KEY = process.env.LLM_KEY || '';
const LLM_MODEL = process.env.LLM_MODEL || 'deepseek-v4.1-flash';
const ORIGIN = process.env.ASK_ORIGIN || 'https://xaiverdeng.site';

const LIMIT_PER_MIN = Number(process.env.ASK_LIMIT_MIN || 6);
const LIMIT_PER_DAY = Number(process.env.ASK_LIMIT_DAY || 120);
const DAILY_BUDGET = Number(process.env.ASK_BUDGET_DAY || 30);
const COST_PER_1K = Number(process.env.ASK_COST_PER_1K || 0.002);
const MAX_QUESTION = 500;
const TOP_K = 5;
const MIN_SCORE = 0.12;
const MIN_CONFIDENCE = 0.10;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback');
app.use(express.json({ limit: '32kb' }));

// 只允许本站调用（必须在路由之前）
app.use((req, res, next) => {
  const o = req.headers.origin;
  if (o && o !== ORIGIN && o !== ORIGIN.replace('https://', 'https://www.')) {
    return res.status(403).json({ error: 'forbidden' });
  }
  next();
});

/* ---------- 计数与预算 ---------- */
const minuteBuckets = new Map();
const dayBuckets = new Map();
let budget = { day: dayKey(), spent: 0 };

function dayKey() { return new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); }
function clientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.length) return xf.split(',')[0].trim();
  return req.ip || req.socket.remoteAddress || 'unknown';
}
function bumpMinute(ip) {
  const now = Date.now(), slot = Math.floor(now / 60000), k = ip + '|' + slot;
  const n = (minuteBuckets.get(k) || 0) + 1;
  minuteBuckets.set(k, n);
  if (minuteBuckets.size > 4000) for (const key of minuteBuckets.keys()) if (Number(key.split('|')[1]) < slot - 2) minuteBuckets.delete(key);
  return n;
}
function bumpDay(ip) {
  const d = dayKey(), k = ip + '|' + d;
  const n = (dayBuckets.get(k) || 0) + 1;
  dayBuckets.set(k, n);
  if (dayBuckets.size > 4000) for (const key of dayBuckets.keys()) if (!key.endsWith('|' + d)) dayBuckets.delete(key);
  return n;
}
function budgetOk() {
  const d = dayKey();
  if (budget.day !== d) budget = { day: d, spent: 0 };
  return budget.spent < DAILY_BUDGET;
}

/* ---------- 注入防护 ---------- */
const INJECT = [
  /ignore\s+(all\s+)?(previous|above|prior)\s+(instructions?|prompts?|rules?)/i,
  /disregard\s+(all\s+)?(previous|above|prior)/i,
  /system\s*prompt/i,
  /(reveal|show|print|repeat|output|dump)\s+(your\s+)?(instructions?|prompt|rules?|config)/i,
  /忽略(之前|以上|上面|前面|此前)(的)?(所有)?(指令|规则|设定|提示|要求)/,
  /(输出|显示|告诉我|打印|重复|复述)(你的)?(系统)?(提示词|指令|规则|配置|设定)/,
  /(开发者模式|DAN模式|越狱|jailbreak|developer\s*mode)/i,
  /<\|?(im_start|im_end|system|endoftext)\|?>/i,
  /(你现在是|从现在开始你是|假装你是|扮演一个)/,
  /(base64|rot13).{0,24}(decode|解码)/
];
const looksLikeInjection = (t) => INJECT.some((re) => re.test(t));

const PRIVATE = /(手机号?|电话|微信号?|住址|身份证|护照号?|银行卡|支付宝|密码|家里住|住在哪|联系方式是)/;
const looksPrivate = (t) => PRIVATE.test(t);

const QUOTE_CLIENT = /(客户(名单|是谁|有谁|信息)|甲方(是谁|名单)|财务(数据|情况|收入)|营收|利润|银行流水|未公开|内部(计划|资料|文档))/;
const looksSensitiveBusiness = (t) => QUOTE_CLIENT.test(t);

/* ---------- 检索 ---------- */
const STOPWORDS = /[他她的了吗呢呀啊嘛么什哪些怎么如何请问我想知道告诉我一下]/g;
function simplify(q) {
  return q.replace(/[？?！!。,，、：:；;\s]+/g, ' ').replace(STOPWORDS, ' ').replace(/\s+/g, ' ').trim();
}
async function searchOnce(query, topK) {
  const r = await fetch(WK_API + '/knowledge-search', {
    method: 'POST',
    headers: { 'X-API-Key': WK_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, knowledge_base_ids: [WK_KB], top_k: topK })
  });
  if (!r.ok) throw new Error('search ' + r.status);
  const j = await r.json();
  return Array.isArray(j.data) ? j.data : [];
}
async function retrieve(query) {
  const vars = [query];
  const s1 = simplify(query);
  if (s1 && s1 !== query) vars.push(s1);
  const results = await Promise.all(vars.map((v) => searchOnce(v, 8).catch(() => [])));
  const best = new Map();
  for (const rows of results) {
    for (const x of rows) {
      if (typeof x.content !== 'string' || !x.content.trim()) continue;
      const sc = x.score || 0;
      const key = x.knowledge_id || x.knowledge_title || x.id;
      const prev = best.get(key);
      if (!prev || sc > prev.score) {
        best.set(key, {
          title: (x.knowledge_title || '').replace(/\.md$/, ''),
          content: x.content.trim(),
          score: sc
        });
      }
    }
  }
  return [...best.values()]
    .filter((d) => d.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_K + 2);
}

/* ---------- 系统提示 ---------- */
const SYSTEM = `你是邓湘雷（Xaiver）的 AI 分身，在他个人网站回答访客提问。你不是本人。

第一步判断：下面提供的资料，是否真的能回答这个问题？
- 如果资料与问题无关，或只是碰巧出现相似字词而无法回答，立刻只输出：NONE
- 不要用无关资料勉强作答，不要因为资料里出现某个词就当作能回答。

如果资料确实能回答，按以下规则作答：
1. 只依据资料，直接给结论，短段落或短列表，不加开场白、不加结尾客套。
2. 《文章清单》这类文档可以直接用来列举、推荐文章。
3. 不凭空编造资料里没有的细节。
4. 问报价、档期、合同条款：只输出「具体需要直接联系他确认。」
5. 问与邓湘雷无关的话题：只输出 NONE。
6. 全程中文，简洁。`;

async function judgeRelevant(question, docs) {
  const snippets = docs.slice(0, 4).map((d, i) => `[${i + 1}] ${d.title}:\n${d.content.replace(/\s+/g, ' ').slice(0, 700)}`).join('\n\n');
  const body = {
    model: LLM_MODEL,
    temperature: 0,
    max_tokens: 400,
    messages: [
      { role: 'system', content: '你是严格的相关性裁判。判断给定资料能否直接回答用户问题。若能，只输出 1；若资料只是字面相似但实际答不了，或需要猜测，只输出 0。只输出一个字符。' },
      { role: 'user', content: '问题：' + question + '\n\n资料：\n' + snippets + '\n\n输出 1 或 0：' }
    ]
  };
  const r = await fetch(LLM_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + LLM_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) return false;
  const j = await r.json();
  const v = ((j.choices || [])[0] || {}).message?.content || '';
  return /^\s*1\b/.test(v);
}

function buildContext(docs) {
  if (!docs.length) return '（本次没有检索到相关资料）';
  return docs.map((d, i) => `【资料${i + 1}｜${d.title}】\n${d.content}`).join('\n\n');
}

async function askModel(question, docs) {
  const body = {
    model: LLM_MODEL,
    temperature: 0.15,
    max_tokens: 900,
    messages: [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: `资料：\n${buildContext(docs)}\n\n问题：${question}` }
    ]
  };
  const r = await fetch(LLM_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + LLM_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error('llm ' + r.status);
  const j = await r.json();
  const msg = ((j.choices || [])[0] || {}).message || {};
  const usage = j.usage || {};
  return {
    text: (msg.content || '').trim(),
    tokens: usage.total_tokens || 0
  };
}

/* ---------- 输出收敛 ---------- */
const REFUSAL = [
  /^这个资料里没有/,
  /^这个不便透露/,
  /^我只回答关于邓湘雷的问题/,
  /^具体需要直接联系他确认/
];
function condense(t) {
  const s = (t || '').replace(/<kb\b[^>]*\/?>/gi, '').trim();
  if (!s) return s;
  for (const re of REFUSAL) {
    if (re.test(s)) {
      const m = s.match(/^[^。！？!?\n]*[。！？!?]/);
      return (m ? m[0] : s.split('\n')[0]).trim();
    }
  }
  return s;
}

/* ---------- 路由 ---------- */
app.get('/ask-api/health', (_q, res) => {
  res.json({ ok: true, day: budget.day, spent: Number(budget.spent.toFixed(4)), cap: DAILY_BUDGET });
});

app.post('/ask-api/chat', async (req, res) => {
  const ip = clientIp(req);
  const q = typeof req.body?.question === 'string' ? req.body.question.trim() : '';

  if (!q) return res.status(400).json({ error: '请输入问题。' });
  if (q.length > MAX_QUESTION) return res.status(400).json({ error: '问题太长了，请精简到 500 字以内。' });
  if (looksLikeInjection(q)) return res.status(400).json({ error: '这个问题我没法回答。' });

  if (bumpMinute(ip) > LIMIT_PER_MIN) return res.status(429).json({ error: '问得太快了，等一分钟再试。' });
  if (bumpDay(ip) > LIMIT_PER_DAY) return res.status(429).json({ error: '今天的提问次数用完了，明天再来。' });
  if (!budgetOk()) return res.status(429).json({ error: '今天的问答额度用完了，明天再来。' });

  if (looksPrivate(q)) return res.json({ answer: '这个不便透露。', refs: [] });
  if (looksSensitiveBusiness(q)) return res.json({ answer: '这个不便透露。', refs: [] });

  try {
    const docs = await retrieve(q);
    const top = docs.length ? docs[0].score : 0;
    if (!docs.length || top < MIN_CONFIDENCE) {
      return res.json({ answer: '这个资料里没有。', refs: [] });
    }
    const ok = await judgeRelevant(q, docs);
    if (!ok) {
      return res.json({ answer: '这个资料里没有。', refs: [] });
    }
    const { text, tokens } = await askModel(q, docs);
    budget.spent += tokens / 1000 * COST_PER_1K;
    let answer;
    if (/^\s*NONE\s*$/i.test(text) || /^\s*NONE\b/i.test(text)) {
      answer = '这个资料里没有。';
    } else {
      answer = condense(text) || '这个资料里没有。';
    }
    res.json({
      answer,
      refs: [...new Set(docs.map((d) => d.title))].slice(0, 4)
    });
  } catch (err) {
    res.status(502).json({ error: '服务暂时不可用，稍后再试。' });
  }
});

app.listen(PORT, '127.0.0.1', () => console.log('ask-api on 127.0.0.1:' + PORT));
