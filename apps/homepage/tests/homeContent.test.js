/* global describe, expect, it */

import { existsSync } from 'node:fs';
import defaultSiteLinks from '@/assets/siteLinks.json';
import {
  DEFAULT_PROFILE,
  profileSummary,
  getPublicHonors,
  mergePublicHonors,
  normalizeHonor,
  orderArchive,
} from '@/lib/profileContent.js';
import {
  DEFAULT_HOME_TEXT,
  getArticleUrl,
  getHomeText,
  normalizeArticles,
  organizeLinks,
  resolveSiteLinks,
  normalizeQuote,
  normalizeSiteLink,
} from '@/lib/homeContent.js';

describe('home content helpers', () => {
  it('旧版介绍更新时不覆盖分别自定义的职业或简介', () => {
    expect(
      profileSummary({
        profession: '作者',
        introduction:
          '我正在构建 finlaw.cloud 财务法务一体化智能体，也持续经营个人网站、团队官网、文学网站与一站式文创定制服务。',
      }),
    ).toEqual({
      profession: '作者',
      introduction: DEFAULT_PROFILE.introduction,
    });
    expect(
      profileSummary({
        profession: 'AI 全栈多终端开发 / FDE 工程师 / 创意文化产业创业者',
        introduction: '新介绍',
      }),
    ).toEqual({
      profession: DEFAULT_PROFILE.profession,
      introduction: '新介绍',
    });
  });

  it('provides the complete public profile and honors set', () => {
    const honors = getPublicHonors();

    expect(DEFAULT_PROFILE.profession).toContain('FDE');
    expect(DEFAULT_PROFILE.introduction).toContain('finlaw.cloud');
    expect(honors.length).toBeGreaterThanOrEqual(10);
    expect(honors.map((honor) => honor.title)).toEqual(
      expect.arrayContaining([
        '会计专业技术资格考试（初级）合格',
        '三创赛国家级二等奖',
        '互联网+市级一等奖',
        '初善创投咨询理事成员聘书',
      ]),
    );
    expect(honors.every((honor) => honor.visibility === 'public')).toBe(true);
  });

  it('normalizes only approved honor-wall image paths', () => {
    expect(
      normalizeHonor({
        id: 'honor-1',
        title: '奖项',
        image_url: ' /images/honors/honor-1.webp ',
      }),
    ).toMatchObject({
      id: 'honor-1',
      image: '/images/honors/honor-1.webp',
    });
    expect(normalizeHonor({ title: '无图奖项' }).image).toBe('');
    expect(
      normalizeHonor({ title: '外链图片', image: 'https://cdn.example.com/raw.jpg' }).image,
    ).toBe('');
    expect(normalizeHonor({ title: '脚本图片', image: 'javascript:alert(1)' }).image).toBe('');
    expect(
      normalizeHonor({
        title: '错误替代文本',
        image: '/images/honors/example.webp',
        imageAlt: 42,
      }).imageAlt,
    ).toBe('错误替代文本的公开展示图');
  });

  it('keeps GitHub without adding a redundant more-sites entry', () => {
    expect(defaultSiteLinks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'GitHub', link: 'https://github.com/Xaiver03/' }),
      ]),
    );
    expect(defaultSiteLinks.some((link) => link.name === '更多站点')).toBe(false);
  });

  it('fills new safe image fields into legacy backend honors by id', () => {
    const [fallback] = getPublicHonors();
    const [merged] = mergePublicHonors([
      {
        id: fallback.id,
        title: '后端标题',
        visibility: 'public',
        order: 1,
      },
    ]);

    expect(merged.title).toBe('后端标题');
    expect(merged.image).toBe(fallback.image);
    expect(
      mergePublicHonors([{ id: fallback.id, visibility: 'public', image: '', order: 1 }])[0].image,
    ).toBe('');
  });

  it('只在已公开条目中选取代表项，不重新加入后台隐藏的荣誉', () => {
    const entries = mergePublicHonors([
      { id: 'three-innovation-national-second', visibility: 'private' },
      { id: 'accounting-junior-qualification' },
      { id: 'social-enterprise-first' },
    ]);
    expect(orderArchive(entries).map((item) => item.id)).toEqual([
      'social-enterprise-first',
      'accounting-junior-qualification',
    ]);
    expect(orderArchive([])).toEqual([]);
  });

  it('旧档案补入语文教师资格证，尊重后台隐藏、空名单和自定义名单', () => {
    const id = 'chinese-teacher-qualification';
    const previous = getPublicHonors().filter((entry) => entry.id !== id);
    const upgraded = mergePublicHonors(previous);
    expect(orderArchive(upgraded).slice(0, 5)).toContainEqual(
      expect.objectContaining({ id, title: '语文教师资格证', image: '' }),
    );
    expect(mergePublicHonors(upgraded)).toEqual(upgraded);
    expect(mergePublicHonors([...previous, { id, visibility: 'private' }])).toEqual(previous);
    expect(mergePublicHonors([])).toEqual([]);
    expect(mergePublicHonors(previous.slice(1))).toEqual(previous.slice(1));
  });

  it('六个项目均有本地预览，未知站点不套用其他项目的图片', () => {
    const { projects } = organizeLinks(defaultSiteLinks.map(normalizeSiteLink));
    expect(projects).toHaveLength(6);
    for (const { preview } of projects) {
      expect(existsSync('public/images/projects/' + preview.image)).toBe(true);
    }
    const extra = normalizeSiteLink({ link: 'https://new.example.org' });
    expect(organizeLinks([extra]).projects[0].preview).toBeUndefined();
  });

  it('兼容旧版配置，保留空名单、自定义内容及已配置的产品地址', () => {
    const defaults = defaultSiteLinks.map(normalizeSiteLink);
    const old = defaults.filter((link) => !link.href.includes('waytofuture.cn'));
    const upgraded = resolveSiteLinks(old, defaults);
    expect(
      organizeLinks(upgraded)
        .projects.slice(0, 2)
        .map((p) => p.preview.image),
    ).toEqual(['study.png', 'heyta.png']);
    expect(resolveSiteLinks(upgraded, defaults)).toEqual(upgraded);
    expect(resolveSiteLinks([], defaults)).toEqual([]);
    const custom = [...old, normalizeSiteLink({ name: '课程', link: 'https://waytofuture.cn/my' })];
    expect(resolveSiteLinks(custom, defaults)).toEqual(custom);
    expect(resolveSiteLinks(old.slice(1), defaults)).toEqual(old.slice(1));
  });

  it('项目与联系方式分开，保留新增站点和二维码，合并重复社交地址', () => {
    const { projects, contacts } = organizeLinks(
      [
        ...defaultSiteLinks.map(normalizeSiteLink),
        normalizeSiteLink({ name: '新项目', link: '/new' }),
      ],
      [{ name: 'GitHub', url: 'https://github.com/Xaiver03' }],
    );
    expect(projects.map((item) => item.href)).toEqual([
      'https://waytofuture.cn/courses',
      'https://heyta.waytofuture.cn',
      'https://finlaw.cloud',
      'https://litopia.space',
      'https://wunoai.com',
      'https://x-creative.team',
      '/new',
    ]);
    expect(contacts.map((item) => item.name)).toEqual(['GitHub', '公众号']);
    expect(contacts[1].qr).toBe(true);
    expect(organizeLinks([], [])).toEqual({ projects: [], contacts: [] });
  });

  it('uses configured home text without losing missing defaults', () => {
    const result = getHomeText({
      'home-texts': {
        content: {
          siteName: '灯下灯',
          descText: '把生活和思考留下来。',
        },
      },
    });

    expect(result.siteName).toBe('灯下灯');
    expect(result.descText).toBe('把生活和思考留下来。');
    expect(result.helloText).toBe(DEFAULT_HOME_TEXT.helloText);
  });

  it('keeps only valid public article previews', () => {
    const result = normalizeArticles({
      rows: [
        {
          id: 12,
          topic: '一篇文章',
          introduction: '这是摘要',
          updatedTime: '2026-07-12T10:00:00.000Z',
        },
        {
          id: null,
          topic: '没有 id 的文章',
        },
      ],
    });

    expect(result).toEqual([
      expect.objectContaining({
        id: 12,
        topic: '一篇文章',
        introduction: '这是摘要',
        url: '/blog/log/article/detail/12',
      }),
    ]);
  });

  it('builds article and blog links with the homepage prefix', () => {
    expect(getArticleUrl(8)).toBe('/blog/log/article/detail/8');
    expect(normalizeSiteLink({ name: '关于', link: '/about' })).toMatchObject({
      href: '/blog/about',
      external: false,
    });
    expect(
      normalizeSiteLink({ name: 'GitHub', link: 'https://github.com/Xaiver03' }),
    ).toMatchObject({
      href: 'https://github.com/Xaiver03',
      external: true,
    });
    expect(normalizeSiteLink({ name: '公众号', link: '#wechat-qr' })).toMatchObject({
      href: '#wechat-qr',
      external: false,
      qr: true,
      qrImage: '/uploads/wechat-qr.jpg',
    });
    expect(
      normalizeSiteLink({ name: '理想国文学网', link: 'https://litopia.space', logo: '/logo.png' }),
    ).toMatchObject({
      href: 'https://litopia.space',
      logo: '/logo.png',
    });
  });

  it('includes WunoOS with its local logo asset', () => {
    const wuno = defaultSiteLinks.find((link) => link.name === 'WunoOS');

    expect(wuno).toMatchObject({
      link: 'https://wunoai.com',
      logo: '/images/site/wuno-logo.svg',
    });
    expect(normalizeSiteLink(wuno)).toMatchObject({
      href: 'https://wunoai.com',
      external: true,
      logo: '/images/site/wuno-logo.svg',
    });
  });
  it('includes the x-c company site with a local logo asset', () => {
    const xCreative = defaultSiteLinks.find((link) => link.name === '晓黎团队官网');

    expect(xCreative).toMatchObject({
      link: 'https://x-creative.team',
      logo: '/images/site/xiaoli-symbol.png',
    });
    expect(normalizeSiteLink(xCreative)).toMatchObject({
      href: 'https://x-creative.team',
      external: true,
      logo: '/images/site/xiaoli-symbol.png',
    });
  });
  it('uses a readable fallback when the quote service has no usable result', () => {
    expect(normalizeQuote({ hitokoto: '慢慢来，比较快。', from: '林清玄' })).toEqual({
      text: '慢慢来，比较快。',
      from: '林清玄',
    });
    expect(normalizeQuote()).toEqual({
      text: '让精神创造触手可及。',
      from: 'Xaiver Space',
    });
  });
});
