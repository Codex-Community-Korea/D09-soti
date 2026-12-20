import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createSandboxApi } from './server/sandboxApi.js';

const sandboxApi = createSandboxApi();

const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/game.js', ['game.js', 'text/javascript']],
  ['/legacy/', ['index.html', 'text/html']],
  ['/legacy/game.js', ['game.js', 'text/javascript']],
  ['/sandbox', ['sandbox/index.html', 'text/html']],
  ['/sandbox/', ['sandbox/index.html', 'text/html']],
  ['/sandbox/app.js', ['sandbox/app.js', 'text/javascript']],
]);

createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  if (path === '/api/sandbox') return sandboxApi(request, response);
  const file = files.get(path);
  if (!file) {
    response.writeHead(404).end();
    return;
  }

  try {
    const content = await readFile(new URL(file[0], import.meta.url));
    response.writeHead(200, { 'Content-Type': file[1] + '; charset=utf-8' }).end(content);
  } catch {
    response.writeHead(500).end();
  }
}).listen(5173, '127.0.0.1', () => {
  console.log('http://127.0.0.1:5173');
});
