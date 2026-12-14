import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages 部署在子路径时用 BASE=/xuanxue/ npm run build
const base = process.env.BASE ?? '/'

// 版本号：构建日期 + 提交号（GitHub Actions 里有 GITHUB_SHA）
const now = new Date(Date.now() + 8 * 3600e3).toISOString()
const version = `${now.slice(0, 10).replaceAll('-', '.')} ${now.slice(11, 16)}${process.env.GITHUB_SHA ? ' · ' + process.env.GITHUB_SHA.slice(0, 7) : ''}`

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: '玄澈每日簿',
        short_name: '玄澈',
        description: '个人每日运势与自我监督',
        lang: 'zh-CN',
        theme_color: '#fbfaf7',
        background_color: '#fbfaf7',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // 宋体分片有两百个，不预先全下，用到哪个字再存哪个
        globIgnores: ['fonts/noto-serif/**'],
        runtimeCaching: [
          {
            urlPattern: /\/patterns\/p\d+\.jpg$/,
            handler: 'CacheFirst',
            options: { cacheName: 'patterns', expiration: { maxEntries: 40, maxAgeSeconds: 31536000 } },
          },
          {
            urlPattern: /\/ai\/news\.json$/,
            handler: 'NetworkFirst',
            options: { cacheName: 'ai-news', networkTimeoutSeconds: 6, expiration: { maxEntries: 2 } },
          },
          {
            urlPattern: /\/(ni\/[\w-]+\.json|(pi|learn)\/[\w-]+\.md)$/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'ni', expiration: { maxEntries: 10 } },
          },
          {
            urlPattern: /\/fonts\/noto-serif\//,
            handler: 'CacheFirst',
            options: { cacheName: 'noto-serif', expiration: { maxEntries: 240, maxAgeSeconds: 31536000 } },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 60, maxAgeSeconds: 31536000 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
})
