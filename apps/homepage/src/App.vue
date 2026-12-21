<template>
  <a class="skip-link" href="#articles">跳到文章列表</a>

  <div class="site-shell" :inert="honorDialogOpen || undefined">
    <header
      class="site-header"
      :class="{ 'is-scrolled': isScrolled, 'is-hidden': isHeaderHidden && !menuOpen }"
    >
      <a class="wordmark" href="#top" aria-label="回到站点顶部">
        <span>灯下灯</span>
        <small>XAIVER</small>
      </a>

      <button
        class="menu-toggle"
        type="button"
        :aria-expanded="menuOpen"
        aria-controls="site-navigation"
        @click="menuOpen = !menuOpen"
      >
        <span class="sr-only">{{ menuOpen ? '关闭导航' : '打开导航' }}</span>
        <span aria-hidden="true">{{ menuOpen ? '×' : '≡' }}</span>
      </button>

      <nav id="site-navigation" class="site-navigation" :class="{ 'is-open': menuOpen }">
        <a href="#top" @click="menuOpen = false">首页</a>
        <a href="/blog/" @click="menuOpen = false">博客</a>
        <a href="/blog/log/article" @click="menuOpen = false">文章</a>
        <a href="/blog/about" @click="menuOpen = false">关于我</a>
        <a href="/ask" @click="menuOpen = false">问我</a>
        <a href="/blog/message" @click="menuOpen = false">留言板</a>
      </nav>
    </header>

    <main class="homepage-mobile-content-spacer">
      <section
        id="top"
        class="hero"
        aria-labelledby="hero-title"
        :style="{ '--parallax-y': `${heroParallax}px` }"
        @pointermove="handleHeroPointerMove"
        @pointerleave="resetHeroPointer"
      >
        <Background class="hero-bg" />
        <div class="hero-shade"></div>

        <div class="hero-content">
          <div class="profile-card">
            <img
              v-if="profileAvatar"
              class="profile-avatar hero-animate"
              :src="profileAvatar"
              alt="头像"
              style="--delay: 0ms"
            />
            <div class="profile-identity">
              <p class="eyebrow hero-animate" style="--delay: 100ms">{{ homeText.helloText }}</p>
              <h1 id="hero-title" class="hero-animate" style="--delay: 200ms">
                {{ profileName || '灯下灯' }}
              </h1>
              <p v-if="profileTagline" class="profile-tagline hero-animate" style="--delay: 300ms">
                {{ profileProfession
                }}<span v-if="profilePersonality"> · {{ profilePersonality }}</span>
              </p>
              <p v-if="profileIntro" class="profile-intro hero-animate" style="--delay: 400ms">
                {{ profileIntro }}
              </p>

              <div
                v-if="socialLinks.length"
                class="profile-links hero-animate"
                style="--delay: 500ms"
              >
                <a
                  v-for="link in socialLinks"
                  :key="link.name"
                  class="social-link"
                  :href="link.url"
                  :title="link.name"
                  :target="link.url.startsWith('http') ? '_blank' : undefined"
                  :rel="link.url.startsWith('http') ? 'noreferrer' : undefined"
                  @pointermove="handleMagneticMove"
                  @pointerleave="resetInteractiveEffect"
                >
                  <img
                    v-if="link.icon && link.icon.startsWith('http')"
                    class="social-img"
                    :src="link.icon"
                    :alt="link.name"
                  />
                  <svg
                    v-else-if="getSocialIcon(link.iconClass || link.name)"
                    class="social-svg"
                    viewBox="0 0 24 24"
                    v-html="getSocialIcon(link.iconClass || link.name)"
                  />
                  <span v-else>{{ link.name }}</span>
                </a>
              </div>

              <div class="hero-actions hero-animate" style="--delay: 600ms">
                <a
                  class="primary-action legacy-glass-action"
                  href="#articles"
                  @pointermove="handleMagneticMove"
                  @pointerleave="resetInteractiveEffect"
                  >阅读文章列表 <span aria-hidden="true">↓</span></a
                >
                <a
                  class="secondary-action legacy-glass-action"
                  href="#story"
                  @pointermove="handleMagneticMove"
                  @pointerleave="resetInteractiveEffect"
                  >灯下故事 <span aria-hidden="true">→</span></a
                >
                <a
                  class="secondary-action legacy-glass-action"
                  href="/ask"
                  @pointermove="handleMagneticMove"
                  @pointerleave="resetInteractiveEffect"
                  >问我的 AI 分身 <span aria-hidden="true">→</span></a
                >
              </div>
            </div>
          </div>
        </div>

        <aside class="hero-status hero-animate" aria-label="站点状态" style="--delay: 800ms">
          <span>BLOG ARCHIVE</span>
          <strong>{{ articleCountLabel }}</strong>
          <p>
            {{
              latestArticle
                ? `最近更新：${formatArticleDate(latestArticle.updatedTime)}`
                : '正在读取文章列表'
            }}
          </p>
        </aside>
      </section>

      <StoryDesk />

      <section id="routes" class="routes-section" aria-labelledby="routes-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">START HERE</p>
            <h2 id="routes-title">从这里进入</h2>
          </div>
          <p class="routes-copy">外部站点与社交媒体入口，从这里探索更多内容。</p>
        </div>

        <div class="route-list">
          <a
            v-for="(link, index) in siteLinks"
            :key="`${link.name}-${link.href}`"
            class="route-link"
            :class="{ 'is-last-odd': siteLinks.length % 2 === 1 && index === siteLinks.length - 1 }"
            :href="link.href"
            :target="link.external ? '_blank' : undefined"
            :rel="link.external ? 'noreferrer' : undefined"
            @click="handleRouteClick(link, $event)"
            @pointermove="handleTiltMove"
            @pointerleave="resetInteractiveEffect"
          >
            <span class="route-visual" :class="{ 'has-logo': link.logo }" aria-hidden="true">
              <img
                v-if="link.logo"
                :src="link.logo"
                :alt="`${link.name} logo`"
                @error="$event.target.style.display = 'none'"
              />
              <svg
                v-if="getRouteSvg(link.name) && !link.logo"
                class="route-svg"
                viewBox="0 0 24 24"
                v-html="getRouteSvg(link.name)"
              />
              <span v-if="!getRouteSvg(link.name) && !link.logo">{{ getSiteIcon(link.icon) }}</span>
            </span>
            <span class="route-copy">
              <span class="route-index">0{{ index + 1 }}</span>
              <strong>{{ link.name }}</strong>
              <small>{{ getRouteHint(link) }}</small>
            </span>
            <span class="route-arrow" aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      <section id="honors" class="honors-section" aria-labelledby="honors-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">HONORS &amp; CREDENTIALS</p>
            <h2 id="honors-title">荣誉与资质</h2>
          </div>
          <p class="routes-copy">记录值得被认真保存的学习、实践与成长。</p>
        </div>

        <div class="honors-marquee">
          <div
            v-for="(row, rowIndex) in honorRows"
            :key="`honor-row-${rowIndex}`"
            class="honor-marquee-row"
            :class="rowIndex === 0 ? 'moves-left' : 'moves-right'"
          >
            <div
              class="honor-marquee-track"
              :style="{ '--honor-duration': `${Math.max(row.length * 5.4, 32)}s` }"
            >
              <div
                v-for="copyIndex in 2"
                :key="`honor-copy-${copyIndex}`"
                class="honor-marquee-group"
                :aria-hidden="copyIndex === 2 ? 'true' : undefined"
              >
                <button
                  v-for="(honor, itemIndex) in row"
                  :key="`${copyIndex}-${honor.id}`"
                  class="honor-card"
                  :class="{ 'has-image': hasHonorImage(honor) }"
                  type="button"
                  :tabindex="copyIndex === 1 ? 0 : -1"
                  :aria-label="`查看荣誉详情：${honor.title}`"
                  @click="openHonor(honor, $event.currentTarget)"
                  @pointermove="handleTiltMove"
                  @pointerleave="resetInteractiveEffect"
                >
                  <span class="honor-visual" aria-hidden="true">
                    <img
                      v-if="hasHonorImage(honor)"
                      :src="honor.image"
                      alt=""
                      loading="lazy"
                      @error="markHonorImageFailed(honor.id)"
                    />
                    <span v-else class="honor-placeholder">
                      <span>{{ String(rowIndex + itemIndex * 2 + 1).padStart(2, '0') }}</span>
                    </span>
                  </span>
                  <span class="honor-card-copy">
                    <span class="honor-category">{{ honor.category }}</span>
                    <strong>{{ honor.title }}</strong>
                    <span class="honor-summary">{{ honor.summary }}</span>
                    <span class="honor-meta">{{ honor.level }} · {{ honor.date }}</span>
                  </span>
                  <span class="honor-open" aria-hidden="true">展开 ↗</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="articles" class="writing-section" aria-labelledby="articles-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">BLOG</p>
            <h2 id="articles-title">文章列表</h2>
          </div>
          <a class="archive-link" href="/blog/log/article"
            >浏览全部文章 <span aria-hidden="true">→</span></a
          >
        </div>

        <div id="categories" class="category-filter" aria-label="按分类筛选文章">
          <button
            class="category-chip"
            :class="{ active: selectedCategoryId === 'all' }"
            type="button"
            @click="selectCategory('all')"
          >
            全部
          </button>
          <button
            v-for="category in categories"
            :key="category.id"
            class="category-chip"
            :class="{ active: selectedCategoryId === category.id }"
            type="button"
            @click="selectCategory(category.id)"
          >
            {{ category.theme }}
          </button>
        </div>

        <div v-if="articleListLoading" class="article-grid" aria-label="文章加载中">
          <div v-for="index in 3" :key="index" class="article-skeleton"></div>
        </div>

        <div v-else-if="visibleArticles.length" class="article-grid">
          <a
            v-for="(article, index) in visibleArticles"
            :key="article.id"
            class="article-entry"
            :class="{ featured: index === 0 }"
            :href="article.url"
          >
            <div class="article-meta">
              <span>{{ selectedCategoryName }}</span>
              <time :datetime="article.updatedTime || undefined">{{
                formatArticleDate(article.updatedTime)
              }}</time>
            </div>
            <h3>{{ article.topic }}</h3>
            <p>{{ article.introduction }}</p>
            <span class="article-read">阅读全文 <span aria-hidden="true">→</span></span>
          </a>
        </div>

        <div v-else class="article-empty">
          <p>
            {{
              selectedCategoryId === 'all' ? '文章列表正在同步。' : '这个分类下暂时没有公开文章。'
            }}
          </p>
          <a href="/blog/log/article">进入文章档案 <span aria-hidden="true">→</span></a>
        </div>
      </section>
    </main>

    <nav class="mobile-tab-bar homepage-mobile-tab-bar" aria-label="移动端主导航">
      <a class="mobile-tab-item active" href="#top" aria-current="page" @click="menuOpen = false">
        <svg class="mobile-tab-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m3 10.8 9-7.3 9 7.3v8.1a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 18.9z" />
          <path d="M9.2 20.5v-5.8h5.6v5.8" />
        </svg>
        <span>首页</span>
      </a>
      <a class="mobile-tab-item" href="/blog/" @click="menuOpen = false">
        <svg class="mobile-tab-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5.2A2.2 2.2 0 0 1 6.2 3H20v15.8H6.2A2.2 2.2 0 0 0 4 21z" />
          <path d="M4 5.2v15.6M8 7h8M8 10.5h8" />
        </svg>
        <span>博客</span>
      </a>
      <a class="mobile-tab-item" href="/blog/log/article" @click="menuOpen = false">
        <svg class="mobile-tab-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 3.5h9.5L19 7v13.5H6z" />
          <path d="M15.5 3.5V7H19M9 11h7M9 14.5h7M9 18h4" />
        </svg>
        <span>文章</span>
      </a>
      <a class="mobile-tab-item" href="/blog/about" @click="menuOpen = false">
        <svg class="mobile-tab-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20.5a7 7 0 0 1 14 0" />
        </svg>
        <span>关于我</span>
      </a>
      <a class="mobile-tab-item" href="/ask" @click="menuOpen = false">
        <svg class="mobile-tab-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5.5h16v10H9.5L4 19z" />
          <path d="M9.2 9.2h5.6M9.2 12h3.4" />
        </svg>
        <span>问我</span>
      </a>
      <a class="mobile-tab-item" href="/blog/message" @click="menuOpen = false">
        <svg class="mobile-tab-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5.5h16v11H9l-5 3z" />
          <path d="M8 10h8M8 13.5h5" />
        </svg>
        <span>留言板</span>
      </a>
    </nav>

    <Teleport to="body">
      <Transition name="honor-dialog">
        <div
          v-if="honorDialogOpen"
          class="qr-dialog-backdrop honor-dialog-backdrop"
          role="presentation"
          @click.self="closeHonor"
        >
          <section
            class="honor-dialog-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="honor-dialog-title"
            @keydown="handleHonorDialogKeydown"
          >
            <button
              ref="honorDialogClose"
              class="qr-close honor-dialog-close"
              type="button"
              aria-label="关闭荣誉详情"
              @click="closeHonor"
            >
              ×
            </button>
            <div class="honor-dialog-visual">
              <img
                v-if="activeHonor && hasHonorImage(activeHonor)"
                :src="activeHonor.image"
                :alt="activeHonor.imageAlt"
                @error="markHonorImageFailed(activeHonor.id)"
              />
              <div v-else class="honor-dialog-placeholder" aria-hidden="true">
                <span>HONOR ARCHIVE</span>
              </div>
            </div>
            <div class="honor-dialog-copy">
              <span class="honor-category">{{ activeHonor?.category }}</span>
              <h2 id="honor-dialog-title">{{ activeHonor?.title }}</h2>
              <p>{{ activeHonor?.summary }}</p>
              <dl>
                <div>
                  <dt>授予机构</dt>
                  <dd>{{ activeHonor?.issuer }}</dd>
                </div>
                <div>
                  <dt>级别</dt>
                  <dd>{{ activeHonor?.level }}</dd>
                </div>
                <div>
                  <dt>时间</dt>
                  <dd>{{ activeHonor?.date }}</dd>
                </div>
              </dl>
              <small>公开展示图仅用于荣誉说明，不提供证书原件下载。</small>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>

    <div v-if="qrDialogOpen" class="qr-dialog-backdrop" @click.self="qrDialogOpen = false">
      <section class="qr-dialog" role="dialog" aria-modal="true" aria-label="公众号二维码">
        <button
          class="qr-close"
          type="button"
          aria-label="关闭二维码"
          @click="qrDialogOpen = false"
        >
          ×
        </button>
        <img :src="qrImage" alt="公众号二维码" />
        <p>扫码查看公众号</p>
      </section>
    </div>

    <footer class="site-footer">
      <span>{{ homeText.siteAuthor }}</span>
      <span>{{ homeText.siteUrl }}</span>
      <a href="#top">回到顶部 ↑</a>
    </footer>
  </div>
