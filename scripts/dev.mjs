import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');

const server = spawn(process.execPath, [path.join(root, 'server', 'server.mjs')], {
  cwd: root,
  stdio: 'inherit',
});

const viteArgs = [viteBin, '--host', '127.0.0.1'];
if (process.argv.includes('--open')) viteArgs.push('--open');

const vite = spawn(process.execPath, viteArgs, {
  cwd: root,
  stdio: 'inherit',
});

let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  try {
    server.kill();
  } catch {
    /* ignore */
  }
  try {
    vite.kill();
  } catch {
    /* ignore */
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
server.on('exit', (code) => {
  if (!closing && code !== 0) shutdown();
});
vite.on('exit', (code) => {
  if (!closing && code !== 0) shutdown();
});
