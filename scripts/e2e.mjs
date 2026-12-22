import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidenceDir = path.join(root, 'evidence');
fs.mkdirSync(evidenceDir, { recursive: true });

const logLines = [];
const results = [];
const consoleErrors = [];
const pageErrors = [];

function log(line) {
  console.log(line);
  logLines.push(line);
}
function check(name, cond, detail = '') {
  const ok = Boolean(cond);
  results.push({ name, ok });
  log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ` | ${detail}` : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const executablePath = chromeCandidates.find((p) => fs.existsSync(p));
if (!executablePath) {
  console.error('找不到 Chrome/Edge 浏览器，无法运行浏览器实测');
  process.exit(1);
}

const port = 8790;
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [path.join(root, 'server', 'server.mjs')], {
  cwd: root,
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'pipe'],
});
server.stdout.on('data', (d) => process.stdout.write(`[server] ${d}`));
server.stderr.on('data', (d) => process.stderr.write(`[server:err] ${d}`));

let browser;
const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'gitviz-e2e-repo-'));
const repoPath = path.join(tmpRepo, 'demo-real-repo');
let repoStatusBefore = '';

async function waitHealth() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await sleep(250);
  }
  throw new Error('服务启动超时');
}

function shot(page, name) {
  return page.screenshot({ path: path.join(evidenceDir, name), type: 'png' });
}

async function openPage(url, viewport = { width: 1600, height: 1000 }) {
  const page = await browser.newPage();
  await page.setViewport({ ...viewport, deviceScaleFactor: 1 });
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });
  await sleep(900);
  return page;
}

async function nodeCount(page, selector = '.react-flow__node') {
  return page.$$eval(selector, (els) => els.length).catch(() => 0);
}

async function clickLabOption(page, label) {
  await page.evaluate((text) => {
    const btn = [...document.querySelectorAll('.lab-option')].find((b) => b.textContent?.includes(text));
    if (btn) btn.click();
  }, label);
  await sleep(650);
}