</template>

<script setup>
import {
  getArticleCategories,
  getArticlesByCategory,
  getGlobalConfig,
  getLatestArticles,
} from '@/api';
import {
  formatArticleDate,
  getHomeText,
  normalizeArticles,
  normalizeSiteLink,
} from '@/lib/homeContent';
import { getHeaderScrollState, getMagneticOffset, getPointerEffect } from '@/lib/interaction';
import {
  DEFAULT_PROFILE,
  getPublicHonors,
  mergePublicHonors,
  splitHonorsIntoRows,
} from '@/lib/profileContent';
import defaultSiteLinks from '@/assets/siteLinks.json';
import StoryDesk from '@/components/StoryDesk.vue';
import Background from '@/components/Background.vue';

const publicHonors = ref(getPublicHonors());
const homeText = ref(getHomeText());
const articles = ref([]);
const filteredArticles = ref([]);
const categories = ref([]);
const selectedCategoryId = ref('all');
const totalArticleCount = ref(0);
const isLoading = ref(true);
const isFilterLoading = ref(false);
const isScrolled = ref(false);
const isHeaderHidden = ref(false);
const heroParallax = ref(0);
const menuOpen = ref(false);
const siteLinks = ref(defaultSiteLinks.map(normalizeSiteLink));
const qrDialogOpen = ref(false);
const qrImage = ref('/uploads/wechat-qr.jpg');
const honorDialogOpen = ref(false);
const activeHonor = ref(null);
const honorDialogClose = ref(null);
const failedHonorImages = ref(new Set());
let honorDialogTrigger = null;

