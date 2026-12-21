<script setup>
const event = useRequestEvent();
if (event) setResponseStatus(event, 404);

useSeoMeta({
  title: '页面未找到｜灯下灯',
  description: '你访问的页面不存在或已经移动。',
  robots: 'noindex, nofollow',
});
</script>

<template>
  <main class="missing-page">
    <span>404</span>
    <h1>没有找到这个页面</h1>
    <nuxt-link to="/">返回博客首页</nuxt-link>
  </main>
</template>

<style lang="scss" scoped>
.missing-page {
  min-height: 100dvh;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 1.6rem;
  padding: 2rem;
  text-align: center;
  color: $main-text-color;
  background: $main-background-color;

  span {
    letter-spacing: 0.2em;
    color: $secondary-text-color;
  }

  h1 {
    margin: 0;
    font: 600 clamp(2rem, 7vw, 5rem) / 1.35 $font-serif;
  }

  a {
    margin-top: 1rem;
    padding: 1rem 2rem;
    border-radius: 3rem;
    color: $main-background-color;
    background: $main-text-color;
  }
}
</style>
