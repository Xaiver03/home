<template>
  <section id="story" ref="track" :class="{ compact }" aria-label="灯下故事">
    <div ref="panel" class="panel">
      <div class="spread">
        <header><span>灯下灯　/　个人故事</span><a href="#routes">跳过故事 ↓</a></header>
        <div class="art" ref="art" aria-hidden="true">
          <div v-if="fallback" class="print">{{ chapters[index].title }}</div>
        </div>
        <article :key="index">
          <small>0{{ index + 1 }}　╱　{{ chapters[index].date }}</small>
          <h2>{{ chapters[index].title }}</h2>
          <p>{{ chapters[index].text }}</p>
          <a v-if="index === 4" href="/ask">问我的 AI 分身 →</a>
        </article>
        <nav aria-label="故事章节">
          <button
            v-for="(item, i) in chapters"
            :key="item.label"
            :aria-current="index === i ? 'step' : undefined"
            @click="choose(i)"
          >
            {{ item.label }}
          </button>
        </nav>
      </div>
    </div>
  </section>
</template>
<script setup>
import { nextTick, ref, onMounted, onBeforeUnmount } from 'vue';

import { storyPosition, chapterOffset } from '../lib/storyPosition.js';

const chapters = [
  {
    label: '书页',
    date: '2022 · 志愿',
    title: '文学与商科',
    text: '高中时，邓湘雷和文学社社长一起办了学校第一届诗词大会。填志愿时，他选了北京林业大学的工商管理。',
  },
  {
    label: '车票',
    date: '2023 — 2024 · 东京、南昌、上海、广州',
    title: '凌晨三点',
    text: '东京商赛之后，南昌、上海、广州又陆续出现在行程里。在上海的孵化营，一群人从晚上十点聊到凌晨三点，话题从病房里的课堂一路聊到扎染。',
  },
  {
    label: '电脑',
    date: '2025 · 实习',
    title: '早会之后',
    text: '“我们怎么没有一个 AI 体验官？”在一家投资机构实习时，邓湘雷主动争取了一次机会。后来，他负责给同事做 AI 培训。',
  },
  {
    label: '信封',
    date: 'LITOPIA · 写作社区',
    title: '又见文学',
    text: '填志愿时放下的文学，成了第一个产品的主题。Litopia 有一个让人写作的社区，还有一个收信工具。',
  },
  {
    label: '台灯',
    date: '现在 · 晓黎团队',
    title: '走进现场',
    text: '如今，邓湘雷和晓黎团队的工程师走进企业，和业务人员一起找问题、试方案、上线，再教团队自己使用和改进 AI 系统。',
  },
];
const track = ref(null);
const panel = ref(null);
const art = ref(null);
const index = ref(0);
const compact = ref(false);
const fallback = ref(false);
const motion = window.matchMedia('(prefers-reduced-motion: reduce), (max-height: 540px)');
let desk,
  observer,
  disposed = false;
function update() {
  compact.value = motion.matches || fallback.value;
  if (compact.value) return;
  const distance = track.value.offsetHeight - panel.value.offsetHeight;
  const { progress, chapter } = storyPosition(
    -track.value.getBoundingClientRect().top,
    distance,
    chapters.length,
  );
  index.value = chapter;
  desk?.focus(index.value, progress);
}
function choose(i) {
  if (compact.value) {
    index.value = i;
    desk?.focus(i, i / (chapters.length - 1));
    return;
  }
  const top = window.scrollY + track.value.getBoundingClientRect().top;
  window.scrollTo({
    top:
      top + chapterOffset(i, track.value.offsetHeight - panel.value.offsetHeight, chapters.length),
    behavior: 'instant',
  });
  update();
}
function degrade() {
  const wasPinned = Math.abs(panel.value.getBoundingClientRect().top) < 1;
  fallback.value = compact.value = true;
  if (wasPinned) nextTick(() => track.value?.scrollIntoView({ behavior: 'instant' }));
  desk?.dispose();
  desk = null;
}
onMounted(() => {
  update();
  observer = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        const { createDesk } = await import('../lib/desk.js');
        if (disposed) return;
        desk = createDesk(art.value, choose, motion, degrade);
        desk.focus(index.value, index.value / (chapters.length - 1));
      } catch {
        degrade();
      }
    },
    { rootMargin: '200px' },
  );
  observer.observe(track.value);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  motion.addEventListener('change', update);
});
onBeforeUnmount(() => {
  disposed = true;
  observer.disconnect();
  window.removeEventListener('scroll', update);
  window.removeEventListener('resize', update);
  motion.removeEventListener('change', update);
  desk?.dispose();
});
</script>
<style scoped>
#story {
  height: 380svh;
  background: #0d1b1d;
  color: #fff1d3;
}
.panel {
  position: sticky;
  top: 0;
  height: 100svh;
  background:
    radial-gradient(ellipse at 70% 50%, #53412f, transparent 47%),
    linear-gradient(125deg, #102829, #10181e 80%);
  display: grid;
  place-items: center;
  overflow: hidden;
}
.spread {
  width: min(88%, 1320px);
  height: min(76%, calc(100% - 192px));
  display: grid;
  grid-template-columns: 36% 64%;
  grid-template-rows: auto 1fr auto;
  align-items: center;
}
header,
nav {
  grid-column: 1/-1;
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  letter-spacing: 0.12em;
}
.art {
  grid-column: 2;
  grid-row: 2;
  height: 100%;
  min-height: 0;
  position: relative;
}
.art :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
article {
  grid-area: 2/1;
  animation: enter 0.52s ease-out;
}
small,
a {
  color: #ebbc7e;
}
h2,
.print {
  font:
    500 clamp(36px, 5vw, 78px)/1.2 'Songti SC',
    serif;
  letter-spacing: 0.05em;
  margin: 22px 0;
}
p {
  color: #d5d4c6;
  line-height: 2;
  font-size: clamp(15px, 1.25vw, 19px);
  max-width: 23em;
}
nav {
  gap: 1%;
  z-index: 1;
}
button {
  flex: 1;
  background: none;
  border: 0;
  border-top: 1px solid #ffffff40;
  color: #c3c9bc;
  padding: 16px 0;
  cursor: pointer;
  letter-spacing: 0.12em;
}
button:hover,
button[aria-current] {
  color: #ffce85;
  border-color: currentColor;
}
:is(button, a):focus-visible {
  outline-color: #ffce85;
}
.print {
  margin: auto;
  width: fit-content;
  padding: 1em 0.5em;
  writing-mode: vertical-rl;
  background: #ebd7b1;
  color: #293331;
  transform: rotate(8deg);
}
@keyframes enter {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}
@media (max-width: 800px) {
  .spread {
    height: calc(100% - 196px);
    grid-template-columns: 100%;
    grid-template-rows: auto 1fr 195px auto;
  }
  .art {
    grid-area: 2/1;
  }
  article {
    grid-area: 3/1;
    align-self: start;
  }
  h2 {
    font-size: 32px;
    margin: 8px 0;
  }
  p {
    font-size: 14px;
    line-height: 1.7;
    max-width: none;
    margin: 6px 0;
  }
  small,
  header,
  button {
    font-size: 12px;
  }
  .print {
    font-size: 22px;
    writing-mode: horizontal-tb;
  }
}
#story.compact {
  height: auto;
}
.compact .panel {
  position: relative;
  min-height: 680px;
}
@media (prefers-reduced-motion: reduce) {
  article {
    animation: none;
  }
}
</style>