// Profile 数据
const profileName = ref(DEFAULT_PROFILE.name);
const profileTagline = ref(DEFAULT_PROFILE.tagline);
const profileProfession = ref(DEFAULT_PROFILE.profession);
const profilePersonality = ref(DEFAULT_PROFILE.personality);
const profileIntro = ref(DEFAULT_PROFILE.introduction);
const profileAvatar = ref('');
const socialLinks = ref([]);

const visibleArticles = computed(() =>
  selectedCategoryId.value === 'all' ? articles.value : filteredArticles.value,
);
const honorRows = computed(() => splitHonorsIntoRows(publicHonors.value));
const latestArticle = computed(() => visibleArticles.value[0] || articles.value[0] || null);
const articleListLoading = computed(() => isLoading.value || isFilterLoading.value);
const articleCountLabel = computed(() => {
  if (articleListLoading.value) return '文章加载中';
  if (!totalArticleCount.value) return '文章列表';
  return `全部文章 ${totalArticleCount.value} 篇`;
});
const selectedCategoryName = computed(() => {
  if (selectedCategoryId.value === 'all') return '全部文章';
  return categories.value.find((item) => item.id === selectedCategoryId.value)?.theme || '分类文章';
});

let lastScrollY = 0;

const updateScrollState = () => {
  const scrollState = getHeaderScrollState(window.scrollY, lastScrollY, 120, menuOpen.value);
  isScrolled.value = scrollState.scrolled;
  isHeaderHidden.value = scrollState.hidden;
  heroParallax.value = Math.max(-56, Math.min(0, -window.scrollY * 0.08));
  lastScrollY = window.scrollY;
};

const handleMagneticMove = (event) => {
  if (event.pointerType && event.pointerType !== 'mouse') return;

  const element = event.currentTarget;
  const offset = getMagneticOffset(event, element.getBoundingClientRect());
  element.style.setProperty('--magnetic-x', `${offset.x.toFixed(2)}px`);
  element.style.setProperty('--magnetic-y', `${offset.y.toFixed(2)}px`);
};

const handleTiltMove = (event) => {
  if (event.pointerType && event.pointerType !== 'mouse') return;

  const element = event.currentTarget;
  const effect = getPointerEffect(event, element.getBoundingClientRect());
  element.style.setProperty('--spotlight-x', `${effect.x.toFixed(2)}%`);
  element.style.setProperty('--spotlight-y', `${effect.y.toFixed(2)}%`);
  element.style.setProperty('--tilt-x', `${effect.tiltX.toFixed(2)}deg`);
  element.style.setProperty('--tilt-y', `${effect.tiltY.toFixed(2)}deg`);
};

const resetInteractiveEffect = (event) => {
  const element = event.currentTarget;
  element.style.setProperty('--magnetic-x', '0px');
  element.style.setProperty('--magnetic-y', '0px');
  element.style.setProperty('--spotlight-x', '50%');
  element.style.setProperty('--spotlight-y', '50%');
  element.style.setProperty('--tilt-x', '0deg');
  element.style.setProperty('--tilt-y', '0deg');
};

const handleHeroPointerMove = (event) => {
  if (
    (event.pointerType && event.pointerType !== 'mouse') ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const hero = event.currentTarget;
  const { x, y } = getPointerEffect(event, hero.getBoundingClientRect(), 0);
  hero.style.setProperty('--hero-pointer-x', `${x.toFixed(2)}%`);
  hero.style.setProperty('--hero-pointer-y', `${y.toFixed(2)}%`);
};

const resetHeroPointer = (event) => {
  event.currentTarget.style.setProperty('--hero-pointer-x', '50%');
  event.currentTarget.style.setProperty('--hero-pointer-y', '46%');
};

const parseProfileData = (config) => {
  if (!config || typeof config !== 'object') return;

  // 头像
  if (config['my-avatar']?.content) {
    profileAvatar.value = config['my-avatar'].content;
    updateFavicon(config['my-avatar'].content);
  }

  // 基本信息
  try {
    const basicInfo = config['about-basic-info']?.content;
    if (basicInfo) {
      const info = typeof basicInfo === 'string' ? JSON.parse(basicInfo) : basicInfo;
      profileName.value = info.name || DEFAULT_PROFILE.name;
      profileTagline.value = info.tagline || DEFAULT_PROFILE.tagline;
      profileProfession.value = info.profession || DEFAULT_PROFILE.profession;
      profilePersonality.value = info.personality || DEFAULT_PROFILE.personality;
      profileIntro.value = info.introduction || DEFAULT_PROFILE.introduction;
    }
  } catch (e) {
    console.warn('解析 about-basic-info 失败:', e);
  }

  // 荣誉资质与外部站点均优先使用后端配置
  try {
    const honors = config['profile-honors']?.content;
    if (honors) {
      const parsedHonors = typeof honors === 'string' ? JSON.parse(honors) : honors;
      if (Array.isArray(parsedHonors)) {
        publicHonors.value = mergePublicHonors(parsedHonors);
      }
    }
  } catch (e) {
    console.warn('解析 profile-honors 失败:', e);
  }

  try {
    const links = config['siteLinks']?.content;
    if (links) {
      const parsedLinks = typeof links === 'string' ? JSON.parse(links) : links;
      if (Array.isArray(parsedLinks)) siteLinks.value = parsedLinks.map(normalizeSiteLink);
    }
  } catch (e) {
    console.warn('解析 siteLinks 失败:', e);
  }

  // 社交链接
  try {
    const links = config['about-social-links']?.content;
    if (links) {
      socialLinks.value = typeof links === 'string' ? JSON.parse(links) : links;
    }
  } catch (e) {
    console.warn('解析 about-social-links 失败:', e);
  }
};

const loadHome = async () => {
  const [config, latest, categoryList] = await Promise.all([
    getGlobalConfig(),
    getLatestArticles(),
    getArticleCategories(),
  ]);
  homeText.value = getHomeText(config);
  parseProfileData(config);
  totalArticleCount.value = latest?.count || latest?.rows?.length || 0;
  articles.value = normalizeArticles(latest);
  categories.value = Array.isArray(categoryList)
    ? categoryList
      .filter(
        (item) => Number.isInteger(Number(item?.id)) && item?.theme && item.theme !== '全部文章',
      )
      .map((item) => ({
        id: String(item.id),
        theme: String(item.theme).trim(),
      }))
    : [];

  isLoading.value = false;
};

const selectCategory = async (categoryId) => {
  const normalizedId = String(categoryId);
  if (selectedCategoryId.value === normalizedId && normalizedId !== 'all') return;

  selectedCategoryId.value = normalizedId;
  if (normalizedId === 'all') {
    filteredArticles.value = [];
    return;
  }

  isFilterLoading.value = true;
  filteredArticles.value = normalizeArticles(await getArticlesByCategory(normalizedId));
  isFilterLoading.value = false;
};

const handleRouteClick = (link, event) => {
  if (!link.qr) return;
  event.preventDefault();
  qrImage.value = link.qrImage;
  qrDialogOpen.value = true;
};

const hasHonorImage = (honor) => Boolean(honor?.image && !failedHonorImages.value.has(honor.id));

const markHonorImageFailed = (honorId) => {
  failedHonorImages.value = new Set([...failedHonorImages.value, honorId]);
};

const openHonor = (honor, trigger) => {
  activeHonor.value = honor;
  honorDialogTrigger = trigger;
  honorDialogOpen.value = true;
  document.body.classList.add('dialog-open');
  nextTick(() => honorDialogClose.value?.focus());
};

const closeHonor = () => {
  if (!honorDialogOpen.value) return;
  honorDialogOpen.value = false;
  document.body.classList.remove('dialog-open');
  const trigger = honorDialogTrigger;
  honorDialogTrigger = null;
  nextTick(() => trigger?.focus?.());
};

const handleHonorDialogKeydown = (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeHonor();
    return;
  }
  if (event.key === 'Tab') {
    event.preventDefault();
    honorDialogClose.value?.focus();
  }
};

