import fs from 'node:fs';
import path from 'node:path';
import { simpleGit } from 'simple-git';

const CONFLICT_CODES = new Set(['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU']);

function parsePorcelain(raw) {
  const changed = new Map();
  const staging = [];
  const ignoredLines = [];
  for (const line of raw.split('\n')) {
    if (!line || line.length < 3) continue;
    const x = line[0];
    const y = line[1];
    let p = line.slice(3).trim();
    if (!p) continue;
    if (p.includes(' -> ')) p = p.split(' -> ').pop();
    if (p.startsWith('"') && p.endsWith('"')) p = p.slice(1, -1);
    if (x === '?' && y === '?') {
      changed.set(p, { status: 'untracked', note: '未跟踪' });
      continue;
    }
    if (x === '!' && y === '!') {
      ignoredLines.push(p);
      continue;
    }
    if (CONFLICT_CODES.has(x + y)) {
      changed.set(p, { status: 'conflict', note: '冲突' });
      staging.push({ path: p, status: 'staged', note: '冲突' });
      continue;
    }
    if (x !== ' ' && x !== '?') {
      const label = x === 'A' ? '新文件' : x === 'D' ? '已删除' : x === 'R' ? '重命名' : '已修改';
      staging.push({ path: p, status: 'staged', note: label });
    }
    if (y !== ' ' && y !== '?') {
      changed.set(p, {
        status: y === 'D' ? 'deleted' : 'modified',
        note: y === 'D' ? '已删除' : '已修改',
      });
    } else if (x !== ' ' && x !== '?' && !changed.has(p)) {
      changed.set(p, { status: 'staged', note: '已暂存' });
    }
  }
  return { changed, staging, ignoredLines };
}

