import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { createTrack3Api } from './server/track3Api.js';

const path = name => fileURLToPath(new URL(name, import.meta.url));
const legacyFiles = {
  '/legacy/': ['index.html', 'text/html'],
  '/legacy/game.js': ['game.js', 'text/javascript'],
  '/sandbox': ['sandbox/index.html', 'text/html'],
  '/sandbox/': ['sandbox/index.html', 'text/html'],
  '/sandbox/app.js': ['sandbox/app.js', 'text/javascript'],
};

function mountGame(server) {
  let sandboxApi;
  server.middlewares.use(createTrack3Api());
  server.middlewares.use(async (request, response, next) => {
    const url = request.url.split('?')[0];
    if (url === '/api/sandbox') {
      sandboxApi ??= import('./server/sandboxApi.js').then(module => module.createSandboxApi()).catch(() => null);
      const handle = await sandboxApi;
      return handle ? handle(request, response) : response.writeHead(503, { 'Content-Type': 'application/json' })
        .end(JSON.stringify({ error: '샌드박스 대화 엔진을 불러올 수 없습니다.' }));
    }
    if (url === '/legacy') return response.writeHead(302, { Location: '/legacy/' }).end();
    const legacy = legacyFiles[url];
    if (!legacy) return next();
    try {
      const contents = await readFile(path(legacy[0]), 'utf8');
      response.writeHead(200, { 'Content-Type': `${legacy[1]}; charset=utf-8` })
        .end(url === '/legacy/' ? contents.replace(/(["'])\/?game\.js\1/, '"./game.js"') : contents);
    } catch {
      response.writeHead(404).end();
    }
  });
}

export default defineConfig({
  root: path('./track3/'),
  optimizeDeps: { include: ['three', 'three/addons/postprocessing/EffectComposer.js', 'three/addons/postprocessing/RenderPass.js', 'three/addons/postprocessing/ShaderPass.js'] },
  esbuild: { jsx: 'automatic' },
  publicDir: path('./public/'),
  build: { outDir: path('./dist/'), emptyOutDir: true },
  server: {
    fs: {
      allow: [path('./')],
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/server/**', '**/scripts/**', '**/src/data/episodes/**',
        '**/src/data/casePuzzles.json', '**/src/data/reactions.json', '**/src/data/locks.json', '**/src/data/residents.json', '**/src/data/traces.json',
        '**/src/data/npcs.json', '**/src/data/scenario.json', '**/src/data/puzzles.json'],
    },
  },
  plugins: [{
    name: 'track3-local-game',
    configureServer(server) {
      mountGame(server);
    },
    configurePreviewServer: mountGame,
  }],
});
