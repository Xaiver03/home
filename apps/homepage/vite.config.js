/* eslint-disable no-undef */
import { defineConfig, loadEnv } from 'vite';
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers';
import { resolve } from 'path';
import { writeFileSync } from 'node:fs';
import { VitePWA } from 'vite-plugin-pwa'; // PWA已重新启用，但排除API路径
import vue from '@vitejs/plugin-vue';
import AutoImport from 'unplugin-auto-import/vite';
import Components from 'unplugin-vue-components/vite';
import viteCompression from 'vite-plugin-compression';

// https://vitejs.dev/config/
export default ({ mode }) => {
  const blogApiTarget =
    process.env.VITE_BLOG_API_TARGET ||
    (process.env.VITE_BLOG_API_PORT
      ? `http://localhost:${process.env.VITE_BLOG_API_PORT}`
      : 'https://xaiverdeng.site');

  // 每次构建生成唯一版本号，注入前端并写入 dist/version.json。
  // 页面据此判断自己是不是旧包；是旧包就主动清 SW/缓存后重载，避免卡在旧 HTML/旧 JS 上。
  const buildId = process.env.VITE_BUILD_ID || String(Date.now());

  return defineConfig({
    define: {
      __BUILD_ID__: JSON.stringify(buildId),
    },
    plugins: [
      // 产出构建版本清单供前端自愈比对（不进入 SW 预缓存，始终走网络）。
      {
        name: 'emit-version-json',
        apply: 'build',
        writeBundle(options) {
          const outDir = options.dir || resolve(__dirname, 'dist');
          writeFileSync(
            resolve(outDir, 'version.json'),
            JSON.stringify({ buildId, builtAt: new Date().toISOString() }),
          );
        },
      },
      vue(),
      AutoImport({
        imports: ['vue'],
        resolvers: [ElementPlusResolver()],
      }),
      Components({
        resolvers: [ElementPlusResolver()],
      }),
      // PWA已重新启用，但完全排除API路径
      VitePWA({
        registerType: 'autoUpdate',
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,

          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/api/, // API 路径
            /^\/ask/, // AI 分身问答页
            /^\/admin/, // 管理后台
            /^\/blog/, // 博客前台
            /^\/about/, // 博客-关于
            /^\/link/, // 博客-友链
            /^\/log/, // 博客-文章
            /^\/message/, // 博客-留言
            /^\/reward/, // 博客-赞赏
            /^\/_nuxt/, // Nuxt 静态资源
            /^\/music/, // 音乐 API
            /^\/static/, // 静态资源
            /^\/uploads/, // 上传文件
          ],

          // 缓存静态资源，但完全排除API。
          // 不含 html：入口 HTML 一旦被预缓存，SW 会一直返回旧 HTML，
          // 而旧 HTML 引用的是已删除的旧 hash JS，导致整站接口调用全部失败。
          globPatterns: ['**/*.{js,css,ico,png,jpg,jpeg,svg,woff2}'],
          maximumFileSizeToCacheInBytes: 5000000,
          // 入口与页面导航一律先走网络，拿不到再退回缓存。
          navigationPreload: true,

          runtimeCaching: [
            // 页面导航（HTML 入口）先走网络：只要线上发了新版，
            // 访客下一次进入就拿到新的 hash JS，不会卡在旧缓存里。
            {
              urlPattern: ({ request }) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'page-cache',
                networkTimeoutSeconds: 5,
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24,
                },
              },
            },
            // 只缓存 homepage 自己的静态资源，排除 /mgmt/ /blog/ /api/ 等路径
            {
              urlPattern: /^(?!.*\/(mgmt|blog|api|music|static)\/).*(.*?)\.(js|css)$/,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'static-cache',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24, // 24小时
                },
              },
            },
            {
              urlPattern:
                /^(?!.*\/(mgmt|blog|api|music|static)\/).*(.*?)\.(png|jpe?g|svg|gif|ico|webp)$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'image-cache',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 30, // 30天
                },
              },
            },
            // 移除API缓存规则，让API请求完全绕过Service Worker
          ],
        },

        manifest: {
          name: loadEnv(mode, process.cwd()).VITE_SITE_NAME,
          short_name: loadEnv(mode, process.cwd()).VITE_SITE_NAME,
          description: loadEnv(mode, process.cwd()).VITE_SITE_DES,
          start_url: '/',
          display: 'standalone',
          background_color: '#424242',
          theme_color: '#424242',
          icons: [
            {
              src: '/images/icon/192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: '/images/icon/512.png',
              sizes: '512x512',
              type: 'image/png',
            },
          ],
        },
      }),
      viteCompression(),
    ],
    server: {
      port: process.env.PORT || 3015,
      open: true,
      host: true,
      proxy: {
        // 代理博客前台（本地测试时为 3008，开发环境为 3004）
        '/blog': {
          target: process.env.VITE_BLOG_FRONTEND_PORT
            ? `http://localhost:${process.env.VITE_BLOG_FRONTEND_PORT}`
            : 'http://localhost:3004',
          changeOrigin: true,
        },
        // 代理音乐 API 到 3005 端口
        '/music': {
          target: process.env.VITE_MUSIC_API_PORT
            ? `http://localhost:${process.env.VITE_MUSIC_API_PORT}`
            : 'http://localhost:3005',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/music/, ''),
        },
        // 代理博客 API；普通开发入口使用生产公开 API，本地入口使用 8086
        '/api': {
          target: blogApiTarget,
          changeOrigin: true,
        },
        // 配置接口返回的头像、二维码使用 /uploads 相对路径
        '/uploads': {
          target: blogApiTarget,
          changeOrigin: true,
        },
        // 代理博客管理后台到 8083 端口
        '/mgmt': {
          target: process.env.VITE_BLOG_ADMIN_PORT
            ? `http://localhost:${process.env.VITE_BLOG_ADMIN_PORT}`
            : 'http://localhost:8083',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/mgmt/, '/admin'),
        },
      },
      fs: {
        // 允许访问项目根目录之外的文件（解决路径中有空格的问题）
        strict: false,
        allow: ['..'],
      },
    },
    resolve: {
      alias: [
        {
          find: '@',
          replacement: resolve(__dirname, 'src'),
        },
      ],
    },
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern',
          additionalData: `@use "./src/style/global.scss" as *;`,
          silenceDeprecations: ['legacy-js-api'],
        },
      },
    },
    build: {
      minify: 'terser',
      terserOptions: {
        compress: {
          pure_funcs: ['console.log'],
        },
      },
    },
  });
};