const updateFavicon = (url) => {
  if (!url || typeof document === 'undefined') return;
  let link = document.querySelector("link[rel*='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = url;
};

const getSocialIcon = (name) => {
  const icons = {
    GitHub:
      '<path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12 24 5.37 18.63 0 12 0z" fill="currentColor"/>',
    微信: '<path d="M8.69 3.46C3.88 3.46 0 6.47 0 10.18c0 2.04 1.08 3.87 2.76 5.11l-.55 1.65 1.92-1.05c.88.26 1.81.39 2.75.39.31 0 .62-.02.92-.06-.2-.64-.3-1.3-.3-1.98 0-3.7 3.34-6.72 7.45-6.72.22 0 .43.01.64.03C14.95 5.08 11.97 3.46 8.69 3.46zM5.18 7.3c.4 0 .72.32.72.72s-.32.72-.72.72a.72.72 0 01-.72-.72c0-.4.32-.72.72-.72zm4.3 0c.4 0 .72.32.72.72s-.32.72-.72.72a.72.72 0 01-.72-.72c0-.4.33-.72.72-.72z" fill="currentColor"/><path d="M16.5 7.3c-3.58 0-6.5 2.6-6.5 5.8 0 3.2 2.92 5.8 6.5 5.8.8 0 1.58-.14 2.3-.38l1.7.93-.5-1.53c1.4-1.1 2.3-2.57 2.3-4.22 0-3.2-2.92-5.8-6.5-5.8h.2c.3 0 0 0 0 0zm-2.5 2.6c.3 0 .55.24.55.53 0 .29-.25.53-.55.53-.3 0-.55-.24-.55-.53 0-.29.25-.53.55-.53zm4.5 0c.3 0 .55.24.55.53 0 .29-.25.53-.55.53-.3 0-.55-.24-.55-.53 0-.29.25-.53.55-.53z" fill="currentColor"/>',
    公众号:
      '<path d="M8.69 3.46C3.88 3.46 0 6.47 0 10.18c0 2.04 1.08 3.87 2.76 5.11l-.55 1.65 1.92-1.05c.88.26 1.81.39 2.75.39.31 0 .62-.02.92-.06-.2-.64-.3-1.3-.3-1.98 0-3.7 3.34-6.72 7.45-6.72.22 0 .43.01.64.03C14.95 5.08 11.97 3.46 8.69 3.46zM5.18 7.3c.4 0 .72.32.72.72s-.32.72-.72.72a.72.72 0 01-.72-.72c0-.4.32-.72.72-.72zm4.3 0c.4 0 .72.32.72.72s-.32.72-.72.72a.72.72 0 01-.72-.72c0-.4.33-.72.72-.72z" fill="currentColor"/><path d="M16.5 7.3c-3.58 0-6.5 2.6-6.5 5.8 0 3.2 2.92 5.8 6.5 5.8.8 0 1.58-.14 2.3-.38l1.7.93-.5-1.53c1.4-1.1 2.3-2.57 2.3-4.22 0-3.2-2.92-5.8-6.5-5.8h.2c.3 0 0 0 0 0zm-2.5 2.6c.3 0 .55.24.55.53 0 .29-.25.53-.55.53-.3 0-.55-.24-.55-.53 0-.29.25-.53.55-.53zm4.5 0c.3 0 .55.24.55.53 0 .29-.25.53-.55.53-.3 0-.55-.24-.55-.53 0-.29.25-.53.55-.53z" fill="currentColor"/>',
  };
  return icons[name] || null;
};

const getRouteSvg = (name) => {
  return getSocialIcon(name);
};

const getSiteIcon = (icon) => {
  const icons = {
    Blog: '文',
    Cloud: '云',
    Fire: '创',
    CompactDisc: '乐',
    Compass: '↗',
    Book: '书',
    LaptopCode: '微',
  };
  return icons[icon] || '站';
};

const getRouteHint = (link) => {
  if (link.qr) return '扫码打开';
  if (link.external) return '外部站点';
  if (link.href.startsWith('/blog')) return '博客内容';
  return '站内页面';
};

onMounted(() => {
  updateScrollState();
  window.addEventListener('scroll', updateScrollState, { passive: true });
  loadHome();
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScrollState);
  document.body.classList.remove('dialog-open');
});
</script>

<style lang="scss" scoped>
.site-shell {
  --ink: #171b1a;
  --muted: #65706a;
  --paper: #ebece5;
  --forest: #1d4d40;
  --forest-deep: #102c27;
  --line: rgb(23 27 26 / 14%);
  min-height: 100vh;
  color: var(--ink);
  background: var(--paper);
}

.skip-link {
  position: fixed;
  top: 0.75rem;
  left: 0.75rem;
  z-index: 20;
  padding: 0.7rem 0.9rem;
  color: #fff;
  background: var(--forest-deep);
  transform: translateY(-160%);
  transition: transform 180ms ease;

  &:focus {
    transform: translateY(0);
  }
}