export async function inspectRepo(repoPath) {
  if (!repoPath || typeof repoPath !== 'string') {
    throw new Error('请提供仓库路径');
  }
  const abs = path.resolve(repoPath);
  if (!fs.existsSync(abs)) throw new Error(`路径不存在：${abs}`);
  if (!fs.statSync(abs).isDirectory()) throw new Error(`不是文件夹：${abs}`);

  const git = simpleGit({ baseDir: abs });
  let inside = '';
  try {
    inside = (await git.raw(['rev-parse', '--is-inside-work-tree'])).trim();
  } catch {
    throw new Error(
      '这不是一个 Git 仓库（没有找到 .git）。请填写包含 .git 的项目根目录，例如 D:\\my-project；不要填写 Git 安装目录（如 D:\\Git）。',
    );
  }
  if (inside !== 'true') throw new Error('这不是一个 Git 工作区');

  const safe = (args, fallback = '') =>
    git.raw(args).catch(() => fallback);

  const [
    headRaw,
    statusRaw,
    ignoredRaw,
    branchRaw,
    logRaw,
    remoteBranchesRaw,
    remoteLogRaw,
    worktreeRaw,
    lsFilesRaw,
  ] = await Promise.all([
    safe(['branch', '--show-current']),
    safe(['status', '--porcelain']),
    safe(['status', '--ignored', '--porcelain']),
    safe(['for-each-ref', '--format=%(refname:short)|%(objectname:short)', 'refs/heads']),
    safe(['log', '--all', '--topo-order', '-n', '150', '--date=format:%m-%d %H:%M', '--pretty=format:%h%x1f%p%x1f%an%x1f%ad%x1f%s%x1e']),
    safe(['for-each-ref', '--format=%(refname:short)|%(objectname:short)', 'refs/remotes']),
    safe(['log', '--remotes', '-n', '200', '--pretty=format:%h']),
    safe(['worktree', 'list', '--porcelain']),
    safe(['ls-files']),
  ]);

  const branches = {};
  for (const line of branchRaw.split('\n')) {
    if (!line.trim()) continue;
    const [name, id] = line.split('|');
    if (name && id) branches[name.trim()] = id.trim();
  }

  const remoteBranches = {};
  for (const line of remoteBranchesRaw.split('\n')) {
    if (!line.trim()) continue;
    const [name, id] = line.split('|');
    if (name && id && !name.endsWith('/HEAD')) remoteBranches[name.trim()] = id.trim();
  }

  const commits = [];
  const commitMap = new Map();
  for (const rec of logRaw.split('\x1e')) {
    const line = rec.trim();
    if (!line) continue;
    const [h, p, an, ad, s] = line.split('\x1f');
    if (!h) continue;
    const parents = p ? p.split(' ').filter(Boolean) : [];
    const message = s || '(无提交信息)';
    const c = {
      id: h,
      parents,
      message,
      author: an || '',
      time: ad || '',
      kind: parents.length > 1 ? 'merge' : /^(Revert|revert)\b/.test(message) ? 'revert' : 'normal',
      branch: undefined,
      refs: [],
      files: [],
    };
    commits.push(c);
    commitMap.set(h, c);
  }

  for (const [name, id] of Object.entries(branches)) {
    const c = commitMap.get(id);
    if (c) c.refs.push(name);
  }

  // 为每个提交推断所属分支，用于着色（本地分支优先）
  const branchOf = new Map();
  const colorSources = [
    ...Object.entries(branches),
    ...Object.entries(remoteBranches),
  ];
  for (const [name, start] of colorSources) {
    const stack = [start];
    while (stack.length) {
      const id = stack.pop();
      if (!id || branchOf.has(id)) continue;
      branchOf.set(id, name);
      const c = commitMap.get(id);
      if (c) for (const p of c.parents) stack.push(p);
    }
  }
  for (const c of commits) {
    const b = branchOf.get(c.id);
    if (b) c.branch = b;
  }

  const { changed, staging, ignoredLines } = parsePorcelain(statusRaw);
  // 用 --ignored 的输出补充被忽略条目
  const ignoredSet = new Set();
  for (const line of ignoredRaw.split('\n')) {
    if (!line.startsWith('!! ')) continue;
    let p = line.slice(3).trim();
    if (p.startsWith('"') && p.endsWith('"')) p = p.slice(1, -1);
    ignoredSet.add(p);
  }
  for (const p of ignoredLines) ignoredSet.add(p);

  const workspace = [...changed.entries()].map(([p, info]) => ({ path: p, ...info }));
  const tracked = lsFilesRaw.split('\n').filter(Boolean);
  const cleanList = [];
  let cleanCount = 0;
  for (const p of tracked) {
    if (changed.has(p)) continue;
    cleanCount += 1;
    if (cleanList.length < 60) cleanList.push({ path: p, status: 'clean' });
  }
  workspace.push(...cleanList);
  if (cleanCount > 60) {
    workspace.push({ path: `… 另有 ${cleanCount - 60} 个未改动文件`, status: 'clean' });
  }
  const ignoredArr = [...ignoredSet];
  for (const p of ignoredArr.slice(0, 12)) {
    workspace.push({ path: p, status: 'ignored', note: '忽略 · 不存档' });
  }
  if (ignoredArr.length > 12) {
    workspace.push({ path: `… 另有 ${ignoredArr.length - 12} 个被忽略项`, status: 'ignored' });
  }

  const worktrees = [];
  let cur = null;
  for (const line of worktreeRaw.split('\n')) {
    if (line.startsWith('worktree ')) {
      if (cur) worktrees.push(cur);
      cur = { path: line.slice('worktree '.length).trim(), branch: 'detached', bare: false };
    } else if (cur && line.startsWith('branch ')) {
      cur.branch = line.slice('branch '.length).trim().replace(/^refs\/heads\//, '');
    } else if (cur && line.startsWith('bare')) {
      cur.bare = true;
      cur.branch = '(bare)';
    }
  }
  if (cur) worktrees.push(cur);

  const headName = headRaw.trim();
  const head = headName || 'HEAD';

  return {
    real: true,
    repoPath: abs,
    repoName: path.basename(abs),
    workspace,
    staging,
    commits,
    branches,
    head,
    remote: {
      branches: remoteBranches,
      commits: remoteLogRaw.split('\n').map((s) => s.trim()).filter(Boolean),
    },
    ignored: ignoredArr.slice(0, 40),
    worktrees: worktrees.map((w, i) => ({
      name: `${path.basename(w.path)}/`,
      path: w.path,
      branch: w.branch,
      ai: i === 0 ? '主工作区' : '附加 worktree',
      status: 'idle',
      files: [],
    })),
    issues: [],
    prs: [],
    conflicts: [],
  };
}
