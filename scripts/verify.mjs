import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectRepo } from '../server/gitOps.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidenceDir = path.join(root, 'evidence');
fs.mkdirSync(evidenceDir, { recursive: true });

const logLines = [];
const results = [];

function log(line) {
  console.log(line);
  logLines.push(line);
}

function check(name, cond, detail = '') {
  const ok = Boolean(cond);
  results.push({ name, ok });
  log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ` | ${detail}` : ''}`);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'git-visualizer-verify-'));
const repo = path.join(tmp, 'sample-repo');
fs.mkdirSync(repo, { recursive: true });

const gitIn = (cwd, ...args) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const git = (...args) => gitIn(repo, ...args);

try {
  log(`# 真实仓库适配器验证（${new Date().toISOString()}）`);
  log(`node=${process.version} git=${execFileSync('git', ['--version'], { encoding: 'utf8' }).trim()}`);
  log(`临时仓库=${repo}`);

  // 1. 初始化与线性提交
  git('init', '-b', 'main');
  git('config', 'user.name', 'verify-bot');
  git('config', 'user.email', 'verify@example.com');

  fs.writeFileSync(path.join(repo, 'index.html'), '<button id="start">开始游戏</button>\n');
  fs.writeFileSync(path.join(repo, 'style.css'), 'body { color: #111; }\n');
  fs.writeFileSync(path.join(repo, 'game.js'), 'let gold = 0;\n');
  git('add', '.');
  git('commit', '-m', 'feat: 初始版本');

  fs.writeFileSync(path.join(repo, 'style.css'), 'body { color: #fff; background: #000; }\n');
  git('add', '.');
  git('commit', '-m', 'style: 暗色主题');
  const darkCommit = git('rev-parse', '--short', 'HEAD');

  // 2. 分支 ui
  git('checkout', '-b', 'ui');
  fs.writeFileSync(path.join(repo, 'index.html'), '<button id="start">立即游玩</button>\n');
  fs.writeFileSync(path.join(repo, 'ui.css'), '.pixar { perspective: 800px; }\n');
  git('add', '.');
  git('commit', '-m', 'style: 新 UI');

  // 3. main 上改同一行，制造冲突
  git('checkout', 'main');
  fs.writeFileSync(path.join(repo, 'index.html'), '<button id="start">开始淘金</button>\n');
  fs.writeFileSync(path.join(repo, 'game.js'), 'let gold = 0;\nfunction addGold(n) { gold += n; }\n');
  git('add', '.');
  git('commit', '-m', 'fix: 金币计数');

  let conflictDetected = false;
  try {
    git('merge', 'ui');
  } catch {
    conflictDetected = true;
  }
  const conflictStatus = git('status', '--porcelain');
  check(
    'merge 冲突：index.html 标记为 UU',
    conflictDetected && conflictStatus.includes('UU index.html'),
    `status=${conflictStatus.replace(/\n/g, ' ; ')}`,
  );

  // 解决冲突并生成合并提交
  fs.writeFileSync(path.join(repo, 'index.html'), '<button id="start">立即游玩</button>\n');
  git('add', 'index.html');
  git('commit', '-m', "Merge branch 'ui'");
  const mergeCommit = git('rev-parse', '--short', 'HEAD');

  // 4. revert
  git('revert', '--no-edit', darkCommit);
  const revertCommit = git('rev-parse', '--short', 'HEAD');

  // 5. worktree + 分支提交
  const wtPath = path.join(tmp, 'wt-verify');
  git('worktree', 'add', '-b', 'feature/wt', wtPath);
  fs.writeFileSync(path.join(wtPath, 'share.js'), 'export const share = true;\n');
  gitIn(wtPath, 'add', '.');
  gitIn(wtPath, 'commit', '-m', 'feat: 分享');
  const wtHead = gitIn(wtPath, 'rev-parse', '--short', 'HEAD');

  // 6. 未跟踪 + 被忽略文件
  fs.writeFileSync(path.join(repo, '.gitignore'), 'node_modules/\n.env\n');
  fs.writeFileSync(path.join(repo, 'draft.js'), '// 未跟踪草稿\n');
  fs.mkdirSync(path.join(repo, 'node_modules', 'x'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'node_modules', 'x', 'a.js'), 'ignored\n');

  // 7. 调用适配器并比对真实 git 输出
  const beforeStatus = git('status', '--porcelain');
  const beforeHead = git('rev-parse', 'HEAD');
  const data = await inspectRepo(repo);
  const afterStatus = git('status', '--porcelain');
  const afterHead = git('rev-parse', 'HEAD');

  check('读取前后仓库状态未被修改（只读）', beforeStatus === afterStatus && beforeHead === afterHead);

  const expectedHead = git('branch', '--show-current');
  check('当前分支与 git branch --show-current 一致', data.head === expectedHead, `git=${expectedHead} page=${data.head}`);

  const branchLines = git('for-each-ref', '--format=%(refname:short)|%(objectname:short)', 'refs/heads')
    .split('\n')
    .filter(Boolean);
  const expectedBranches = Object.fromEntries(branchLines.map((l) => l.split('|')));
  check(
    '本地分支映射与 git for-each-ref 一致',
    JSON.stringify(Object.entries(data.branches).sort()) === JSON.stringify(Object.entries(expectedBranches).sort()),
    `git=${JSON.stringify(expectedBranches)} page=${JSON.stringify(data.branches)}`,
  );

  const expectedIds = git('log', '--all', '--pretty=format:%h').split('\n').filter(Boolean).sort();
  const gotIds = data.commits.map((c) => c.id).sort();
  check(
    '提交集合与 git log --all 一致',
    JSON.stringify(expectedIds) === JSON.stringify(gotIds),
    `git=${expectedIds.length} page=${gotIds.length}`,
  );

  const mergeNode = data.commits.find((c) => c.id === mergeCommit);
  check(
    '合并提交识别为 merge 且有两个父提交',
    Boolean(mergeNode && mergeNode.kind === 'merge' && mergeNode.parents.length === 2),
    mergeNode ? `parents=${mergeNode.parents.join(',')}` : '未找到',
  );

  const revertNode = data.commits.find((c) => c.id === revertCommit);
  check('回滚提交识别为 revert', Boolean(revertNode && revertNode.kind === 'revert'), revertNode?.message ?? '');

  check(
    '未跟踪文件 draft.js 出现在工作区（untracked）',
    data.workspace.some((f) => f.path === 'draft.js' && f.status === 'untracked'),
  );
  check(
    '被忽略的 node_modules/ 被识别为 ignored',
    data.workspace.some((f) => f.status === 'ignored' && f.path.startsWith('node_modules')),
    `ignored=${JSON.stringify(data.ignored)}`,
  );

  const wtExpected = git('worktree', 'list', '--porcelain').split('\n').filter((l) => l.startsWith('worktree ')).length;
  check(
    'worktree 数量与 git worktree list 一致',
    data.worktrees.length === wtExpected && data.worktrees.some((w) => w.branch === 'feature/wt'),
    `git=${wtExpected} page=${data.worktrees.length} branches=${data.worktrees.map((w) => w.branch).join(',')}`,
  );

  const featureTip = data.commits.find((c) => c.id === wtHead);
  check(
    'worktree 分支 feature/wt 指向的提交进入分支图',
    Boolean(featureTip && featureTip.refs.includes('feature/wt')),
    `wtHead=${wtHead}`,
  );

  // 8. 暂存区识别
  fs.writeFileSync(path.join(repo, 'staged.txt'), 'staged content\n');
  git('add', 'staged.txt');
  const stagedData = await inspectRepo(repo);
  check(
    '暂存文件 staged.txt 出现在 staging 与 workspace(staged)',
    stagedData.staging.some((f) => f.path === 'staged.txt') &&
      stagedData.workspace.some((f) => f.path === 'staged.txt' && f.status === 'staged'),
  );

  // 9. 错误路径提示
  const notRepo = path.join(tmp, 'not-a-repo');
  fs.mkdirSync(notRepo);
  let nonRepoError = '';
  try {
    await inspectRepo(notRepo);
  } catch (e) {
    nonRepoError = e instanceof Error ? e.message : String(e);
  }
  check(
    '非 Git 目录返回明确错误与路径指引',
    nonRepoError.includes('不是一个 Git 仓库') && nonRepoError.includes('项目根目录'),
    nonRepoError,
  );

  let missingError = '';
  try {
    await inspectRepo(path.join(tmp, 'does-not-exist'));
  } catch (e) {
    missingError = e instanceof Error ? e.message : String(e);
  }
  check('不存在路径返回明确错误', missingError.includes('路径不存在'), missingError);

  const failed = results.filter((r) => !r.ok);
  log('');
  log(`SUMMARY | total=${results.length} passed=${results.length - failed.length} failed=${failed.length}`);
  if (failed.length) log(`FAILED | ${failed.map((f) => f.name).join(' ; ')}`);
  process.exitCode = failed.length ? 1 : 0;
} catch (e) {
  log(`ERROR | ${e instanceof Error ? e.stack || e.message : String(e)}`);
  process.exitCode = 1;
} finally {
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
    log(`清理临时仓库：${tmp}`);
  } catch {
    /* ignore */
  }
  fs.writeFileSync(path.join(evidenceDir, 'verify-real-repo.log'), `${logLines.join('\n')}\n`, 'utf8');
}