.site-header {
  position: fixed;
  top: 1.1rem;
  left: 50%;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: min(92%, 78rem);
  min-height: 3.75rem;
  padding: 0.6rem 0.75rem 0.6rem 1rem;
  color: #f5f7ef;
  background: rgb(18 38 33 / 48%);
  border: 1px solid rgb(255 255 255 / 20%);
  box-shadow: 0 0.75rem 2rem rgb(4 17 13 / 18%);
  backdrop-filter: blur(1.15rem) saturate(125%);
  transform: translateX(-50%);
  transition:
    background 240ms ease,
    box-shadow 240ms ease,
    transform 420ms cubic-bezier(0.22, 1, 0.36, 1);

  &.is-hidden {
    transform: translate(-50%, calc(-100% - 1.5rem));
  }

  &.is-scrolled {
    color: var(--ink);
    background: rgb(235 236 229 / 86%);
    box-shadow: 0 0.75rem 1.5rem rgb(23 27 26 / 10%);
  }
}

.wordmark {
  display: grid;
  gap: 0.05rem;
  color: inherit;
  font-weight: 700;
  line-height: 1;

  span {
    font-size: 1.1rem;
  }

  small {
    font-size: 0.57rem;
    font-weight: 600;
  }
}

.site-navigation {
  display: flex;
  align-items: center;
  gap: 1.4rem;

  a {
    color: inherit;
    font-size: 0.9rem;
    font-weight: 600;

    &:hover {
      opacity: 0.64;
    }
  }
}

.homepage-mobile-tab-bar {
  display: none;
}

.menu-toggle {
  display: none;
  width: 2.65rem;
  height: 2.45rem;
  color: inherit;
  font-size: 1.6rem;
  line-height: 1;
  background: transparent;
  border: 0;
  cursor: pointer;

  &:active {
    transform: scale(0.96);
  }
}

.hero {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  overflow: hidden;
  color: #f7f9f0;
  isolation: isolate;

  &::before {
    position: absolute;
    inset: -24%;
    z-index: -1;
    pointer-events: none;
    content: '';
    background:
      radial-gradient(circle at 76% 18%, rgb(111 208 173 / 30%), transparent 28%),
      radial-gradient(circle at 18% 78%, rgb(38 108 87 / 30%), transparent 34%);
    filter: blur(1.5rem);
    opacity: 0.82;
    animation: aurora-drift 16s ease-in-out infinite alternate;
  }
}

.hero-bg {
  position: absolute;
  inset: 0;
  z-index: -2;
  transform: translate3d(0, var(--parallax-y, 0px), 0) scale(1.06);
  transition: transform 100ms linear;
  will-change: transform;
}

.hero-shade {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: rgb(9 24 20 / 48%);

  &::after {
    position: absolute;
    inset: 0;
    pointer-events: none;
    content: '';
    background: rgb(3 13 10 / 46%);
    -webkit-mask-image: radial-gradient(
      circle clamp(12rem, 24vw, 24rem) at var(--hero-pointer-x, 50%) var(--hero-pointer-y, 46%),
      transparent 0,
      rgb(0 0 0 / 18%) 48%,
      #000 100%
    );
    mask-image: radial-gradient(
      circle clamp(12rem, 24vw, 24rem) at var(--hero-pointer-x, 50%) var(--hero-pointer-y, 46%),
      transparent 0,
      rgb(0 0 0 / 18%) 48%,
      #000 100%
    );
    opacity: 0.82;
    transition:
      -webkit-mask-position 120ms linear,
      mask-position 120ms linear;
  }
}

.hero-content {
  width: min(92%, 78rem);
  padding: 7rem 0 5rem;
  animation: reveal 650ms ease both;
}

.profile-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: clamp(2rem, 5vw, 4rem);
  align-items: center;
  justify-items: start;
}

.profile-avatar {
  width: clamp(10rem, 16vw, 16rem);
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 50%;
  border: 3px solid rgb(255 255 255 / 30%);
  box-shadow: 0 1.4rem 4rem rgb(4 17 13 / 28%);
}

.hero-animate {
  opacity: 0;
  transform: translate3d(0, 1.15rem, 0) scale(0.98);
  animation: hero-item-in 760ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  animation-delay: var(--delay, 0ms);
  will-change: opacity, transform;
}

.profile-identity {
  display: grid;
  gap: 0.6rem;
}

.eyebrow {
  margin: 0;
  color: inherit;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  opacity: 0.84;
}

.profile-identity h1 {
  margin: 0;
  font-size: clamp(2.8rem, 6vw, 5.6rem);
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: 0;
}

.profile-tagline {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
  opacity: 0.8;
}

.profile-intro {
  max-width: 42rem;
  margin: 0.5rem 0 0;
  font-size: 1.06rem;
  line-height: 1.75;
  opacity: 0.82;
  text-wrap: pretty;
}

.profile-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
  margin-top: 0.5rem;
}

.social-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 4rem;
  min-height: 3rem;
  padding: 0 1.1rem;
  color: inherit;
  font-size: 1.5rem;
  border: 1px solid rgb(255 255 255 / 28%);
  border-radius: 999px;
  background: rgb(255 255 255 / 12%);
  backdrop-filter: blur(0.5rem);
  transform: translate3d(var(--magnetic-x, 0px), var(--magnetic-y, 0px), 0);
  transition:
    background 180ms ease,
    box-shadow 180ms ease,
    transform 160ms cubic-bezier(0.22, 1, 0.36, 1);

  &:hover {
    background: rgb(255 255 255 / 24%);
    box-shadow: 0 0.75rem 1.5rem rgb(4 17 13 / 18%);
  }

  span {
    font-size: 0.88rem;
    font-weight: 700;
  }
}

.social-svg {
  width: 1.5rem;
  height: 1.5rem;
}

.social-img {
  width: 1.8rem;
  height: 1.8rem;
  object-fit: contain;
  border-radius: 4px;
}

.route-svg {
  width: 1.8rem;
  height: 1.8rem;
  color: inherit;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem;
  align-items: center;
  margin-top: 1.6rem;
}

.primary-action,
.secondary-action,
.archive-link,
.article-read,
.article-empty a {
  display: inline-flex;
  gap: 0.5rem;
  align-items: center;
  color: inherit;
  font-weight: 700;
}

.legacy-glass-action {
  border: 1px solid rgb(255 255 255 / 28%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 45%),
    0 0.7rem 1.5rem rgb(4 17 13 / 14%);
  backdrop-filter: blur(0.7rem) saturate(120%);
  transform: translate3d(var(--magnetic-x, 0px), var(--magnetic-y, 0px), 0);
  transition:
    background 180ms ease,
    box-shadow 180ms ease,
    transform 160ms cubic-bezier(0.22, 1, 0.36, 1);

  &:hover {
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 56%),
      0 1rem 2rem rgb(4 17 13 / 20%);
  }

  &:active {
    transform: translate3d(var(--magnetic-x, 0px), var(--magnetic-y, 0px), 0) scale(0.98);
  }
}

.primary-action {
  padding: 0.9rem 1.1rem;
  color: var(--forest-deep);
  background: rgb(237 240 231 / 84%);

  &:hover {
    background: #fff;
  }
}

.secondary-action {
  padding: 0.9rem 1.1rem;
  color: #f7f9f0;
  background: rgb(12 40 33 / 48%);

  &:hover,
  &:focus-visible {
    background: rgb(12 40 33 / 68%);
  }
}

