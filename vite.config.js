import { defineConfig, loadEnv } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import htmlInclude from './build/vite-plugin-html-include.js';
import spaFallback from './build/vite-plugin-spa-fallback.js';
import pages404 from './build/vite-plugin-pages-404.js';
import { resolve } from 'node:path';
import { MY_WORK_KEY } from './src/scripts/core/shared-keys.js';

function localSqlite(fullSharing) {
  return {
    name:'lingee-local-sqlite',
    apply:'serve',
    async configureServer(server) {
      const { createSharedStorage } = await import('./server/shared-storage.mjs');
      // .nosync 后缀让 iCloud Drive 跳过该目录，避免同步干扰 SQLite 的 WAL 写入
      const storage = fullSharing
        ? createSharedStorage(resolve(process.env.LINGEE_SQLITE_PATH || 'data.nosync/lingee.sqlite'))
        : createSharedStorage(resolve(process.env.LINGEE_MY_WORK_SQLITE_PATH || 'data.nosync/my-work.sqlite'), {
            keys: [MY_WORK_KEY],
            loopbackOnly: true,
          });
      server.middlewares.use(storage.middleware);
      server.httpServer?.on('close',storage.close);
    },
  };
}

// 演示原型：构建产出单个可双击打开的 index.html
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const livePreview = mode === 'preview-live';
  const sharedStorageEnabled = env.VITE_SHARED_STORAGE === '1';
  return {
    base: livePreview ? '/' : '/lingee/',
    plugins: [
      ...(!livePreview || sharedStorageEnabled ? [localSqlite(sharedStorageEnabled)] : []),
      spaFallback(),
      htmlInclude(),
      viteSingleFile(),
      {
        // viteSingleFile 的 config 钩子(enforce:post)会把 base 覆盖为 './'，
        // 导致 dev 模式下 base 被解析为 '/'，baseMiddleware 不注册，
        // /lingee/ 前缀的 CSS/JS 请求全部 fallback 到 index.html。
        // 这里在它之后恢复 dev 模式的 base；build 模式保持 './'。
        name: 'restore-dev-base',
        enforce: 'post',
        config(_, { command }) {
          if (command === 'serve') return { base: livePreview ? '/' : '/lingee/' };
        },
      },
      pages404(),
    ],
    // dev 用 '::' 双栈监听（IPv4+IPv6 一起占住）并 strictPort：
    // 之前 host 0.0.0.0 只占 IPv4，若别的进程（如旧目录遗留的 dev server）占了 [::1]:5199，
    // 浏览器按 localhost→::1 优先会连到旧服务，页面 HTML 与 JS 资源 404，登录表单退化成原生提交。
    // 现在任一地址族占用端口都会启动报错，不再静默连到错误服务。
    server: { host: livePreview ? '127.0.0.1' : '::', port: Number(env.PORT) || (livePreview ? 4173 : 5199), strictPort: true, open: !livePreview },
    build: {
      outDir: 'dist',
      assetsInlineLimit: 100000000,
      cssCodeSplit: false,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  };
});
