<template>
  <a class="skip-link" href="#articles">跳到文章列表</a>

  <div class="site-shell" :inert="honorDialogOpen || qrDialogOpen || undefined">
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
        :style="{ '--parallax-y': `${heroParallax}px`, '--pullback': 1 + heroParallax / 650 }"
        @pointermove="handleHeroPointerMove"
        @pointerleave="resetHeroPointer"
      >
        <Background class="hero-bg" />
        <div class="hero-shade"></div>

        <div class="hero-content">
          <div class="profile-card">
            <div class="profile-identity">
              <img
                v-if="profileAvatar"
                class="profile-avatar hero-animate"
                :src="profileAvatar"
                alt="头像"
                style="--delay: 0ms"
              />
              <p class="eyebrow hero-animate" style="--delay: 100ms">
                {{ profileName === '邓湘雷' ? '灯下灯' : profileName }}
              </p>
              <h1 id="hero-title" class="hero-animate" style="--delay: 200ms">邓湘雷</h1>
              <p v-if="profileTagline" class="profile-tagline hero-animate" style="--delay: 300ms">
                {{ profileProfession
                }}<span v-if="profilePersonality"> · {{ profilePersonality }}</span>
              </p>
              <p v-if="profileIntro" class="profile-intro hero-animate" style="--delay: 400ms">
                {{ profileIntro }}
              </p>

              <div class="hero-actions hero-animate" style="--delay: 600ms">
                <a
                  class="primary-action legacy-glass-action"
                  href="#articles"
                  @pointermove="handleMagneticMove"
                  @pointerleave="resetInteractiveEffect"
                  >读文章 <span aria-hidden="true">↓</span></a
                >
                <a class="secondary-action" v-if="projects.length" href="#routes">看项目 ↓</a>
                <a class="secondary-action" href="#contact">联系我 ↓</a>
              </div>
            </div>
            <ProfileDesk />
          </div>
        </div>
      </section>

      <section v-if="projects.length" id="routes" class="folio" aria-labelledby="routes-title">
        <div class="section-heading">
          <h2 id="routes-title">最近在做什么</h2>
          <span>01　/　项目</span>
        </div>
        <div class="projects">
          <div class="project-list">
            <div
              v-for="(link, i) in projects"
              :key="link.href"
              class="project"
              :class="{ current: selectedProject === link }"
              @pointerenter="previewIndex = i"
            >
              <button
                type="button"
                :aria-pressed="selectedProject === link"
                @focus="previewIndex = i"
                @click="previewIndex = i"
              >
                <img
                  v-if="link.logo"
                  :src="link.logo"
                  alt=""
                  @error="$event.target.hidden = true"
                />
                {{ link.name }}
              </button>
              <a
                :href="link.href"
                :aria-label="'访问' + link.name"
                :target="link.external ? '_blank' : undefined"
                rel="noreferrer"
                >↗</a
              >
            </div>
          </div>
          <a
            :key="selectedProject.href"
            :href="selectedProject.href"
            rel="noreferrer"
            :target="selectedProject.external ? '_blank' : undefined"
            :aria-label="'访问' + selectedProject.name"
            class="project-print"
            :class="'print-' + selectedProject.rank"
            @pointermove="handleTiltMove"
            @pointerleave="resetInteractiveEffect"
          >
            <div class="print-art" aria-hidden="true">
              <template v-if="selectedProject.rank === 0">
                <div class="orbit" v-for="i in 9" :key="i" :style="{ '--i': i }"></div>
                <img
                  class="symbol"
                  :src="selectedProject.logo"
                  alt=""
                  v-if="selectedProject.logo"
                />
              </template>
              <div v-else-if="selectedProject.rank === 1" class="system">
                <div v-for="i in 3" :key="i">
                  <img v-if="i === 3 && selectedProject.logo" :src="selectedProject.logo" alt="" />
                </div>
              </div>
              <div v-else-if="selectedProject.rank === 2" class="volume">
                理想国<small>Litopia</small>
              </div>
              <svg
                v-else-if="selectedProject.rank === 3"
                viewBox="0 0 600 350"
                fill="none"
                stroke="currentColor"
              >
                <path
                  v-for="i in 42"
                  :key="i"
                  :d="
                    'M-10 ' +
                    (110 + i * 4) +
                    ' C190 ' +
                    (390 - i * 7) +
                    ' 360 ' +
                    (-170 + i * 12) +
                    ' 620 ' +
                    (160 + i * 2)
                  "
                />
              </svg>
              <strong v-else>{{ selectedProject.name }}</strong>
            </div>
            <span>{{ selectedProject.host || selectedProject.name }}　↗</span>
          </a>
        </div>
      </section>

      <section id="articles" class="folio" aria-labelledby="articles-title">
        <div class="section-heading">
          <h2 id="articles-title">最近在写什么</h2>
          <span>02　/　写作</span>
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

        <div
          v-else-if="visibleArticles.length"
          class="article-grid"
          :style="{ '--article-rows': Math.max(1, Math.min(5, visibleArticles.length - 1)) }"
        >
          <a
            v-for="(article, index) in visibleArticles.slice(0, 6)"
            :key="article.id"
            class="article-entry"
            :class="{ featured: index === 0 }"
            :href="article.url"
            @pointermove="handleTiltMove"
          >
            <div class="article-meta">
              <span>{{
                categories.find((c) => c.id === article.typeId)?.theme ||
                (index ? '随笔与文章' : '最近更新')
              }}</span>
              <time :datetime="article.updatedTime || undefined">{{
                formatArticleDate(article.updatedTime)
              }}</time>
            </div>
            <h3>{{ article.topic }}</h3>
            <template v-if="index === 0">
              <p>{{ article.introduction }}</p>
              <span class="article-read">阅读全文 →</span>
            </template>
            <span v-else class="floating journal" aria-hidden="true"
              >{{ article.topic }}
              <small>灯下灯　/　{{ formatArticleDate(article.updatedTime) }}</small>
            </span>
          </a>
        </div>

        <div v-else class="article-empty">
          <p>
            {{
              selectedCategoryId === 'all' ? '文章列表正在同步。' : '这个分类下暂时没有公开文章。'
            }}
          </p>
        </div>
        <a class="archive-link" href="/blog/log/article">{{ articleCountLabel }} →</a>
      </section>

      <section v-if="archive.length" class="folio" id="honors" aria-labelledby="honors-title">
        <div class="section-heading">
          <h2 id="honors-title">经历与荣誉</h2>
          <span>03　/　档案</span>
        </div>
        <button
          v-for="honor in shownHonors"
          :key="honor.id"
          type="button"
          class="archive-row"
          @pointermove="handleTiltMove"
          @click="openHonor(honor, $event.currentTarget)"
          aria-haspopup="dialog"
        >
          <span>{{ honor.date?.slice(0, 4) }}</span
          ><strong>{{ honor.title }}</strong> <span>{{ honor.category }}</span
          ><span aria-hidden="true">↗</span>
          <img
            v-if="hasHonorImage(honor)"
            class="floating"
            :src="honor.image"
            alt=""
            loading="lazy"
            @error="markHonorImageFailed(honor.id)"
          />
        </button>
        <button
          v-if="archive.length > 5"
          class="more"
          :aria-expanded="expanded"
          @click="toggleArchive"
        >
          {{ expanded ? '收起档案 ↑' : '查看全部 ' + archive.length + ' 项 ↓' }}
        </button>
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
      <div
        v-if="qrDialogOpen"
        class="qr-dialog-backdrop qr-overlay"
        @click.self="closeQr"
        @keydown.esc="closeQr"
        @keydown.tab.prevent
      >
        <section class="qr-dialog" role="dialog" aria-modal="true" aria-label="公众号二维码">
          <button
            class="qr-close"
            type="button"
            aria-label="关闭二维码"
            ref="qrClose"
            @click="closeQr"
          >
            ×
          </button>
          <img v-if="!qrFailed" :src="qrImage" alt="公众号二维码" @error="qrFailed = true" />
          <p v-if="qrFailed" class="qr-fallback">
            {{
              qrImage === '/uploads/wechat-qr.jpg'
                ? '在微信中搜索公众号「灯火间」'
                : '二维码暂时无法加载'
            }}
          </p>
          <p v-else>扫码查看公众号</p>
        </section>
      </div>
    </Teleport>
    <footer class="site-footer" id="contact" :class="{ lit }">
      <div class="contact-wrap">
        <div>
          <h2>联系我</h2>
          <div class="contact-links">
            <a
              v-for="link in contacts"
              :key="link.href"
              :href="link.href"
              :target="link.external ? '_blank' : undefined"
              rel="noreferrer"
              @click="handleRouteClick(link, $event)"
              >{{ link.name }} ↗</a
            >
            <a href="/blog/message">留言 ↗</a><a href="/ask">问我的 AI 分身 ↗</a>
          </div>
        </div>
        <button
          class="lamp"
          type="button"
          aria-label="台灯"
          :aria-pressed="lit"
          @click="lit = !lit"
        >
          <svg viewBox="0 0 260 210" fill="none" aria-hidden="true">
            <path class="beam" d="M135 84 L80 190 H257 L202 84Z" fill="url(#lamplight)" />
            <defs>
              <linearGradient id="lamplight" x2="0" y2="1">
                <stop stop-color="#ffc978" stop-opacity=".6" />
                <stop offset="1" stop-color="#ffcd78" stop-opacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M69 177 24 87 151 24 165 43"
              stroke="#c3975c"
              stroke-width="7"
              stroke-linejoin="round"
            />
            <circle cx="24" cy="87" r="9" fill="#f2bc75" />
            <path
              d="M31 182Q31 162 69 162T107 182Z M127 84Q139 36 169 36T211 84Z"
              fill="#286256"
              stroke="#87a692"
            />
            <ellipse cx="169" cy="84" rx="42" ry="6" fill="currentColor" />
            <path d="M194 88v32" stroke="#dfb980" />
            <circle cx="194" cy="122" r="4" fill="#dfb980" />
          </svg>
        </button>
      </div>
      <div class="colophon">
        <span>{{ homeText.siteAuthor }}</span
        ><a href="#top">回到顶部 ↑</a>
      </div>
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
  organizeLinks,
  normalizeSiteLink,
} from '@/lib/homeContent';
import { getHeaderScrollState, getMagneticOffset, getPointerEffect } from '@/lib/interaction';
import {
  DEFAULT_PROFILE,
  profileSummary,
  getPublicHonors,
  mergePublicHonors,
  orderArchive,
} from '@/lib/profileContent';
import defaultSiteLinks from '@/assets/siteLinks.json';
import ProfileDesk from '@/components/ProfileDesk.vue';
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
const groupedLinks = computed(() => organizeLinks(siteLinks.value, socialLinks.value));
const projects = computed(() => groupedLinks.value.projects);
const contacts = computed(() => groupedLinks.value.contacts);
const previewIndex = ref(0);
const selectedProject = computed(() => projects.value[previewIndex.value] || projects.value[0]);
const lit = ref(true);
const expanded = ref(false);
const archive = computed(() => orderArchive(publicHonors.value));
const shownHonors = computed(() => (expanded.value ? archive.value : archive.value.slice(0, 5)));
const toggleArchive = () => {
  expanded.value = !expanded.value;
  if (!expanded.value) nextTick(() => document.getElementById('honors')?.scrollIntoView());
};
const articleListLoading = computed(() => isLoading.value || isFilterLoading.value);
const articleCountLabel = computed(() => {
  if (articleListLoading.value) return '文章加载中';
  if (!totalArticleCount.value) return '文章列表';
  return `全部文章 ${totalArticleCount.value} 篇`;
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
      const summary = profileSummary(info);
      profileProfession.value = summary.profession;
      profilePersonality.value = info.personality || DEFAULT_PROFILE.personality;
      profileIntro.value = summary.introduction;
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

let categoryRequest = 0;
const selectCategory = async (categoryId) => {
  const normalizedId = String(categoryId);
  if (selectedCategoryId.value === normalizedId && normalizedId !== 'all') return;

  const request = ++categoryRequest;
  selectedCategoryId.value = normalizedId;
  if (normalizedId === 'all') {
    isFilterLoading.value = false;
    filteredArticles.value = [];
    return;
  }

  isFilterLoading.value = true;
  const response = await getArticlesByCategory(normalizedId);
  if (request !== categoryRequest) return;
  filteredArticles.value = normalizeArticles(response);
  isFilterLoading.value = false;
};

const qrClose = ref(null);
const qrFailed = ref(false);
let qrTrigger;
const closeQr = () => {
  qrDialogOpen.value = false;
  nextTick(() => qrTrigger?.focus());
};
const handleRouteClick = (link, event) => {
  if (!link.qr) return;
  event.preventDefault();
  qrTrigger = event.currentTarget;
  qrFailed.value = false;
  qrImage.value = link.qrImage;
  qrDialogOpen.value = true;
  nextTick(() => qrClose.value?.focus());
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
  --paper: #f7f5ed;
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
  background: linear-gradient(160deg, rgb(9 24 20 / 64%), rgb(12 38 31 / 80%));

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

.hero:after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 4rem;
  pointer-events: none;
  background: linear-gradient(transparent, var(--paper));
  opacity: calc((1 - var(--pullback, 1)) * 12);
}
.hero-content {
  width: min(92%, 78rem);
  padding: 7rem 0 5rem;
  animation: reveal 650ms ease both;
}

.profile-card {
  scale: var(--pullback, 1);
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr);
  gap: clamp(1rem, 3vw, 3rem);
  align-items: center;
  justify-items: start;
}

.profile-avatar {
  width: clamp(4.5rem, 7vw, 6rem);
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

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
  align-items: center;
  margin-top: 0.9rem;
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
  background: transparent;

  &:hover,
  &:focus-visible {
    background: rgb(12 40 33 / 68%);
  }
}

.folio,
.contact-wrap,
.colophon {
  width: min(88%, 72rem);
  margin: auto;
}
.folio {
  padding: clamp(4rem, 7vw, 7rem) 0;
  scroll-margin-top: 3rem;
}
.folio + .folio {
  border-top: 1px solid var(--line);
}
.section-heading,
.colophon,
.contact-wrap,
.project,
.article-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.section-heading {
  margin-bottom: clamp(2rem, 4vw, 3.6rem);
}
.section-heading span,
.article-meta,
.colophon,
.archive-row span {
  font-size: 0.84rem;
  color: var(--muted);
}
h2 {
  font:
    600 clamp(2rem, 4vw, 3.75rem)/1.2 'Songti SC',
    serif;
  letter-spacing: 0.03em;
  margin: 0;
}
.projects,
.article-grid {
  display: grid;
  grid-template-columns: 4fr 6fr;
  gap: 6%;
  align-items: center;
}
.project,
.archive-row,
.article-entry:not(.featured) {
  border-bottom: 1px solid var(--line);
}
.project {
  transition:
    color 0.25s,
    padding 0.25s;
  color: #67716a;
}
.project.current {
  color: var(--forest);
  border-color: currentColor;
  padding-left: 0.65rem;
}
.project button,
.archive-row,
.category-chip,
.more,
.lamp {
  background: none;
  border: 0;
  cursor: pointer;
  color: inherit;
  padding: 0;
}
.project button {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex: 1;
  padding: 1.65rem 0;
  font-size: clamp(1.15rem, 2vw, 1.65rem);
  font-weight: 550;
  text-align: left;
}
.project img {
  width: 2rem;
  height: 2rem;
  object-fit: contain;
  border-radius: 23%;
}
.project > a {
  font-size: 1.5rem;
  padding: 0.7rem;
}
.project-print {
  aspect-ratio: 1.6;
  position: relative;
  display: grid;
  place-items: center;
  background: #133c33;
  color: #ebefe0;
  overflow: hidden;
  animation: reveal 0.45s ease both;
  isolation: isolate;
}
.project-print > span {
  position: absolute;
  bottom: 6%;
  left: 5%;
  font: 0.86rem monospace;
}
.print-art {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  position: absolute;
  transform: perspective(800px) rotateX(var(--tilt-y, 0deg)) rotateY(var(--tilt-x, 0deg));
  transition: transform 0.3s ease-out;
}
.orbit {
  position: absolute;
  width: 65%;
  height: 52%;
  border-radius: 100%;
  border: 1px solid #d4ffba80;
  transform: rotate(calc(var(--i) * 10deg - 53deg));
}
.symbol {
  width: 17%;
  filter: brightness(0) invert(1);
}
.print-0 {
  background: radial-gradient(ellipse at 48% 52%, #557950, #12382f 68%);
}
.print-1 {
  background: linear-gradient(140deg, #c2d6e5, #658298);
  color: white;
}
.system {
  width: 42%;
  aspect-ratio: 1;
  transform: rotateX(58deg) rotateZ(-36deg);
  transform-style: preserve-3d;
}
.system div {
  position: absolute;
  inset: 0;
  border: 2px solid #ffffffb5;
  background: #ffffff54;
  border-radius: 16%;
  box-shadow: -18px 30px 38px #06285130;
  display: grid;
  place-items: center;
}
.system div:first-child {
  transform: translateZ(-52px);
}
.system div:last-child {
  transform: translateZ(52px);
  background: #fff9;
}
.system img {
  width: 45%;
  border-radius: 20%;
}
.print-2 {
  background: linear-gradient(125deg, #5d3025, #ad6642 60%, #9c5b40);
}
.volume {
  width: 32%;
  aspect-ratio: 0.76;
  background: linear-gradient(90deg, #cec1a2, #ede4ce 4%, #d7c8a8 6%, #f6efd9 8%, #ebdfc5);
  color: #452e21;
  transform: rotate(-13deg);
  box-shadow:
    2px 3px #baac93,
    5px 6px #fff9e8,
    18px 24px 30px #2d100d77;
  padding: 10% 6%;
  font:
    600 clamp(1.2rem, 2.8vw, 2.8rem) 'Songti SC',
    serif;
  white-space: nowrap;
}
.volume small {
  display: block;
  font: italic 1rem Georgia;
  margin-top: 0.6rem;
}
.print-3 {
  background: linear-gradient(130deg, #142854, #1560b7);
  color: #c5e7ff;
}
.print-3 svg {
  width: 108%;
}
.category-filter,
.contact-links {
  display: flex;
  gap: 0.75rem 1.5rem;
  flex-wrap: wrap;
}
.category-filter {
  margin-bottom: 2rem;
  color: var(--muted);
}
.category-chip {
  padding: 0.3rem 0;
  border-bottom: 2px solid transparent;
}
.category-chip.active,
.category-chip:hover {
  color: var(--forest);
  border-color: currentColor;
}
.article-grid {
  grid-template-columns: 5fr 6fr;
  align-items: stretch;
  gap: 0 6%;
}
.article-entry {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.65rem;
  padding: 1.35rem 0;
  transition: color 0.2s;
}
.article-entry:hover,
.archive-row:hover,
.more:hover,
.archive-link:hover {
  color: #31785e;
}
.article-entry h3 {
  font-size: clamp(1.05rem, 1.6vw, 1.42rem);
  margin: 0;
  font-weight: 550;
  line-height: 1.45;
}
.featured {
  min-height: 25rem;
  justify-content: end;
  padding: clamp(1.4rem, 3vw, 3rem);
  background: radial-gradient(ellipse at 70% 8%, #4e7964, transparent 50%), #102f29;
  color: #f9edd3;
  isolation: isolate;
  overflow: hidden;
}
.featured:before {
  content: '';
  position: absolute;
  z-index: -1;
  width: 80%;
  aspect-ratio: 1;
  border-radius: 50%;
  right: -13%;
  top: -25%;
  background: repeating-radial-gradient(circle, transparent 0 7px, #e4ca9138 7px 8px);
}
.featured:hover,
.featured .article-meta {
  color: #fff7e3;
}
.featured h3 {
  font:
    600 clamp(1.8rem, 3vw, 3rem)/1.3 'Songti SC',
    serif;
}
.featured p {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.85;
  margin: 0.4rem 0 1.2rem;
  color: #e1dfcd;
}
.floating {
  position: absolute;
  z-index: 4;
  pointer-events: none;
  left: clamp(8rem, var(--spotlight-x, 65%), calc(100% - 8rem));
  top: 50%;
  width: 15rem;
  max-height: 15rem;
  object-fit: contain;
  box-shadow: 0 1rem 2rem #0b221d29;
  opacity: 0;
  transform: translate(-50%, -50%) rotate(-4deg) scale(0.92);
  transition:
    opacity 0.18s,
    transform 0.25s,
    left 0.18s;
}
.journal {
  aspect-ratio: 0.8;
  width: 10rem;
  display: grid;
  place-items: center;
  text-align: center;
  padding: 1rem;
  background: #cfa875;
  color: #2d281e;
  font:
    600 1.2rem 'Songti SC',
    serif;
  border-left: 6px double #784a30;
  overflow: hidden;
}
.journal small {
  font: 0.66rem system-ui;
  border-top: 1px solid currentColor;
  padding-top: 0.75rem;
}
.article-entry:nth-child(odd) .journal {
  background: #193e34;
  color: #f0e2c3;
  border-color: #cba964;
}
.qr-overlay {
  --muted: #173c34;
}
.qr-fallback {
  padding: 2.6rem 0 1.5rem;
}
.article-grid:has(.featured:only-child) {
  grid-template-columns: 1fr;
}
.article-grid .featured {
  grid-row: 1 / span var(--article-rows, 5);
}

@media (hover: hover) and (min-width: 761px) {
  :is(.article-entry, .archive-row):hover .floating {
    opacity: 1;
    transform: translate(-50%, -64%) rotate(4deg);
  }
}
.article-skeleton {
  min-height: 10rem;
  background: #1128190a;
}
.archive-link,
.more {
  color: var(--forest);
  font-weight: 600;
  margin-top: 2rem;
  display: inline-flex;
}
.archive-row {
  width: 100%;
  display: grid;
  grid-template-columns: 12% 1fr 18% auto;
  gap: 1rem;
  align-items: center;
  text-align: left;
  position: relative;
  border-bottom: 1px solid var(--line);
  padding: 1.5rem 0;
}
.archive-row strong {
  font-size: clamp(1rem, 1.7vw, 1.4rem);
  font-weight: 500;
}
.archive-row span:last-of-type {
  font-size: 1.4rem;
}
.site-footer {
  color: #f0ead8;
  background: #0b211d;
  padding: 4rem 0 2rem;
  position: relative;
  isolation: isolate;
}
.site-footer:before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  opacity: 0;
  background: radial-gradient(ellipse at 78% 45%, #ae722b55, transparent 48%);
  transition: opacity 0.6s;
}
.site-footer.lit:before,
.lit .beam {
  opacity: 1;
}
.contact-links {
  margin: 2rem 0;
}
.site-footer a:hover {
  color: #ffd88d;
}
.site-footer :focus-visible {
  outline-color: #ffd88d;
}
.colophon {
  border-top: 1px solid #ffffff30;
  padding-top: 1.5rem;
  margin-top: 3rem;
  color: #c6ccc0;
}
.lamp {
  width: min(26vw, 19rem);
  color: #706451;
  flex: none;
}
.lit .lamp {
  color: #ffdf91;
}
.beam {
  opacity: 0;
  transition: opacity 0.45s;
}
.lamp svg {
  width: 100%;
  transition: transform 0.3s;
}
.lamp:hover svg {
  transform: rotate(2deg);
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
    padding-top: 5.8rem;
    padding-bottom: 6rem;
  }

  .profile-card {
    grid-template-columns: 1fr;
    justify-items: center;
    text-align: center;
  }

  .profile-intro {
    text-align: center;
  }

  .hero-actions {
    justify-content: center;
  }

  .profile-avatar {
    justify-self: center;
    width: 3.75rem;
  }
  .profile-identity {
    gap: 0.45rem;
  }
  .profile-tagline {
    font-size: 0.93rem;
  }
  .profile-intro {
    font-size: 0.94rem;
    line-height: 1.65;
  }

  .profile-card {
    gap: 0.5rem;
  }
  .hero-actions {
    margin-top: 0.4rem;
  }
  .hero-actions a {
    padding: 0.7rem;
    font-size: 0.88rem;
  }
  .hero-actions {
    gap: 0.45rem;
  }
  .projects,
  .article-grid {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .project button {
    padding: 1rem 0;
  }
  .project-print {
    margin-top: 1.5rem;
  }
  .section-heading span {
    font-size: 0.74rem;
  }
  .article-grid .featured {
    min-height: 19rem;
    grid-row: auto;
  }
  .archive-row {
    grid-template-columns: 3rem 1fr auto;
    gap: 0.5rem;
    padding: 1rem 0;
  }
  .archive-row span:nth-of-type(2),
  .floating {
    display: none;
  }
  .site-footer {
    padding-bottom: calc(7rem + env(safe-area-inset-bottom));
  }
  .contact-links {
    font-size: 0.9rem;
    gap: 1rem;
  }
  .lamp {
    width: 33vw;
  }
  .category-filter {
    gap: 0.4rem 1rem;
    font-size: 0.9rem;
  }
  .volume {
    font-size: clamp(1.1rem, 5vw, 2rem);
  }
  .honor-dialog-panel {
    grid-template-columns: 1fr;
    max-height: 92dvh;
  }

  .honor-dialog-visual {
    min-height: 15rem;
    max-height: 38dvh;
  }
}

@media (max-width: 640px) {
  .homepage-mobile-content-spacer {
    padding-bottom: 0;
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

  .profile-card {
    scale: 1;
  }
  .hero:after {
    display: none;
  }
  .hero::before {
    animation: none;
  }

  .hero-bg,
  .hero-shade::after,
  .hero-animate,
  .legacy-glass-action,
  .project-print,
  .print-art,
  .lamp svg {
    transform: none !important;
    animation: none !important;
  }
  .hero-animate {
    opacity: 1;
  }
}
</style>
