import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidenceDir = path.join(root, 'evidence');
fs.mkdirSync(evidenceDir, { recursive: true });

const logFile = path.join(evidenceDir, 'dev-server.log');
const out = fs.openSync(logFile, 'a');

const server = spawn(process.execPath, [path.join(root, 'server', 'server.mjs')], {
  cwd: root,
  detached: true,
  stdio: ['ignore', out, out],
  windowsHide: true,
});
server.unref();

const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const vite = spawn(process.execPath, [viteBin, '--host', '127.0.0.1'], {
  cwd: root,
  detached: true,
  stdio: ['ignore', out, out],
  windowsHide: true,
});
vite.unref();

const info = {
  serverPid: server.pid,
  vitePid: vite.pid,
  startedAt: new Date().toISOString(),
  url: 'http://127.0.0.1:5173',
};
fs.writeFileSync(path.join(evidenceDir, 'dev-server.pids.json'), JSON.stringify(info, null, 2));
console.log(JSON.stringify(info));