.hero-status {
  position: absolute;
  right: max(4%, calc((100% - 78rem) / 2));
  bottom: 2.2rem;
  display: grid;
  gap: 0.35rem;
  min-width: 13.5rem;
  padding: 1rem;
  color: #f7f9f0;
  background: rgb(11 36 30 / 50%);
  border: 1px solid rgb(255 255 255 / 20%);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 14%);
  backdrop-filter: blur(1rem) saturate(120%);

  span {
    font-size: 0.62rem;
    font-weight: 700;
  }

  strong {
    font-size: 1rem;
  }

  p {
    margin: 0;
    font-size: 0.74rem;
    opacity: 0.78;
  }
}

.writing-section,
.routes-section,
.honors-section {
  width: min(92%, 78rem);
  margin: 0 auto;
  padding: 7.5rem 0;
}

.routes-section {
  padding-top: 7.5rem;
  padding-bottom: 7rem;
}

.section-heading {
  display: flex;
  gap: 2rem;
  align-items: end;
  justify-content: space-between;
  margin-bottom: 2.4rem;

  h2 {
    margin: 0.45rem 0 0;
    font-size: clamp(2rem, 4vw, 3.4rem);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: 0;
  }

  .eyebrow {
    color: var(--forest);
  }
}

.archive-link {
  color: var(--forest);

  &:hover,
  &:focus-visible {
    text-decoration: underline;
    text-underline-offset: 0.3rem;
  }
}

.category-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
  align-items: center;
  margin: -0.7rem 0 1.6rem;
  padding: 0.55rem;
  background: rgb(246 247 241 / 72%);
  border: 1px solid rgb(255 255 255 / 70%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 84%),
    0 1rem 2.4rem rgb(23 32 29 / 8%);
  backdrop-filter: blur(1rem) saturate(145%);
}

.category-chip {
  min-height: 2.6rem;
  padding: 0 1rem;
  color: var(--muted);
  font: inherit;
  font-size: 0.86rem;
  font-weight: 700;
  background: transparent;
  border: 0;
  cursor: pointer;
  transition:
    color 180ms ease,
    background 180ms ease,
    transform 180ms ease;

  &:hover,
  &:focus-visible {
    color: var(--ink);
    background: rgb(255 255 255 / 70%);
    outline: none;
  }

  &:active {
    transform: scale(0.98);
  }

  &.active {
    color: #f6f9ed;
    background: var(--forest);
  }
}

.article-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  overflow: hidden;
  background: var(--line);
  border: 1px solid var(--line);
}

.article-entry,
.article-skeleton {
  min-height: 19rem;
  padding: 1.5rem;
  background: var(--paper);
}

.article-entry {
  display: flex;
  flex-direction: column;
  color: var(--ink);
  transition:
    background 200ms ease,
    color 200ms ease;

  &:hover,
  &:focus-visible {
    color: #f6f9ed;
    background: var(--forest);
    outline: none;
  }

  &.featured {
    grid-row: span 2;
    min-height: 100%;
    color: #f6f9ed;
    background: var(--forest);

    h3 {
      font-size: clamp(2rem, 3vw, 3.5rem);
    }
  }
}

.article-meta {
  display: flex;
  gap: 0.75rem;
  justify-content: space-between;
  color: inherit;
  font-size: 0.68rem;
  font-weight: 700;
  opacity: 0.7;
}

.article-entry h3 {
  margin: auto 0 1rem;
  font-size: 1.55rem;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0;
  text-wrap: balance;
}

.article-entry p {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: inherit;
  font-size: 0.95rem;
  line-height: 1.7;
  opacity: 0.78;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.article-read {
  margin-top: 1.75rem;
  font-size: 0.85rem;
}

.article-skeleton {
  background: linear-gradient(
    90deg,
    rgb(217 221 211 / 70%),
    rgb(235 236 229),
    rgb(217 221 211 / 70%)
  );
  background-size: 220% 100%;
  animation: shimmer 1.4s ease infinite;
}

.article-empty {
  display: flex;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
  padding: 1.5rem 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);

  p {
    margin: 0;
  }

  a {
    color: var(--forest);
  }
}

.routes-copy {
  max-width: 25rem;
  margin: 0;
  color: var(--muted);
  line-height: 1.7;
}

.honors-section {
  padding-top: 0;
}

.honors-marquee {
  --honor-gap: clamp(0.75rem, 1.3vw, 1.1rem);
  display: grid;
  gap: var(--honor-gap);
  overflow: hidden;
  perspective: 1100px;
  mask-image: linear-gradient(to right, transparent, #000 6%, #000 94%, transparent);
  -webkit-mask-image: linear-gradient(to right, transparent, #000 6%, #000 94%, transparent);
}

.honor-marquee-row {
  width: 100%;
  padding: 0.4rem 0 0.65rem;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  &:hover .honor-marquee-track,
  &:focus-within .honor-marquee-track,
  &:active .honor-marquee-track {
    animation-play-state: paused;
  }
}

.honor-marquee-track {
  display: flex;
  gap: var(--honor-gap);
  width: max-content;
  will-change: transform;
  animation: honor-marquee var(--honor-duration) linear infinite;
}

.honor-marquee-row.moves-right .honor-marquee-track {
  animation-direction: reverse;
}

.honor-marquee-group {
  display: flex;
  flex: none;
  gap: var(--honor-gap);
}

.honor-card {
  position: relative;
  display: grid;
  flex: 0 0 clamp(18rem, 26vw, 23rem);
  width: clamp(18rem, 26vw, 23rem);
  min-height: 13.5rem;
  padding: 0;
  overflow: hidden;
  color: #f6f8f0;
  font: inherit;
  text-align: left;
  background: #23483e;
  border: 1px solid rgb(255 255 255 / 52%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 52%),
    0 1.2rem 3rem rgb(16 44 39 / 13%);
  cursor: pointer;
  transform: perspective(1100px) rotateX(var(--tilt-y, 0deg)) rotateY(var(--tilt-x, 0deg))
    rotateZ(0deg);
  transform-style: preserve-3d;
  transition:
    border-color 120ms ease,
    box-shadow 240ms ease,
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1);

  &::after {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    content: '';
    background:
      radial-gradient(
        circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%),
        rgb(255 255 255 / 20%),
        transparent 32%
      ),
      linear-gradient(180deg, transparent 22%, rgb(10 31 26 / 88%) 100%);
  }

  &:hover,
  &:focus-visible {
    z-index: 2;
    border-color: rgb(184 231 204 / 88%);
    outline: 3px solid rgb(29 77 64 / 72%);
    outline-offset: 4px;
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 64%),
      0 1.8rem 4rem rgb(16 44 39 / 22%);
    transform: perspective(1100px) rotateX(var(--tilt-y, 0deg)) rotateY(var(--tilt-x, 0deg))
      translateY(-0.32rem) scale(1.012);
  }

  &:active {
    transform: perspective(1100px) scale(0.988);
  }
}

.honor-visual {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  background: #cfdbd2;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: saturate(72%) contrast(94%);
    transform: scale(1.025);
    transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
  }
}

.honor-card:hover .honor-visual img,
.honor-card:focus-visible .honor-visual img {
  transform: scale(1.075);
}

