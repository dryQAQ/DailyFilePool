import { spawn } from 'node:child_process';
import { access, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';

const host = '127.0.0.1';
const port = 47380;
const url = `http://${host}:${port}/`;
const page = await readFile(new URL('./index.html', import.meta.url));
const browserPaths = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]
  .filter(Boolean)
  .map((directory) => join(directory, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));

async function openPage() {
  if (process.argv.includes('--no-open')) return;
  for (const path of browserPaths) {
    try {
      await access(path);
    } catch {
      continue;
    }

    const browser = spawn(path, [url], { detached: true, stdio: 'ignore' });
    browser.on('error', () => console.log(`Open ${url} in Edge or Chrome.`));
    browser.unref();
    return;
  }

  console.log(`Open ${url} in Edge or Chrome.`);
}

const server = createServer((request, response) => {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };

  if (request.method === 'GET' && request.url === '/health') {
    response.writeHead(200, { ...headers, 'Content-Type': 'text/plain' }).end('FileDDC');
  } else if (request.method === 'GET' && ['/', '/index.html'].includes(request.url)) {
    response.writeHead(200, { ...headers, 'Content-Type': 'text/html; charset=utf-8' }).end(page);
  } else {
    response.writeHead(404, headers).end();
  }
});

server.on('error', async (error) => {
  if (error.code === 'EADDRINUSE') {
    try {
      const response = await fetch(`${url}health`, { signal: AbortSignal.timeout(1500) });
      if (response.ok && await response.text() === 'FileDDC') {
        await openPage();
        return;
      }
    } catch {
      // Report the port conflict below.
    }
  }

  console.error(`Could not start FileDDC at ${url} (${error.code ?? error.message}).`);
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log(`FileDDC is running at ${url} (Ctrl+C to stop).`);
  void openPage();
});
