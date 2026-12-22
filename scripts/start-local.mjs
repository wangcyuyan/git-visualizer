import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB_URL = 'http://127.0.0.1:5173/';
const API_URL = 'http://127.0.0.1:8787/api/health';

function check(url, validate) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 1500 }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          resolve(res.statusCode === 200 && (!validate || validate(body)));
        } catch {
          resolve(false);
        }
      });
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

function openBrowser(url) {
  if (process.platform === 'win32') {
    spawn('cmd', ['/d', '/s', '/c', `start "" "${url}"`], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    }).unref();
  } else if (process.platform === 'darwin') {
    spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
  } else {
    spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
  }
}

const [webUp, apiUp] = await Promise.all([
  check(WEB_URL),
  check(API_URL, (body) => JSON.parse(body).ok === true),
]);

if (webUp && apiUp) {
  console.log(`Git Visualizer is already running: ${WEB_URL}`);
  openBrowser(WEB_URL);
  process.exit(0);
}

// 页面已经在运行但 API 没起来：只补启动 API，复用现有 5173，避免浏览器打开旧页面后无法读取真实仓库
if (webUp && !apiUp) {
  console.log('Web page is running, starting local API server...');
  const api = spawn(process.execPath, [path.join(root, 'server', 'server.mjs')], {
    cwd: root,
    stdio: 'inherit',
  });
  const deadline = Date.now() + 8000;
  let ready = false;
  while (Date.now() < deadline) {
    if (await check(API_URL, (body) => JSON.parse(body).ok === true)) {
      ready = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  if (ready) {
    console.log(`Git Visualizer is ready: ${WEB_URL}`);
    openBrowser(WEB_URL);
  } else {
    console.log('API server did not become ready in time.');
  }
  api.on('exit', (code) => process.exit(code ?? 0));
} else {
  const child = spawn(process.execPath, [path.join(root, 'scripts', 'dev.mjs'), '--open'], {
    cwd: root,
    stdio: 'inherit',
  });
  child.on('exit', (code) => process.exit(code ?? 0));
}