.honor-placeholder {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: rgb(255 255 255 / 34%);
  background:
    linear-gradient(135deg, rgb(255 255 255 / 14%) 0 1px, transparent 1px 18px),
    radial-gradient(circle at 22% 18%, #668c7d, transparent 34%),
    linear-gradient(145deg, #274f44, #112f29);
  background-size:
    18px 18px,
    auto,
    auto;

  span {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: clamp(4rem, 10vw, 8rem);
    font-weight: 700;
    letter-spacing: -0.08em;
  }
}

.honor-card-copy {
  position: relative;
  z-index: 2;
  display: grid;
  align-content: end;
  min-height: inherit;
  padding: clamp(1.2rem, 2.4vw, 1.8rem);
  transform: translateZ(1.5rem);

  strong {
    max-width: 24ch;
    margin-top: 0.45rem;
    font-size: clamp(1.15rem, 2vw, 1.7rem);
    line-height: 1.16;
    text-wrap: balance;
  }
}

.honor-category {
  color: #b7e7ce;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.06em;
}

.honor-summary {
  max-width: 48ch;
  margin-top: 0.7rem;
  color: rgb(246 248 240 / 76%);
  line-height: 1.58;
  text-wrap: pretty;
}

.honor-meta {
  margin-top: 1rem;
  color: rgb(246 248 240 / 64%);
  font-size: 0.75rem;
  font-weight: 700;
}

.honor-open {
  position: absolute;
  top: 1rem;
  right: 1rem;
  z-index: 2;
  padding: 0.42rem 0.55rem;
  color: rgb(246 248 240 / 74%);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  background: rgb(10 31 26 / 32%);
  border: 1px solid rgb(255 255 255 / 22%);
  backdrop-filter: blur(0.6rem);
  transform: translateZ(2rem);
}

.route-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem;
}

.route-link.is-last-odd {
  grid-column: 1 / -1;
}

.route-link {
  position: relative;
  display: grid;
  grid-template-columns: 3.8rem minmax(0, 1fr) auto;
  gap: 1rem;
  align-items: center;
  min-height: 8.8rem;
  padding: 1.1rem;
  overflow: hidden;
  color: var(--ink);
  background: rgb(246 247 241 / 72%);
  border: 1px solid rgb(255 255 255 / 72%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 86%),
    0 1.2rem 3rem rgb(23 32 29 / 8%);
  backdrop-filter: blur(1rem) saturate(145%);
  transform: perspective(900px) rotateX(var(--tilt-y, 0deg)) rotateY(var(--tilt-x, 0deg));
  transform-style: preserve-3d;
  transition:
    color 180ms ease,
    background 180ms ease,
    box-shadow 180ms ease,
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1);

  &::before {
    position: absolute;
    inset: 0;
    pointer-events: none;
    content: '';
    border: 1px solid rgb(90 187 153 / 72%);
    border-radius: inherit;
    background: radial-gradient(
      circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%),
      rgb(103 209 168 / 24%),
      transparent 34%
    );
    opacity: 0;
    transition: opacity 180ms ease;
  }

  > * {
    position: relative;
    z-index: 1;
  }

  &:hover,
  &:focus-visible {
    transform: perspective(900px) rotateX(var(--tilt-y, 0deg)) rotateY(var(--tilt-x, 0deg))
      translate3d(0, -0.12rem, 0);
    color: var(--forest);
    background: rgb(255 255 255 / 86%);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 92%),
      0 1.6rem 3.6rem rgb(23 32 29 / 12%);
    outline: none;

    &::before {
      opacity: 1;
    }
  }

  &:active {
    transform: perspective(900px) rotateX(var(--tilt-y, 0deg)) rotateY(var(--tilt-x, 0deg))
      translate3d(0, 0, 0) scale(0.99);
  }
}

.route-visual {
  display: grid;
  width: 3.8rem;
  height: 3.8rem;
  place-items: center;
  color: #f6f9ed;
  background: var(--forest);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 18%);
  font-size: 1rem;
  font-weight: 800;

  &.has-logo {
    background: rgb(255 255 255 / 74%);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 88%),
      0 0.7rem 1.6rem rgb(23 32 29 / 10%);
  }

  img {
    width: 72%;
    height: 72%;
    object-fit: contain;
  }
}

.route-copy {
  display: grid;
  min-width: 0;
  gap: 0.24rem;

  strong {
    overflow: hidden;
    color: inherit;
    font-size: clamp(1.08rem, 1.6vw, 1.42rem);
    font-weight: 800;
    line-height: 1.15;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: var(--muted);
    font-size: 0.78rem;
    font-weight: 700;
  }
}

.route-index {
  color: var(--muted);
  font-size: 0.7rem;
  font-weight: 700;
}

.route-arrow {
  align-self: start;
  color: var(--muted);
  font-weight: 800;
}

.site-footer {
  display: flex;
  gap: 1rem;
  justify-content: space-between;
  width: min(92%, 78rem);
  margin: 0 auto;
  padding: 1.5rem 0 2.2rem;
  color: var(--muted);
  font-size: 0.76rem;
  border-top: 1px solid var(--line);

  a {
    color: inherit;

    &:hover,
    &:focus-visible {
      color: var(--forest);
    }
  }
}

.qr-dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 1.5rem;
  background: rgb(7 20 16 / 54%);
  backdrop-filter: blur(0.8rem);
}

.qr-dialog {
  position: relative;
  display: grid;
  gap: 0.9rem;
  width: min(21rem, 100%);
  padding: 1.2rem;
  text-align: center;
  background: rgb(246 247 241 / 94%);
  border: 1px solid rgb(255 255 255 / 78%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 86%),
    0 2rem 5rem rgb(7 20 16 / 24%);

  img {
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
    background: #fff;
  }

  p {
    margin: 0;
    color: var(--muted);
    font-size: 0.88rem;
    font-weight: 700;
  }
}

.honor-dialog-backdrop {
  --ink: #171b1a;
  --muted: #65706a;
  --line: rgb(23 27 26 / 14%);
  z-index: 30;
  padding: clamp(1rem, 4vw, 3rem);
}

.honor-dialog-panel {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(18rem, 0.82fr);
  width: min(64rem, 100%);
  max-height: min(88dvh, 48rem);
  overflow: auto;
  color: var(--ink);
  background: rgb(239 241 233 / 98%);
  border: 1px solid rgb(255 255 255 / 82%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 90%),
    0 2.5rem 7rem rgb(7 20 16 / 34%);
}

.honor-dialog-visual {
  display: grid;
  min-height: 26rem;
  overflow: hidden;
  background: #183d34;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: saturate(74%) contrast(96%);
  }
}

