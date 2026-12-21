import { describe, expect, it } from 'vitest';
import { deskLinks } from '@/lib/deskLinks';

describe('个人主页书桌', () => {
  it('书本进入文章列表，车票直达大学回顾原文', () => {
    expect(deskLinks.book.href).toBe('#articles');
    expect(deskLinks.ticket.href).toBe('/blog/log/article/detail/34');
  });

  it('团队、留言和问我分开访问', () => {
    expect(deskLinks.laptop.href).toBe('https://x-creative.team/');
    expect(deskLinks.letter.href).toBe('/blog/message');
    expect(deskLinks.lamp.href).toBe('/ask');
  });
});
