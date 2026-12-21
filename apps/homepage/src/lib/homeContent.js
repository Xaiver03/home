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

const projectHosts = ['x-creative.team', 'finlaw.cloud', 'litopia.space', 'wunoai.com'];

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
      projects.push({ ...link, host, rank: projectHosts.indexOf(host) });
    }
  }
  projects.sort((a, b) => (a.rank < 0 ? Infinity : a.rank) - (b.rank < 0 ? Infinity : b.rank));
  return { projects, contacts };
}