.honor-dialog-placeholder {
  display: grid;
  place-items: center;
  color: rgb(255 255 255 / 44%);
  background:
    linear-gradient(135deg, rgb(255 255 255 / 12%) 0 1px, transparent 1px 20px),
    radial-gradient(circle at 32% 28%, #668c7d, transparent 35%),
    linear-gradient(145deg, #274f44, #112f29);
  background-size:
    20px 20px,
    auto,
    auto;

  span {
    font-size: clamp(1rem, 2vw, 1.5rem);
    font-weight: 800;
    letter-spacing: 0.16em;
  }
}

.honor-dialog-copy {
  display: grid;
  align-content: center;
  padding: clamp(2rem, 4vw, 3.5rem);

  h2 {
    margin: 0.65rem 0 0;
    font-size: clamp(1.65rem, 3.2vw, 2.8rem);
    line-height: 1.08;
    text-wrap: balance;
  }

  > p {
    margin: 1.2rem 0 0;
    color: var(--muted);
    line-height: 1.75;
    text-wrap: pretty;
  }

  dl {
    display: grid;
    gap: 0.75rem;
    margin: 1.8rem 0 0;
  }

  dl > div {
    display: grid;
    grid-template-columns: 4.5rem minmax(0, 1fr);
    gap: 0.75rem;
    padding-top: 0.7rem;
    border-top: 1px solid var(--line);
  }

  dt,
  dd {
    margin: 0;
  }

  dt {
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 800;
  }

  dd {
    font-size: 0.84rem;
    font-weight: 700;
    line-height: 1.5;
  }

  small {
    margin-top: 1.4rem;
    color: var(--muted);
    line-height: 1.55;
  }
}

.honor-dialog-close {
  z-index: 2;

  &:focus-visible {
    outline: 3px solid rgb(29 77 64 / 72%);
    outline-offset: 3px;
  }
}

.honor-dialog-enter-active,
.honor-dialog-leave-active {
  transition: opacity 220ms ease;

  .honor-dialog-panel {
    transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
  }
}

.honor-dialog-enter-from,
.honor-dialog-leave-to {
  opacity: 0;

  .honor-dialog-panel {
    transform: translateY(1rem) scale(0.975);
  }
}

:global(body.dialog-open) {
  overflow: hidden;
}

.qr-close {
  position: absolute;
  top: 0.45rem;
  right: 0.45rem;
  width: 2rem;
  height: 2rem;
  color: var(--ink);
  font: inherit;
  font-size: 1.3rem;
  line-height: 1;
  background: rgb(255 255 255 / 74%);
  border: 0;
  cursor: pointer;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@keyframes reveal {
  from {
    opacity: 0;
    transform: translateY(1.4rem);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes honor-marquee {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(calc(-50% - var(--honor-gap) / 2), 0, 0);
  }
}

@keyframes hero-item-in {
  0% {
    opacity: 0;
    transform: translate3d(0, 1.15rem, 0) scale(0.98);
    filter: blur(0.35rem);
  }
  70% {
    opacity: 1;
    transform: translate3d(0, -0.18rem, 0) scale(1.005);
    filter: blur(0);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
    filter: blur(0);
  }
}

@keyframes aurora-drift {
  from {
    transform: translate3d(-2%, 1%, 0) rotate(-2deg) scale(1);
  }
  to {
    transform: translate3d(2%, -2%, 0) rotate(2deg) scale(1.08);
  }
}

@keyframes shimmer {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: -120% 0;
  }
}

@media (max-width: 760px) {
  .site-header {
    top: 0.6rem;
    width: calc(100% - 1.2rem);
  }

  .menu-toggle {
    display: block;
  }

  .site-navigation {
    position: absolute;
    top: calc(100% + 0.45rem);
    right: 0;
    display: none;
    width: min(17rem, 100%);
    padding: 0.55rem;
    background: rgb(235 236 229 / 94%);
    border: 1px solid var(--line);
    box-shadow: 0 1rem 2rem rgb(23 27 26 / 14%);
    backdrop-filter: blur(1rem);

    &.is-open {
      display: grid;
    }

    a {
      padding: 0.9rem;
      color: var(--ink);
    }
  }

  .hero {
    min-height: 100vh;
  }

  .hero-content {
    padding-top: 7.8rem;
    padding-bottom: 7.4rem;
  }

  .profile-card {
    grid-template-columns: 1fr;
    justify-items: center;
    text-align: center;
  }

  .profile-intro {
    text-align: center;
  }

  .profile-links,
  .hero-actions {
    justify-content: center;
  }

  .hero-status {
    right: 4%;
    bottom: 1.3rem;
    left: 4%;
  }

  .writing-section,
  .routes-section,
  .honors-section {
    padding-top: 5rem;
    padding-bottom: 5rem;
  }

  .honors-section {
    padding-top: 0;
  }

  .honors-marquee {
    margin-inline: -0.35rem;
    mask-image: linear-gradient(to right, transparent, #000 4%, #000 96%, transparent);
    -webkit-mask-image: linear-gradient(to right, transparent, #000 4%, #000 96%, transparent);
  }

  .honor-card {
    flex-basis: min(78vw, 19rem);
    width: min(78vw, 19rem);
    min-height: 12.5rem;
  }

  .honor-dialog-panel {
    grid-template-columns: 1fr;
    max-height: 92dvh;
  }

  .honor-dialog-visual {
    min-height: 15rem;
    max-height: 38dvh;
  }

  .route-link.is-last-odd {
    grid-column: auto;
  }

  .section-heading,
  .article-empty,
  .site-footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .article-grid {
    grid-template-columns: 1fr;
  }

  .article-entry.featured {
    grid-row: auto;
  }

  .article-entry,
  .article-skeleton {
    min-height: 15rem;
  }

  .route-list {
    grid-template-columns: 1fr;
  }

  .route-link {
    grid-template-columns: 2.8rem 1fr auto;
    min-height: 7.2rem;
  }

  .route-visual {
    width: 2.8rem;
    height: 2.8rem;
  }
}

@media (max-width: 640px) {
  .homepage-mobile-content-spacer {
    padding-bottom: calc(6.5rem + env(safe-area-inset-bottom));
  }

  .homepage-mobile-tab-bar {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 30;
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 0.2rem;
    padding: 0.65rem 0.8rem calc(0.65rem + env(safe-area-inset-bottom));
    border-top: 1px solid rgb(184 244 204 / 18%);
    background: linear-gradient(180deg, rgb(8 18 15 / 78%), rgb(5 11 10 / 94%));
    box-shadow:
      0 -1rem 2.8rem rgb(0 0 0 / 28%),
      inset 0 1px 0 rgb(255 255 255 / 5%);
    backdrop-filter: blur(1.25rem) saturate(150%);
    -webkit-backdrop-filter: blur(1.25rem) saturate(150%);
  }

  .mobile-tab-item {
    display: grid;
    min-width: 0;
    min-height: 4.65rem;
    padding: 0.55rem 0.25rem 0.45rem;
    place-items: center;
    align-content: center;
    gap: 0.28rem;
    color: rgb(220 235 225 / 62%);
    font-size: 0.68rem;
    font-weight: 700;
    line-height: 1.2;
    text-align: center;
    border-radius: 0.9rem;
    transition:
      color 180ms ease,
      background 180ms ease,
      transform 180ms ease;

    &:hover,
    &:focus-visible {
      color: #b8f4cc;
      background: rgb(184 244 204 / 9%);
      outline: none;
    }

    &:active {
      transform: scale(0.96);
    }

    &.active {
      color: #07100e;
      background: #b8f4cc;
      box-shadow:
        inset 0 1px 0 rgb(255 255 255 / 58%),
        0 0.45rem 1.2rem rgb(184 244 204 / 18%);
    }
  }

  .mobile-tab-icon {
    width: 1.22rem;
    height: 1.22rem;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.7;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
  }

  .site-header.is-hidden {
    transform: translateX(-50%);
  }

  .hero::before {
    animation: none;
  }

  .hero-bg,
  .hero-shade::after,
  .hero-animate,
  .social-link,
  .legacy-glass-action,
  .route-link,
  .honor-card,
  .honor-visual img {
    transform: none !important;
    animation: none !important;
  }

  .honor-card {
    opacity: 1;
    translate: none;
  }

  .honors-marquee {
    mask-image: none;
    -webkit-mask-image: none;
  }

  .honor-marquee-row {
    scroll-snap-type: x proximity;
  }

  .honor-marquee-track {
    transform: none !important;
    animation: none !important;
    will-change: auto;
  }

  .honor-card {
    scroll-snap-align: start;
  }

  .hero-animate {
    opacity: 1;
  }
}
</style>
