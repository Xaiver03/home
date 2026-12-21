import { getArticleUrl } from './homeContent';

export const deskLinks = {
  book: { label: '文章', href: '#articles' },
  ticket: { label: '大学四年', href: getArticleUrl(34) },
  laptop: { label: '晓黎团队', href: 'https://x-creative.team/' },
  letter: { label: '留言', href: '/blog/message' },
  lamp: { label: '问我', href: '/ask' },
};
