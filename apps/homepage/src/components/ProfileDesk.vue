<template>
  <nav class="desk" aria-label="书桌快捷入口">
    <div ref="art" class="art" aria-hidden="true">
      <span v-if="fallback">灯下灯</span>
    </div>
    <div class="links">
      <a
        v-for="(link, key) in deskLinks"
        :key="key"
        :href="link.href"
        :class="{ highlighted: hovered === key }"
        @focus="desk?.focus(key)"
        @blur="desk?.focus(null)"
        @pointerenter="desk?.focus(key)"
        @pointerleave="desk?.focus(null)"
      >
        {{ link.label }}
      </a>
    </div>
  </nav>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { deskLinks } from '@/lib/deskLinks';

const art = ref(null);
const hovered = ref(null);
const fallback = ref(false);
let desk;
let disposed = false;
function degrade() {
  fallback.value = true;
  hovered.value = null;
  desk?.dispose();
  desk = null;
}
onMounted(async () => {
  try {
    const { createDesk } = await import('../lib/desk.js');
    if (disposed) return;
    desk = createDesk(
      art.value,
      (key) => window.location.assign(deskLinks[key].href),
      window.matchMedia('(prefers-reduced-motion: reduce)'),
      degrade,
      (key) => {
        hovered.value = key;
      },
    );
  } catch {
    degrade();
  }
});
onBeforeUnmount(() => {
  disposed = true;
  desk?.dispose();
});
</script>

<style scoped>
.desk {
  min-width: 0;
  width: 100%;
}
.art {
  display: grid;
  place-items: center;
  position: relative;
  aspect-ratio: 1.38;
  background: radial-gradient(ellipse, #edab5429, transparent 68%);
}
.art :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.art span {
  font:
    500 clamp(40px, 6vw, 96px) 'Songti SC',
    serif;
  letter-spacing: 0.18em;
  color: #ffd998;
}
.links {
  display: flex;
  justify-content: space-evenly;
  gap: 0.25rem;
}
a {
  padding: 0.8rem 0.15rem;
  font-size: clamp(0.8rem, 1.2vw, 1rem);
  border-bottom: 1px solid transparent;
}
a:is(:hover, :focus-visible, .highlighted) {
  color: #ffda9c;
  border-color: currentColor;
  outline-color: currentColor;
}
</style>