function createTempRepo() {
  fs.mkdirSync(repoPath, { recursive: true });
  const git = (...args) =>
    execFileSync('git', args, { cwd: repoPath, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-b', 'main');
  git('config', 'user.name', 'e2e-bot');
  git('config', 'user.email', 'e2e@example.com');
  fs.writeFileSync(path.join(repoPath, 'index.html'), '<h1>Demo</h1>\n');
  fs.writeFileSync(path.join(repoPath, 'app.js'), 'console.log("v1");\n');
  git('add', '.');
  git('commit', '-m', 'feat: 初始版本');
  fs.writeFileSync(path.join(repoPath, 'app.js'), 'console.log("v2");\n');
  git('add', '.');
  git('commit', '-m', 'feat: 第二版');
  git('checkout', '-b', 'feature/demo');
  fs.writeFileSync(path.join(repoPath, 'feature.js'), 'export const demo = 1;\n');
  git('add', '.');
  git('commit', '-m', 'feat: 分支功能');
  git('checkout', 'main');
  fs.writeFileSync(path.join(repoPath, 'draft.txt'), '未跟踪草稿\n');
}

try {
  log(`# 浏览器实测（${new Date().toISOString()}）`);
  log(`chrome=${executablePath}`);
  await waitHealth();

  browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-first-run', '--disable-gpu', '--hide-scrollbars', '--window-size=1600,1000'],
    defaultViewport: { width: 1600, height: 1000 },
  });

  // ── 1. 初始页与播放控制 ──
  const page = await openPage(`${base}/?step=1`);
  const title = await page.title();
  check('页面标题正确', title.includes('Git 可视化'), title);
  await page.waitForSelector('.step-title', { timeout: 8000 });
  const firstTitle = await page.$eval('.step-title', (el) => el.textContent || '');
  check('默认进入第 1 步：初始化仓库', firstTitle.includes('让 Git 接管项目'), firstTitle);
  const taskCount = await page.$$eval('.task-step', (els) => els.length);
  const dotCount = await page.$$eval('.timeline-dot', (els) => els.length);
  check('任务流共 37 步', taskCount === 37, `taskCount=${taskCount}`);
  check('时间线共 37 个节点', dotCount === 37, `dotCount=${dotCount}`);
  await shot(page, '01-demo-step1.png');

  await page.click('button[title^="下一步"]');
  await sleep(350);
  const counter2 = (await page.$eval('.step-counter', (el) => el.textContent || '')).replace(/\s+/g, ' ');
  check('点击「下一步」进入第 2 步', counter2.includes('2 / 37'), counter2);
  await page.click('button[title^="上一步"]');
  await sleep(350);
  const counter1 = (await page.$eval('.step-counter', (el) => el.textContent || '')).replace(/\s+/g, ' ');
  check('点击「上一步」回到第 1 步', counter1.includes('1 / 37'), counter1);

  await page.click('.play-btn');
  await sleep(2800);
  const counterPlay = (await page.$eval('.step-counter', (el) => el.textContent || '')).replace(/\s+/g, ' ');
  check('自动播放会推进步骤', /[2-9] \/ 37/.test(counterPlay), counterPlay);
  await page.click('.play-btn');
  await page.close();

  // ── 2. 分支提交图 ──
  const pageGraph = await openPage(`${base}/?step=12`);
  const graphTitle = await pageGraph.$eval('.step-title', (el) => el.textContent || '');
  check('第 12 步进入分支提交', graphTitle.includes('c4'), graphTitle);
  const graphNodes = await nodeCount(pageGraph);
  check('分支图渲染出提交节点', graphNodes >= 4, `nodes=${graphNodes}`);
  const graphText = await pageGraph.evaluate(() => document.body.innerText);
  check('分支图页面包含 ui 分支与 c4', graphText.includes('ui') && graphText.includes('c4'));
  await shot(pageGraph, '02-demo-step12-branch.png');
  await pageGraph.close();

  // ── 3. 冲突展示 ──
  const pageConflict = await openPage(`${base}/?step=17`);
  const conflictTitle = await pageConflict.$eval('.step-title', (el) => el.textContent || '');
  check('第 17 步是冲突步骤', conflictTitle.includes('冲突'), conflictTitle);
  const conflictBanner = await pageConflict.$('.conflict-banner');
  const conflictChips = await pageConflict.$$eval('.file-chip.st-conflict', (els) => els.length);
  check('工作区展示冲突文件与冲突标记', Boolean(conflictBanner) && conflictChips >= 1, `chips=${conflictChips}`);
  const conflictText = await pageConflict.evaluate(() => document.body.innerText);
  check('冲突内容展示两边按钮文字', conflictText.includes('开始淘金') && conflictText.includes('立即游玩'));
  await shot(pageConflict, '03-demo-step17-conflict.png');
  await pageConflict.close();

  // ── 4. Worktree 面板 ──
  const pageWt = await openPage(`${base}/?step=27&tab=worktree`);
  const wtCount = await pageWt.$$eval('.wt-card', (els) => els.length);
  const wtText = await pageWt.evaluate(() => document.body.innerText);
  check('Worktree 面板展示 3 个文件夹', wtCount === 3, `cards=${wtCount}`);
  check(
    'Worktree 面板包含宝藏图鉴 / 个人主页与预览状态',
    wtText.includes('goldminer-treasure/') && wtText.includes('goldminer-profile/') && wtText.includes('预览就绪'),
  );
  await shot(pageWt, '04-demo-step27-worktree.png');
  await pageWt.close();

  // ── 5. Issue / PR 看板 ──
  const pagePr = await openPage(`${base}/?step=35&tab=issuepr`);
  const issueCount = await pagePr.$$eval('.issue-card', (els) => els.length);
  const prCount = await pagePr.$$eval('.pr-card', (els) => els.length);
  const prText = await pagePr.evaluate(() => document.body.innerText);
  check('Issue / PR 看板各渲染 1 张卡片', issueCount === 1 && prCount === 1, `issues=${issueCount} prs=${prCount}`);
  check(
    'PR 已合并、Issue 已关闭且有关联 close #11',
    prText.includes('merged · 已合并') && prText.includes('closed · 已完成') && prText.includes('close #11'),
  );
  const diffCount = await pagePr.$$eval('.diff-box', (els) => els.length);
  check('PR 展示红绿 diff', diffCount >= 2, `diffBoxes=${diffCount}`);
  await shot(pagePr, '05-demo-step35-issuepr.png');
  await pagePr.close();

  // ── 6. 回滚实验室与同步对比 ──
  const pageLab = await openPage(`${base}/?step=9&tab=lab`);
  const labOptions = await pageLab.$$eval('.lab-option', (els) => els.length);
  check('实验室共有 3 个回滚选项 + 2 个同步选项', labOptions === 5, `options=${labOptions}`);

  const rollbackSel = '.lab-section:nth-of-type(1) .react-flow__node';
  const syncSel = '.lab-section:nth-of-type(2) .react-flow__node';
  const rollbackDefault = await nodeCount(pageLab, rollbackSel);
  const syncDefault = await nodeCount(pageLab, syncSel);
  check('回滚实验室默认展示 revert 结果（4 个提交）', rollbackDefault === 4, `nodes=${rollbackDefault}`);
  check('同步对比默认展示 merge 结果（7 个提交）', syncDefault === 7, `nodes=${syncDefault}`);

  await clickLabOption(pageLab, 'reset --hard 回到 c1');
  const resetNodes = await nodeCount(pageLab, rollbackSel);
  check('reset --hard 后主线只剩 1 个提交', resetNodes === 1, `nodes=${resetNodes}`);

  await clickLabOption(pageLab, '未提交就回滚');
  const discardNodes = await nodeCount(pageLab, rollbackSel);
  check('丢弃未提交改动后历史保持 3 个提交', discardNodes === 3, `nodes=${discardNodes}`);

  await clickLabOption(pageLab, 'revert 回到亮色');
  const revertNodes = await nodeCount(pageLab, rollbackSel);
  check('revert 后新增回滚提交（4 个提交）', revertNodes === 4, `nodes=${revertNodes}`);

  await clickLabOption(pageLab, 'rebase 变基');
  const rebaseNodes = await nodeCount(pageLab, syncSel);
  check('rebase 后重写为 6 个提交的直线历史（原 c4/c5 被改写）', rebaseNodes === 6, `nodes=${rebaseNodes}`);

  await clickLabOption(pageLab, 'merge 合并同步');
  const mergeNodes = await nodeCount(pageLab, syncSel);
  check('切回 merge 同步恢复 7 个提交', mergeNodes === 7, `nodes=${mergeNodes}`);
  await shot(pageLab, '06-demo-lab.png');

  // 从「回滚实验室」切到真实仓库时，右侧页签应自动回到可用的提交分支图
  await pageLab.evaluate(() => {
    const btn = [...document.querySelectorAll('.mode-switch button')].find((b) => b.textContent?.includes('真实仓库'));
    if (btn) btn.click();
  });
  await sleep(700);
  const activeTabText = await pageLab.$eval('.tabs button.is-active', (el) => el.textContent || '').catch(() => '');
  check('从回滚实验室切到真实仓库后自动回到提交分支图', activeTabText.includes('提交分支图'), activeTabText);
  await pageLab.close();

  // ── 6.5 最终复盘步骤与窄屏布局 ──
  const pageFinal = await openPage(`${base}/?step=37`);
  const finalTitle = await pageFinal.$eval('.step-title', (el) => el.textContent || '');
  const finalNodes = await nodeCount(pageFinal);
  check('第 37 步复盘展示完整 15 个提交', finalTitle.includes('复盘') && finalNodes === 15, `title=${finalTitle} nodes=${finalNodes}`);
  await shot(pageFinal, '08-demo-step37-final.png');
  await pageFinal.close();

  const pageNarrow = await openPage(`${base}/?step=12`, { width: 1366, height: 768 });
  const overflow = await pageNarrow.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));
  check(
    '1366×768 笔记本尺寸下无横向溢出',
    overflow.scrollWidth <= overflow.innerWidth + 1,
    JSON.stringify(overflow),
  );
  await shot(pageNarrow, '09-demo-1366x768.png');
  await pageNarrow.close();

  // ── 7. 真实仓库只读模式 ──
  createTempRepo();
  const gitStatus = () =>
    execFileSync('git', ['status', '--porcelain'], { cwd: repoPath, encoding: 'utf8' }).trim();
  repoStatusBefore = gitStatus();
  const realUrl = `${base}/?repo=${encodeURIComponent(repoPath)}`;
  const pageReal = await openPage(realUrl);
  await pageReal.waitForSelector('.real-info', { timeout: 10000 });
  await sleep(600);
  const realText = await pageReal.evaluate(() => document.body.innerText);
  check('真实仓库模式显示仓库名与当前分支 main', realText.includes('demo-real-repo') && realText.includes('main'));
  const realNodes = await nodeCount(pageReal);
  check('真实仓库提交图渲染 3 个提交', realNodes === 3, `nodes=${realNodes}`);
  check('真实仓库工作区包含未跟踪文件 draft.txt', realText.includes('draft.txt') && realText.includes('未跟踪'));
  const repoStatusAfter = gitStatus();
  check('读取真实仓库前后 git status 完全一致（只读未污染）', repoStatusBefore === repoStatusAfter, `before=${JSON.stringify(repoStatusBefore)} after=${JSON.stringify(repoStatusAfter)}`);
  await shot(pageReal, '07-real-repo.png');
  await pageReal.close();

  // ── 7.1 非 Git 路径（例如误填 Git 安装目录）给出明确中文提示 ──
  const nonRepoPath = path.join(tmpRepo, 'not-a-repo');
  fs.mkdirSync(nonRepoPath, { recursive: true });
  const pageNonRepo = await browser.newPage();
  await pageNonRepo.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1 });
  await pageNonRepo.goto(`${base}/?repo=${encodeURIComponent(nonRepoPath)}`, { waitUntil: 'networkidle0', timeout: 30000 });
  await pageNonRepo.waitForSelector('.real-error', { timeout: 10000 });
  const nonRepoText = await pageNonRepo.$eval('.real-error', (el) => el.textContent || '');
  check(
    '非 Git 路径提示包含 .git 项目根目录指引（不暴露原始网络错误）',
    nonRepoText.includes('不是一个 Git 仓库') && nonRepoText.includes('项目根目录') && !nonRepoText.includes('NetworkError'),
    nonRepoText,
  );
  await pageNonRepo.close();

  // ── 7.2 API 断开时给出可操作的中文提示，而不是 NetworkError ──
  const pageNet = await browser.newPage();
  await pageNet.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1 });
  await pageNet.setRequestInterception(true);
  pageNet.on('request', (req) => {
    if (req.url().includes('/api/health')) {
      req.respond({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    } else if (req.url().includes('/api/repo')) {
      req.abort('failed');
    } else {
      req.continue();
    }
  });
  await pageNet.goto(`${base}/?repo=${encodeURIComponent(repoPath)}`, { waitUntil: 'networkidle0', timeout: 30000 });
  await pageNet.waitForSelector('.real-error', { timeout: 10000 });
  const netErrText = await pageNet.$eval('.real-error', (el) => el.textContent || '');
  check(
    'API 断开时提示启动 start.bat / npm run dev（不暴露 NetworkError）',
    netErrText.includes('无法连接本地 API 服务') && netErrText.includes('start.bat') && !netErrText.includes('NetworkError'),
    netErrText,
  );
  await pageNet.close();

  // ── 7.5 模拟静态站点（无本地 API）时的友好提示 ──
  const pageStatic = await browser.newPage();
  await pageStatic.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1 });
  await pageStatic.setRequestInterception(true);
  pageStatic.on('request', (req) => {
    if (req.url().includes('/api/')) {
      req.respond({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: '<!doctype html><html><body>static fallback</body></html>',
      });
    } else {
      req.continue();
    }
  });
  await pageStatic.goto(`${base}/?repo=${encodeURIComponent('C:\\fake-repo')}`, { waitUntil: 'networkidle0', timeout: 30000 });
  await sleep(900);
  const staticText = await pageStatic.evaluate(() => document.body.innerText);
  check(
    '静态部署无 API 时展示在线演示提示（不暴露原始报错）',
    staticText.includes('在线静态演示') && staticText.includes('真实仓库只读模式请在本地运行'),
  );
  await pageStatic.screenshot({ path: path.join(evidenceDir, '10-demo-static-offline.png'), type: 'png' });
  await pageStatic.close();

  // ── 8. 控制台错误检查 ──
  check('浏览器控制台无 error', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' || '));
  check('页面无未捕获异常', pageErrors.length === 0, pageErrors.slice(0, 3).join(' || '));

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
    if (browser) await browser.close();
  } catch {
    /* ignore */
  }
  try {
    server.kill();
  } catch {
    /* ignore */
  }
  try {
    fs.rmSync(tmpRepo, { recursive: true, force: true });
    log(`清理临时仓库：${tmpRepo}`);
  } catch {
    /* ignore */
  }
  fs.writeFileSync(path.join(evidenceDir, 'e2e-browser.log'), `${logLines.join('\n')}\n`, 'utf8');
}
