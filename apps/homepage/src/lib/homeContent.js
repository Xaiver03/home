export const DEFAULT_HOME_TEXT = Object.freeze({
  siteName: 'Xaiver Space',
  siteUrl: 'xaiverdeng.site',
  helloText: 'AI 全栈多终端开发 / FDE 工程师',
  descText: '让精神创造触手可及。',
  siteAuthor: '灯下灯 / Xaiver',
});

const getText = (value, fallback) => {
  if (typeof value !== 'string') return fallback;
  const text = value.trim();
  return text || fallback;
};

export const getHomeText = (config) => {
  const content = config?.['home-texts']?.content;
  if (!content || typeof content !== 'object') return { ...DEFAULT_HOME_TEXT };

  return {
    siteName: getText(content.siteName, DEFAULT_HOME_TEXT.siteName),
    siteUrl: getText(content.siteUrl, DEFAULT_HOME_TEXT.siteUrl),
    helloText: getText(content.helloText, DEFAULT_HOME_TEXT.helloText),
    descText: getText(content.descText, DEFAULT_HOME_TEXT.descText),
    siteAuthor: getText(content.siteAuthor, DEFAULT_HOME_TEXT.siteAuthor),
  };
};

export const getArticleUrl = (id) => `/blog/log/article/detail/${id}`;

export const normalizeArticles = (response) => {
  const rows = Array.isArray(response?.rows) ? response.rows : [];

  return rows
    .filter((article) => Number.isInteger(Number(article?.id)) && Number(article.id) > 0)
    .map((article) => ({
      id: Number(article.id),
      typeId: String(article.typeId ?? ''),
      topic: getText(article.topic, '未命名文章'),
      introduction: getText(article.introduction, '这篇文章暂未提供摘要。'),
      updatedTime: article.updatedTime || article.createTime || null,
      popularity: Number(article.popularity) || 0,
      url: getArticleUrl(article.id),
    }));
};

export const normalizeSiteLink = (item = {}) => {
  const link = typeof item.link === 'string' ? item.link.trim() : '';
  let href = link || '/blog';
  const isQr = item.type === 'qr' || href === '#wechat-qr';

  if (href === '/log') href = '/blog/log/article';
  if (href.startsWith('/log/')) href = `/blog${href}`;
  if (['/about', '/link', '/message', '/reward'].includes(href)) href = `/blog${href}`;

  return {
    name: getText(item.name, '更多内容'),
    href,
    icon: getText(item.icon, 'Compass'),
    logo: getText(item.logo, ''),
    external: /^https?:\/\//i.test(href),
    qr: isQr,
    qrImage: isQr && href !== '#wechat-qr' ? href : '/uploads/wechat-qr.jpg',
  };
};

export const formatArticleDate = (value) => {
  if (!value) return '最近更新';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '最近更新';

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
};

export const normalizeQuote = (data) => ({
  text: getText(data?.hitokoto, DEFAULT_HOME_TEXT.descText),
  from: getText(data?.from, DEFAULT_HOME_TEXT.siteName),
});

const showcase = {
  'waytofuture.cn': {
    title: 'AI Study · 晓黎学习',
    description: '从 AI 基础到编程工具，跟着课程动手实践。',
    image: 'study.png',
    alt: '晓黎学习的课程目录与学习路径',
  },
  'heyta.waytofuture.cn': {
    title: 'Heyta',
    description: '收集待办、安排日程、记录习惯，也能用番茄钟保持专注。',
    image: 'heyta.png',
    alt: 'Heyta 官网演示中的任务收集箱和详情面板',
  },
  'finlaw.cloud': {
    title: '创业 OS',
    description: '把创业团队的财务、凭证和经营数据放在一起。',
    image: 'startup.png',
    alt: '创业 OS 官网的经营看板演示',
  },
  'litopia.space': {
    title: 'Litopia · 理想国',
    description: '写作、阅读，和同好一起经营文社。',
    image: 'litopia.webp',
    alt: '理想国文学网的首页与创作入口',
  },
  'wunoai.com': {
    title: 'WunoOS',
    description: '把团队资料整理成知识库，支持问答和任务执行。',
    image: 'wuno.webp',
    alt: 'WunoOS 知识问答演示',
  },
  'x-creative.team': {
    title: '晓黎团队',
    description: '和业务人员一起把 AI 用到工作现场，图中是微信接单演示。',
    image: 'team.png',
    alt: '晓黎团队的微信订单交接示例',
  },
};
const projectHosts = Object.keys(showcase);

// 仅升级仍与旧版整套默认链接一致的配置，保留用户主动增删过的名单。
export function resolveSiteLinks(configured, defaults) {
  if (!Array.isArray(configured)) return defaults;
  const legacy = defaults.filter(
    (item) =>
      !['waytofuture.cn', 'heyta.waytofuture.cn'].includes(
        item.external ? new URL(item.href).hostname : '',
      ),
  );
  const hrefs = new Set(configured.map((item) => item.href.replace(/\/$/, '')));
  if (
    configured.length === legacy.length &&
    legacy.every((item) => hrefs.has(item.href.replace(/\/$/, '')))
  ) {
    return [...defaults.filter((item) => !legacy.includes(item)), ...configured];
  }
  return configured;
}

export function organizeLinks(sites, social = []) {
  const profiles = Array.isArray(social)
    ? social.filter((item) => typeof item?.url === 'string')
    : [];
  const projects = [];
  const contacts = [];
  const seen = new Set();
  for (const link of [
    ...sites,
    ...profiles.map((item) => normalizeSiteLink({ ...item, link: item.url })),
  ]) {
    const key = link.href.replace(/\/$/, '');
    if (seen.has(key) || !/^(https?:\/\/|\/(?!\/)|#|mailto:)/i.test(link.href)) continue;
    seen.add(key);
    let host = '';
    if (link.external) {
      try {
        host = new URL(link.href).hostname.replace(/^www\./, '');
      } catch {
        continue;
      }
    }
    if (
      link.qr ||
      host === 'github.com' ||
      link.href.startsWith('mailto:') ||
      (profiles.some((item) => item?.url === link.href) && !projectHosts.includes(host))
    ) {
      contacts.push(link);
    } else {
      const rank = projectHosts.indexOf(host);
      projects.push({
        ...link,
        host,
        preview: showcase[host],
        rank: rank < 0 ? projectHosts.length : rank,
      });
    }
  }
  projects.sort((a, b) => a.rank - b.rank);
  return { projects, contacts };
}
