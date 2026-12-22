import { SimRepo } from './sim';
import type { DemoAct, DemoBundle, DemoStep, LabOption, SyncOption } from './types';

const IGNORED = ['node_modules/', '.env', '.DS_Store'];

const GITIGNORE = `node_modules/
.env
.DS_Store`;

const AGENTS_MD = `# AGENTS.md
- 这是一个像素风「黄金矿工」小游戏（HTML + CSS + JS）
- 每次完整改动后：先提交本地（commit），并询问是否推送到远端（push）
- 涉及功能取舍的冲突：先列出来问用户
`;

const README_MD = `# 黄金矿工（像素风）

一个用来演示 Git 版本管理的迷你项目。
`;

const INDEX_V1 = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <title>黄金矿工</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <header id="topbar">像素黄金矿工</header>
    <main id="game">
      <button id="start">开始游戏</button>
      <canvas id="stage" width="800" height="500"></canvas>
    </main>
    <script src="game.js"></script>
  </body>
</html>`;

const INDEX_UPGRADED = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <title>黄金矿工</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <header id="topbar">
      <span class="brand">像素黄金矿工</span>
      <nav>
        <button id="login">登录</button>
        <button id="shop">游戏商城</button>
        <button id="rank">排行榜</button>
      </nav>
    </header>
    <main id="game">
      <button id="start">开始游戏</button>
      <canvas id="stage" width="800" height="500"></canvas>
    </main>
    <script src="game.js"></script>
  </body>
</html>`;

const INDEX_UI = INDEX_UPGRADED.replace('开始游戏', '立即游玩');
const INDEX_MINER = INDEX_UPGRADED.replace('开始游戏', '开始淘金');
const INDEX_HAND = INDEX_UPGRADED.replace(
  '<main id="game">',
  '<main id="game">\n      <section id="home">\n        <h1>黄金矿工 · 手绘版</h1>\n        <p>点击开始，甩出你的钩子！</p>\n      </section>',
);
const INDEX_HAND_DRAFT = INDEX_HAND.replace(
  '<p>点击开始，甩出你的钩子！</p>',
  '<p>点击开始，甩出你的钩子！</p>\n      <button id="music">背景音乐</button>',
);
const CHECKIN_INDEX = INDEX_UI.replace(
  '      <canvas id="stage" width="800" height="500"></canvas>',
  '      <button id="checkin">每日签到</button>\n      <canvas id="stage" width="800" height="500"></canvas>',
);

const CSS_V1 = `:root {
  --sky: #87ceeb;
  --ground: #c99b5b;
  --accent: #ffd166;
}
body { margin: 0; font-family: system-ui, sans-serif; background: linear-gradient(var(--sky), #e0f4ff); }
#topbar { padding: 12px 24px; background: var(--ground); color: #fff; font-weight: 700; }
#game { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 24px; }
#start { padding: 10px 28px; border: 0; border-radius: 999px; background: var(--accent); font-size: 16px; cursor: pointer; }
#stage { background: #fff; border-radius: 12px; }
`;

const CSS_DARK = `:root {
  --sky: #0f172a;
  --ground: #3b2f2f;
  --accent: #fbbf24;
}
body { margin: 0; font-family: system-ui, sans-serif; background: radial-gradient(circle at top, #1e293b, var(--sky)); color: #e2e8f0; }
#topbar { padding: 12px 24px; background: var(--ground); color: #fde68a; font-weight: 700; }
#game { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 24px; }
#start { padding: 10px 28px; border: 0; border-radius: 999px; background: var(--accent); font-size: 16px; cursor: pointer; }
#stage { background: #111827; border-radius: 12px; }
`;

const CSS_UPGRADED = `${CSS_V1}
#topbar { display: flex; justify-content: space-between; align-items: center; }
#topbar nav button { margin-left: 8px; padding: 4px 10px; border-radius: 8px; border: 0; }
`;

const CSS_HAND = `body { margin: 0; font-family: "Comic Sans MS", "Kaiti SC", cursive; background: #fdf6e3; }
#home { text-align: center; border: 2px dashed #8b5e3c; border-radius: 16px; padding: 16px 32px; }
#start { padding: 10px 28px; border: 2px solid #8b5e3c; border-radius: 12px; background: #ffe8a3; }
#stage { background: #fffdf5; border: 2px dashed #8b5e3c; }
`;

const CSS_UI = `:root { --accent: #22d3ee; }
body { background: linear-gradient(135deg, #1e1b4b, #0f172a 60%, #4c1d95); color: #e0f2fe; }
#topbar { background: linear-gradient(90deg, #7c3aed, #06b6d4); }
#game { perspective: 800px; }
#start { background: linear-gradient(90deg, #f472b6, #22d3ee); color: #0f172a; font-weight: 800; }
#stage { box-shadow: 0 20px 50px rgba(34, 211, 238, 0.35); border: 1px solid rgba(244, 114, 182, 0.6); }
`;

const GAME_JS_V1 = `const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const state = { gold: 0, hooks: [] };

function startGame() {
  state.gold = 0;
  draw();
}

document.getElementById('start').addEventListener('click', startGame);

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#c99b5b';
  ctx.fillRect(0, canvas.height - 60, canvas.width, 60);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('金币: ' + state.gold, 24, 32);
}
draw();
`;

const GAME_JS_UPGRADED = `${GAME_JS_V1}
// 登录 / 商城 / 排行榜
function login() { return { user: 'guest', token: null }; }
function openShop() { return ['炸药', '强力钩', '瞄准器']; }
function leaderboard() { return [{ name: '你', gold: state.gold }]; }
`;

const GAME_JS_FIXED = `${GAME_JS_UPGRADED}
// fix: 修复金币计数重复累加
function addGold(amount) { state.gold += Math.max(0, Math.round(amount)); }
`;

const MINER_JS = `// 矿工任务系统
const minerTasks = [
  { id: 1, title: '抓到一块大金矿', reward: 100 },
  { id: 2, title: '抓到一块钻石', reward: 300 },
];

function completeTask(id) {
  const task = minerTasks.find((t) => t.id === id);
  return task ? task.reward : 0;
}
`;

const SHARE_JS = `// 分享战绩海报
function buildShareText(gold) {
  return '我在黄金矿工里挖到了 ' + gold + ' 金币，来挑战我吧！';
}

export { buildShareText };
`;

const TREASURE_JS = `// 宝藏图鉴
const treasures = [
  { id: 'gold', name: '金块', rarity: '普通' },
  { id: 'diamond', name: '钻石', rarity: '稀有' },
];

function listTreasures() {
  return treasures;
}
`;

const TREASURE_CSS = `.treasure-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.treasure-card { border: 1px solid #fbbf24; border-radius: 12px; padding: 12px; }
`;

const PROFILE_JS = `// 个人主页
const profile = { name: '矿工', gold: 0, achievements: [] };

function renderProfile() {
  return profile.name + ' · 金币 ' + profile.gold;
}
`;

const PROFILE_CSS = `.profile-card { border-radius: 16px; padding: 20px; background: rgba(255, 255, 255, 0.08); }
`;

const CHECKIN_JS = `// 每日签到奖励
const CHECKIN_REWARDS = [10, 20, 30, 40, 50, 80, 120];

function dailyReward(streak) {
  if (streak <= 0) return 0;
  const day = Math.min(streak, 7) - 1;
  return CHECKIN_REWARDS[day];
}

function nextStreak(lastCheckin, today) {
  return lastCheckin === today ? null : 1;
}

export { dailyReward, nextStreak };
`;

const CHECKIN_TEST_JS = `import { dailyReward } from './checkin.js';

// 边界：第 7 天奖励封顶
console.assert(dailyReward(7) === 120, '第 7 天应为 120 金币');
// 边界：断签后从第 1 天重新开始
console.assert(dailyReward(1) === 10, '第 1 天应为 10 金币');
console.assert(dailyReward(0) === 0, '未签到应为 0');
`;

const UI_FX_JS = `// 主页粒子动效
function mountParticles(root) {
  root.dataset.fx = 'particles';
}
`;

const BASE_FILES: Record<string, string> = {
  'index.html': INDEX_V1,
  'game.js': GAME_JS_V1,
  'style.css': CSS_V1,
  'README.md': README_MD,
  'AGENTS.md': AGENTS_MD,
  '.gitignore': GITIGNORE,
};

function countLines(s: string): number {
  return s.split('\n').filter((l) => l.trim().length > 0).length;
}

function buildRollbackLab(): LabOption[] {
  const makeHistoryRepo = () => {
    const r = new SimRepo();
    r.init(BASE_FILES, IGNORED);
    r.addAll();
    r.commit('feat: 像素风黄金矿工 v1（亮色主题）'); // c1
    r.write('style.css', CSS_DARK);
    r.addAll();
    r.commit('style: 切换为暗色主题'); // c2
    r.writeMany({ 'index.html': INDEX_HAND, 'style.css': CSS_HAND });
    r.addAll();
    r.commit('feat: 手绘风 + 开始页'); // c3
    return r;
  };

  // A. 未提交的改动被丢弃
  const repoA = makeHistoryRepo();
  repoA.writeMany({ 'index.html': INDEX_HAND_DRAFT, 'audio.js': '// 背景音乐（未提交的草稿）\n' });
  repoA.discardWorkspace();

  // B. reset --hard 回到 c1
  const repoB = makeHistoryRepo();
  repoB.resetHard('c1');

  // C. revert 回到亮色：新增一个回滚提交
  const repoC = makeHistoryRepo();
  repoC.revertTo('c1', 'revert: 回到亮色版本（c1）');

  return [
    {
      id: 'discard',
      title: '未提交就回滚',
      command: 'git restore .（或 git checkout -- .）',
      result: '工作区回到最近一次提交 c3；未提交的「背景音乐」草稿被丢弃，提交历史完全不变。',
      warning: '未提交 = 没存过档，Git 找不回来。',
      state: repoA.snapshot(),
    },
    {
      id: 'reset',
      title: 'reset --hard 回到 c1',
      command: 'git reset --hard c1',
      result: 'main 直接折回 c1（亮色版）；c2 暗色、c3 手绘风从主线上消失，工作区也变回亮色。',
      warning: '历史线被改写，后续提交脱离分支；紧急时只能用 reflog 找回。',
      state: repoB.snapshot(),
    },
    {
      id: 'revert',
      title: 'revert 回到亮色',
      command: 'git revert（AI 通常合并为一个回滚提交）',
      result: '在 c3 之后新增一个回滚提交 c4，内容回到 c1 的亮色版；c2、c3 仍保留在历史里。',
      safe: true,
      state: repoC.snapshot(),
    },
  ];
}

function buildSyncLab(): SyncOption[] {
  const makeSyncBase = () => {
    const r = new SimRepo();
    r.init(BASE_FILES, IGNORED);
    r.addAll();
    r.commit('feat: 像素风黄金矿工 v1（亮色主题）'); // c1
    r.write('style.css', CSS_DARK);
    r.addAll();
    r.commit('style: 切换为暗色主题'); // c2
    r.writeMany({ 'index.html': INDEX_UPGRADED, 'game.js': GAME_JS_UPGRADED, 'style.css': CSS_UPGRADED });
    r.addAll();
    r.commit('feat: 登录 / 游戏商城 / 排行榜'); // c3
    r.branch('ui', 'main');
    r.checkout('ui');
    r.writeMany({ 'index.html': INDEX_UI, 'style.css': CSS_UI });
    r.addAll();
    r.commit('style: 3D 皮克斯主页 + 赛博朋克游玩页'); // c4 (ui)
    r.write('ui-fx.js', UI_FX_JS);
    r.addAll();
    r.commit('feat: 主页粒子动效'); // c5 (ui)
    r.commitOnBranch('main', { 'game.js': GAME_JS_FIXED }, 'fix: 修复金币计数', { author: 'xiaoming' }); // c6 (main)
    return r;
  };

  const repoMerge = makeSyncBase();
  repoMerge.merge('main', { kind: 'sync', message: 'Merge main into ui（同步点 C）' });

  const repoRebase = makeSyncBase();
  repoRebase.rebaseOnto('main');

  return [
    {
      id: 'merge-sync',
      title: 'merge 合并同步',
      command: 'git merge main（在 ui 分支上）',
      result: '主线 c6 保持不动，在 ui 分支上生成同步点 C，把两边改动拼在一起；原提交全部保留。冲突会当场在自己分支暴露并解决。',
      recommended: true,
      state: repoMerge.snapshot(),
    },
    {
      id: 'rebase',
      title: 'rebase 变基',
      command: 'git rebase main（在 ui 分支上）',
      result: '把 ui 上的两个提交拔下来，搬到主线 c6 后面重新生成 c7、c8；历史变成一条直线，但原提交被改写，容易出问题，AI 一般不用。',
      state: repoRebase.snapshot(),
    },
  ];
}

export function buildDemo(): DemoBundle {
  const repo = new SimRepo();
  const steps: DemoStep[] = [];
  let act = 1;
  let actTitle = '';
  let actSubtitle = '';

  const startAct = (id: number, title: string, subtitle: string) => {
    act = id;
    actTitle = title;
    actSubtitle = subtitle;
  };

  const step = (s: Omit<DemoStep, 'id' | 'act' | 'actTitle' | 'actSubtitle' | 'state'>) => {
    steps.push({
      ...s,
      id: `s${steps.length + 1}`,
      act,
      actTitle,
      actSubtitle,
      state: repo.snapshot(),
    });
  };

  // ───────── 第 1 幕：初始化仓库 ─────────
  startAct(1, '初始化仓库', '让 Git 开始接管项目');
  repo.init(BASE_FILES, IGNORED);
  step({
    title: '让 Git 接管项目',
    userText: '帮我初始化一下，让 Git 开始接管这个项目',
    gitActions: ['git init', 'git config user.name / user.email'],
    explanation:
      'AI 已执行 git init：文件夹里多了隐藏的 .git 仓库与 .gitignore 忽略名单，默认分支是 main。首次使用还会顺便配置提交者名字和邮箱。',
    tip: '.git 装着以后每一次修改版本；.gitignore 是「免存档名单」，密钥、大素材、依赖包、系统杂项都不该存档。',
    highlight: { zone: 'history' },
  });

  // ───────── 第 2 幕：第一个存档点 ─────────
  startAct(2, '第一个存档点', '提交与推送到云端');
  repo.addAll();
  step({
    title: 'AI 先把改动放进暂存区',
    userText: '帮我提交一版吧',
    gitActions: ['git add .'],
    explanation:
      '收到指令后，AI 先把工作区的所有改动放进暂存区（打包台），准备打包成一个版本。此时还没有真正生成存档点。',
    tip: '人话「提交一版」= AI 自动完成 add（暂存）+ commit（提交）两步。',
    highlight: { zone: 'staging' },
  });
  repo.commit('feat: 像素风黄金矿工 v1（亮色主题）');
  step({
    title: '生成第一个提交 c1',
    userText: '（继续）提交信息写：feat: 像素风黄金矿工 v1（亮色主题）',
    gitActions: ['git commit -m "feat: 像素风黄金矿工 v1（亮色主题）"'],
    explanation:
      '暂存区被打包成一个提交 c1，存下这一刻所有文件的完整快照；main 分支指向 c1，工作区恢复干净。',
    tip: '每到这里存一次档就叫一次提交（commit），也就是一个版本。',
    highlight: { zone: 'history', commitId: 'c1' },
  });
  repo.push('main');
  step({
    title: '推送到 GitHub 云端',
    userText: '把这个项目建一个私有 GitHub 仓库，推上去',
    gitActions: ['gh repo create goldminer --private', 'git remote add origin ...', 'git push -u origin main'],
    explanation:
      '本地仓库已和云端绑定并完成 push：远端 main 指向 c1，提交历史一起上云。以后换电脑或本地误删，都可以 clone / pull 回来。',
    tip: '本地→云端叫推（push），云端→本地叫拉（pull）；克隆整个仓库叫 clone。不要直接在网页拖文件上传，那样不会带上提交历史。',
    highlight: { zone: 'remote', branch: 'main' },
  });

  // ───────── 第 3 幕：暗色主题迭代 ─────────
  startAct(3, '暗色主题迭代', 'AI 改完先别急着存');
  repo.write('style.css', CSS_DARK);
  step({
    title: '改成暗色风格',
    userText: '把界面改成暗色风格',
    gitActions: ['（AI 直接修改工作区文件）'],
    explanation:
      'AI 修改了 style.css，工作区出现「已修改」标记。此时改动只存在于工作区：既没有 commit 存档，也没有 push 到云端。',
    tip: 'Git 不会自动保存，只有明确 commit 才算存档。',
    highlight: { zone: 'workspace' },
  });
  repo.addAll();
  repo.commit('style: 切换为暗色主题');
  step({
    title: '满意了，提交第二版 c2',
    userText: '效果不错，提交一版',
    gitActions: ['git add .', 'git commit -m "style: 切换为暗色主题"'],
    explanation: 'AI 再次把 add + commit 两步并一步，生成提交 c2，main 指向 c2；改动说明也会自动写好。',
    highlight: { zone: 'history', commitId: 'c2' },
  });
  repo.push('main');
  step({
    title: '把暗色版推到云端备份',
    userText: '把这一版推到云端备份',
    gitActions: ['git push'],
    explanation: '远端 main 更新到 c2，本地与云端同步。',
    highlight: { zone: 'remote', branch: 'main' },
  });

  // ───────── 第 4 幕：手绘风与回滚 ─────────
  startAct(4, '手绘风与回滚', '没提交的改动会丢');
  repo.writeMany({ 'index.html': INDEX_HAND, 'style.css': CSS_HAND });
  step({
    title: '大胆改一版手绘风 + 首页',
    userText: '把游戏改成手绘风，再加一个开始游戏的首页',
    gitActions: ['（AI 修改 index.html、style.css）'],
    explanation: '工作区里 index.html 和 style.css 都变成「已修改」。先别提交，看看这版值不值得留下。',
    highlight: { zone: 'workspace' },
  });
  repo.discardWorkspace();
  step({
    title: '回滚：未提交改动被直接丢弃',
    userText: '算了，还是回到暗色版吧，这些改动不要了',
    gitActions: ['git restore .（丢弃工作区未提交改动）'],
    explanation:
      '工作区被 c2 的快照覆盖，手绘风和首页直接消失、找不回来了；提交历史完全不变，main 仍在 c2。',
    tip: '想保留就一定要先 commit。reset --hard 与 revert 的区别可以在右侧「回滚实验室」里对比。',
    highlight: { zone: 'workspace' },
  });

  // ───────── 第 5 幕：分支隔离 ─────────
  startAct(5, '分支隔离', '主线保持稳定，新尝试单独开线');
  repo.writeMany({
    'index.html': INDEX_UPGRADED,
    'game.js': GAME_JS_UPGRADED,
    'style.css': CSS_UPGRADED,
  });
  repo.addAll();
  repo.commit('feat: 登录 / 游戏商城 / 排行榜');
  step({
    title: '主分支升级到 c3',
    userText: '给主分支升个级：加上登录、游戏商城和排行榜',
    gitActions: ['git add .', 'git commit -m "feat: 登录 / 游戏商城 / 排行榜"'],
    explanation: 'main 现在是一个相对完整、随时能拿给别人看的稳定版本 c3。',
    highlight: { zone: 'history', commitId: 'c3' },
  });
  repo.branch('ui', 'main');
  repo.checkout('ui');
  step({
    title: '新开 ui 分支',
    userText: '帮我新开一个分支，我想专门试试改不同风格的 UI',
    gitActions: ['git branch ui', 'git checkout ui'],
    explanation:
      '从 main 最新的 c3 岔出一条新时间线 ui，并切换过去。之后的新提交只长在 ui 上，main 停在 c3 不动。',
    tip: '主分支要始终保持稳定可用；没做完的新功能、拿不准的新尝试都单独开分支做。',
    highlight: { branch: 'ui' },
  });
  repo.writeMany({ 'index.html': INDEX_UI, 'style.css': CSS_UI });
  repo.addAll();
  repo.commit('style: 3D 皮克斯主页 + 赛博朋克游玩页');
  step({
    title: '在 ui 分支上提交 c4',
    userText: '游戏主页做成 3D 皮克斯风，游玩页做成赛博朋克风，改完顺手提交一版',
    gitActions: ['git add .', 'git commit -m "style: 3D 皮克斯主页 + 赛博朋克游玩页"'],
    explanation: '新提交 c4 只长在 ui 分支上；即使试砸了，直接删掉 ui 分支，main 也毫发无损。',
    highlight: { zone: 'history', branch: 'ui', commitId: 'c4' },
  });
  repo.push('main');
  step({
    title: '只把稳定的 main 推上云',
    userText: '把主分支推到云端备份',
    gitActions: ['git push origin main'],
    explanation: '远端 main 更新到 c3；本地 ui 分支还在实验，不急着上云。',
    highlight: { zone: 'remote', branch: 'main' },
  });

  // ───────── 第 6 幕：同事协作 ─────────
  startAct(6, '同事协作', '各自开分支，互不阻塞');
  repo.collaborator = 'xiaoming';
  step({
    title: '添加协作者 xiaoming',
    userText: '把 xiaoming 添加为仓库协作者，读写权限都给他',
    gitActions: ['gh api ... 添加协作者（读写权限）'],
    explanation:
      'xiaoming 收到协作邀请并同意后，就能把仓库克隆到自己电脑；他拉到的直接就是 main 上稳定的 c3。',
    tip: '一个人 + 多个 AI 时，也是同一套协作机制：谁也不用等谁。',
    highlight: { branch: 'main' },
  });
  repo.branch('feature/miner', 'main');
  repo.commitOnBranch(
    'feature/miner',
    { 'index.html': INDEX_MINER, 'miner.js': MINER_JS },
    'feat: 矿工任务系统',
    { author: 'xiaoming' },
  );
  step({
    title: 'xiaoming 在 feature/miner 上提交 c5',
    userText: 'xiaoming：我拉下来后新开了 feature/miner 分支，先把矿工任务功能做了',
    gitActions: ['git checkout -b feature/miner', 'git add .', 'git commit -m "feat: 矿工任务系统"'],
    explanation:
      '现在有三条线：main 停在 c3、ui 有 c4、feature/miner 有 c5。每个人都在各自分支上折腾，谁也不会阻塞谁。',
    highlight: { branch: 'feature/miner', commitId: 'c5' },
  });

  // ───────── 第 7 幕：合并与冲突 ─────────
  startAct(7, '合并与冲突', '快进、合并点与功能取舍');
  repo.checkout('main');
  repo.merge('feature/miner');
  step({
    title: 'fast-forward：main 快进到 c5',
    userText: '先让 xiaoming 把 feature/miner 合进主分支',
    gitActions: ['git checkout main', 'git merge feature/miner'],
    explanation:
      'main 从 c3 之后没动过，是 xiaoming 分支的直接祖先，所以直接把 main 标签滑到 c5，完全照单全收——这就是 fast-forward（快进）。',
    tip: '合并时若主线没动过 → 快进；若两边都往前走了 → Git 会生成一个合并点 M。',
    highlight: { branch: 'main', commitId: 'c5' },
  });
  repo.merge('ui');
  step({
    title: '合并 ui：同一行冲突了',
    userText: '把 ui 分支合到主分支去',
    gitActions: ['git merge ui', '→ CONFLICT (content): Merge conflict in index.html'],
    explanation:
      'main 已到 c5、ui 在 c4，两条线真正分叉。Git 发现 index.html 的开始按钮被两边改成不同文字（main 是「开始淘金」，ui 是「立即游玩」），于是暂停合并、把该处标为冲突，交给人裁决。',
    tip: '大部分格式/引用类小冲突 AI 能自己处理；涉及真正功能取舍的地方，才需要你拍板。',
    highlight: { zone: 'workspace', branch: 'ui' },
  });
  repo.resolveConflict('index.html', 'theirs');
  repo.finishMerge("Merge branch 'ui'：合并新 UI 与矿工任务", { kind: 'merge' });
  step({
    title: '拍板按钮文字，生成合并点 c6',
    userText: '按钮文字用「立即游玩」，其他冲突你看着定',
    gitActions: ['（解决冲突）', "git add index.html", "git commit -m \"Merge branch 'ui'：合并新 UI 与矿工任务\""],
    explanation:
      'c6 是合并点 M，同时连着主线 c5 和 ui 的 c4；它把两边的改动拼成一份既有矿工任务、又有新 UI 的完整小游戏。',
    tip: '合并点的提交有两个父提交，这就是「岔开的两条线重新收拢到一个点」。',
    highlight: { zone: 'history', commitId: 'c6' },
  });
  repo.deleteBranch('ui');
  step({
    title: '删除已合并的 ui 分支标签',
    userText: 'ui 已经完整并入主分支，把分支名删掉吧',
    gitActions: ['git branch -d ui'],
    explanation:
      '删掉分支标签只是删掉一个「名字」；c4 仍通过合并点 c6 留在提交历史里，不会丢。',
    highlight: { branch: 'main', commitId: 'c6' },
  });
  repo.push('main');
  step({
    title: '把合并结果推到云端',
    userText: '把合并后的主分支推到云端',
    gitActions: ['git push'],
    explanation: '远端 main 更新到 c6，云端备份与本地一致。',
    highlight: { zone: 'remote', branch: 'main' },
  });

  // ───────── 第 8 幕：勤同步 ─────────
  startAct(8, '勤同步', 'merge 同步 vs rebase 变基');
  repo.branch('feature/share', 'main');
  repo.checkout('feature/share');
  repo.write('share.js', SHARE_JS);
  repo.addAll();
  repo.commit('feat: 分享战绩海报');
  step({
    title: '新分支 feature/share 提交 c7',
    userText: '新开一个 feature/share 分支，做分享战绩功能',
    gitActions: ['git checkout -b feature/share', 'git add .', 'git commit -m "feat: 分享战绩海报"'],
    explanation: '从 main 的 c6 岔出 feature/share，并提交 c7。',
    highlight: { branch: 'feature/share', commitId: 'c7' },
  });
  repo.commitOnBranch('main', { 'game.js': GAME_JS_FIXED }, 'fix: 修复金币计数', { author: 'xiaoming' });
  step({
    title: '主线也在前进：c8',
    userText: 'xiaoming：我在主分支修了个 bug——修复金币计数',
    gitActions: ['（main 上新增提交 c8）'],
    explanation:
      '你在 feature/share 开发的同时，主分支也没停：main 到了 c8，两条线从 c6 开始分叉。如果闷头改两周再合，冲突会攒成一团。',
    highlight: { branch: 'main', commitId: 'c8' },
  });
  repo.merge('main', { kind: 'sync', message: 'Merge main into feature/share（同步点 C）' });
  step({
    title: '勤同步：生成同步点 c9',
    userText: '把主分支的最新内容同步到我这个分支里来',
    gitActions: ['git merge main（AI 默认用 merge，而不是 rebase）'],
    explanation:
      'Git 在 feature/share 上生成同步点 C（c9），同时连着 c7 和主线的 c8；原提交全部保留。这样冲突会当场在自己分支暴露并解决，主线不会崩。',
    tip: 'rebase 会把提交拔下来重造、改写历史，AI 一般不用；可以在右侧「回滚实验室」的「同步对比」里看两种划线的差别。',
    highlight: { branch: 'feature/share', commitId: 'c9' },
  });
  repo.checkout('main');
  repo.merge('feature/share');
  repo.deleteBranch('feature/share');
  step({
    title: '测通后合回主线，快进到 c9',
    userText: '分支上测通了，合回主分支吧',
    gitActions: ['git checkout main', 'git merge feature/share', 'git branch -d feature/share'],
    explanation:
      'c9 已经站在主线最新提交 c8 的肩膀上，所以合回主线就是快进，不再有任何冲突。',
    highlight: { branch: 'main', commitId: 'c9' },
  });
  repo.push('main');
  step({
    title: '推送同步后的主分支',
    userText: '推到云端',
    gitActions: ['git push'],
    explanation: '远端 main 更新到 c9。',
    highlight: { zone: 'remote', branch: 'main' },
  });

  // ───────── 第 9 幕：worktree 并行 ─────────
  startAct(9, 'worktree 并行', '多个 AI 同时开工，互不打扰');
  repo.branch('feature/treasure', 'main');
  repo.branch('feature/profile', 'main');
  const mainFiles = Object.keys(repo.headTree());
  repo.addWorktree({
    name: 'goldminer/',
    path: 'goldminer/',
    branch: 'main',
    ai: '主工作区（你）',
    status: 'idle',
    files: mainFiles,
  });
  repo.addWorktree({
    name: 'goldminer-treasure/',
    path: 'goldminer-treasure/',
    branch: 'feature/treasure',
    ai: 'AI 会话 A · Codex',
    status: 'working',
    files: mainFiles,
  });
  repo.addWorktree({
    name: 'goldminer-profile/',
    path: 'goldminer-profile/',
    branch: 'feature/profile',
    ai: 'AI 会话 B · Codex',
    status: 'working',
    files: mainFiles,
  });
  step({
    title: '为两个新功能各开一个 worktree',
    userText: '开两个 worktree，一个做宝藏图鉴，一个做个人主页，放在当前文件夹旁边',
    gitActions: [
      'git worktree add ../goldminer-treasure -b feature/treasure',
      'git worktree add ../goldminer-profile -b feature/profile',
    ],
    explanation:
      '电脑上多出两个独立文件夹，每个文件夹对应一条新分支，但底层共用同一套提交历史。多个 AI 不再抢同一个工作区。',
    tip: '分支隔离的是提交历史（第三个格子）；worktree 隔离的是工作区文件夹（第一个格子）。',
    highlight: { branch: 'feature/treasure' },
  });
  repo.commitOnBranch(
    'feature/treasure',
    { 'treasure.js': TREASURE_JS, 'treasure.css': TREASURE_CSS },
    'feat: 宝藏图鉴',
    { author: 'AI 会话 A' },
  );
  repo.commitOnBranch(
    'feature/profile',
    { 'profile.js': PROFILE_JS, 'profile.css': PROFILE_CSS },
    'feat: 个人主页',
    { author: 'AI 会话 B' },
  );
  repo.updateWorktree('goldminer-treasure/', {
    status: 'ready',
    preview: 'http://localhost:5173/preview/treasure',
    files: [...mainFiles, 'treasure.js', 'treasure.css'],
  });
  repo.updateWorktree('goldminer-profile/', {
    status: 'ready',
    preview: 'http://localhost:5173/preview/profile',
    files: [...mainFiles, 'profile.js', 'profile.css'],
  });
  step({
    title: '两个 AI 各自提交 c10、c11',
    userText: '让两个 AI 会话分头开发：一个做宝藏图鉴，一个做个人主页',
    gitActions: ['（会话 A）git commit -m "feat: 宝藏图鉴"', '（会话 B）git commit -m "feat: 个人主页"'],
    explanation:
      '两个 AI 在不同文件夹里改代码，分别提交到 feature/treasure（c10）和 feature/profile（c11）；还能同时启动两个预览看效果。',
    highlight: { commitId: 'c11' },
  });
  repo.checkout('main');
  repo.merge('feature/treasure');
  repo.merge('feature/profile', { message: 'Merge feature/profile：个人主页' });
  repo.updateWorktree('goldminer/', { files: Object.keys(repo.headTree()) });
  repo.updateWorktree('goldminer-treasure/', { status: 'merged' });
  repo.updateWorktree('goldminer-profile/', { status: 'merged' });
  repo.deleteBranch('feature/treasure');
  repo.deleteBranch('feature/profile');
  step({
    title: '合回主分支并清理 worktree',
    userText: '两边检查都没问题，合回主分支并删掉 worktree',
    gitActions: [
      'git merge feature/treasure',
      "git merge feature/profile -m \"Merge feature/profile：个人主页\"",
      'git worktree remove ../goldminer-treasure',
      'git worktree remove ../goldminer-profile',
    ],
    explanation:
      'feature/treasure 快进合入 main，feature/profile 通过合并点 c12 合入；两个 worktree 文件夹和分支标签已清理，提交历史完整保留。',
    highlight: { branch: 'main', commitId: 'c12' },
  });
  repo.push('main');
  step({
    title: '推送并行开发的成果',
    userText: '把主分支推到云端',
    gitActions: ['git push'],
    explanation: '远端 main 更新到 c12。',
    highlight: { zone: 'remote', branch: 'main' },
  });

  // ───────── 第 10 幕：Issue 与 PR ─────────
  startAct(10, 'Issue 与 PR', '任务单 + 合并申请单，全程留档');
  repo.addIssue({
    id: 11,
    title: '新增每日签到奖励',
    body:
      '目标：每日首次进入游戏可领取金币奖励。\n方案：签到弹窗 + 连续 7 天奖励递增，断签后重置。\n验收：第 1 天 10 金币 … 第 7 天 120 金币；断签重置为第 1 天。',
    labels: ['enhancement', '待办'],
    status: 'open',
    comments: [],
    author: '你',
  });
  step({
    title: '开一张 Issue 任务单 #11',
    userText: '新功能做个「每日签到奖励」，先开一个 Issue 把计划写清楚',
    gitActions: ['gh issue create --title "新增每日签到奖励" --body "..."'],
    explanation:
      'Issue 是 GitHub 上的任务单 / 待办池：把要做什么、打算怎么改、怎么验收写清楚，编号 #11。',
    tip: '大计划可以拆成多个 Issue 排进任务池；平时想到的待办也可以先开单放着。',
  });
  repo.addIssueComment(11, {
    author: 'xiaoming',
    text: '方案 OK。奖励先用金币，排行榜这次不做，避免范围扩大。',
    time: repo.stamp(),
  });
  step({
    title: '在评论区对齐方案',
    userText: 'xiaoming：方案 OK，奖励只用金币，排行榜这次不做',
    gitActions: ['（Issue #11 新增评论）'],
    explanation:
      '动手前在 Issue 里对齐方向，避免做完才发现跑偏；不同 AI 会话都能直接读取这些上下文，没动手就能纠偏。',
  });
  repo.branch('feature/checkin', 'main');
  repo.checkout('feature/checkin');
  repo.writeMany({ 'checkin.js': CHECKIN_JS, 'index.html': CHECKIN_INDEX });
  repo.addAll();
  repo.commit('feat: 每日签到奖励');
  repo.addPR({
    id: 12,
    title: 'feat: 每日签到奖励',
    branch: 'feature/checkin',
    base: 'main',
    status: 'open',
    issueId: 11,
    description:
      'AI 自动生成：\n- 新增签到弹窗与每日金币奖励\n- 连续签到 7 天奖励递增，断签重置\n- 已本地自测：首次签到 / 第 7 天 / 断签重置\n\nclose #11',
    files: [
      {
        path: 'checkin.js',
        oldCode: '',
        newCode: CHECKIN_JS,
        additions: countLines(CHECKIN_JS),
        deletions: 0,
      },
      {
        path: 'index.html',
        oldCode: INDEX_UI,
        newCode: CHECKIN_INDEX,
        additions: 1,
        deletions: 0,
      },
    ],
    comments: [],
  });
  step({
    title: '开发并提交 PR #12（close #11）',
    userText: '新开 feature/checkin 分支开发签到奖励，完成后提交 PR 并关联 close #11',
    gitActions: [
      'git checkout -b feature/checkin',
      'git add .',
      'git commit -m "feat: 每日签到奖励"',
      'gh pr create --title "feat: 每日签到奖励" --body "close #11"',
    ],
    explanation:
      'PR（Pull Request）是一张合并申请单：写明改了什么、为什么改、怎么测试，并用 close #11 绑定任务单。审核通过前不会动主分支。',
    tip: 'PR 全称 Pull Request（拉取请求），是站在审核人角度起的名字：请把我的改动拉进你的主线。',
    highlight: { branch: 'feature/checkin', commitId: 'c13' },
  });
  repo.addPRComment(12, {
    author: 'Reviewer AI',
    text: '整体 LGTM。建议补充连续签到边界测试：第 7 天封顶、断签重置为第 1 天。',
    kind: 'review',
  });
  step({
    title: '换一个 AI 会话来审核 PR',
    userText: '换一个 AI 会话审核一下这个 PR',
    gitActions: ['（Reviewer AI 读取 PR #12 的说明与 diff，留下审核意见）'],
    explanation:
      'PR 单子上有 AI 写好的改动说明、测试情况和红绿 diff，任何新会话的 AI 都能直接读取并审核。结论：大体没问题，有一点修改建议。',
    tip: 'PR 就是跨 AI 会话的公共审核台和记录本。',
  });
  repo.write('checkin.test.js', CHECKIN_TEST_JS);
  repo.addAll();
  repo.commit('test: 补充签到边界测试');
  repo.addPRFile(12, {
    path: 'checkin.test.js',
    oldCode: '',
    newCode: CHECKIN_TEST_JS,
    additions: countLines(CHECKIN_TEST_JS),
    deletions: 0,
  });
  repo.addPRComment(12, {
    author: '你',
    text: '已按审核意见补充边界测试，请复查。',
    kind: 'comment',
  });
  step({
    title: '按审核意见补测试，PR 自动更新',
    userText: '按审核意见补上边界测试，更新 PR',
    gitActions: ['git add .', 'git commit -m "test: 补充签到边界测试"', 'git push'],
    explanation:
      '修改直接追加到同一条 feature/checkin 分支（c14），PR #12 会自动带上新提交和新文件，无需重新开单。',
    highlight: { branch: 'feature/checkin', commitId: 'c14' },
  });
  repo.checkout('main');
  repo.merge('feature/checkin', {
    noFF: true,
    message: 'Merge pull request #12：每日签到奖励',
    kind: 'merge',
  });
  repo.updatePR(12, { status: 'merged' });
  repo.closeIssue(11);
  repo.deleteBranch('feature/checkin');
  step({
    title: '审核通过：合并 PR，自动关闭 Issue',
    userText: '审核通过，合并 PR 并关闭 Issue',
    gitActions: ['gh pr merge 12', '（close #11 → Issue #11 自动关闭）', 'git branch -d feature/checkin'],
    explanation:
      'PR #12 合并进主分支，生成合并点 c15；close #11 让 Issue #11 自动关闭。从立项、对齐、开发、审核到验收，全部在 GitHub 留档闭环。',
    highlight: { branch: 'main', commitId: 'c15' },
  });
  repo.push('main');
  step({
    title: '推送最终主分支',
    userText: '把主分支推到云端',
    gitActions: ['git push'],
    explanation: '远端 main 更新到 c15，本地与云端完全同步。',
    highlight: { zone: 'remote', branch: 'main' },
  });

  // ───────── 第 11 幕：全流程复盘 ─────────
  startAct(11, '全流程复盘', '从存档到协作，一条链路跑通');
  step({
    title: '复盘：你已经掌握了完整闭环',
    userText: '回顾一下：从存档到协作，全流程跑通了吗？',
    gitActions: ['git status', 'git log --graph --all --oneline'],
    explanation:
      '全流程：装 Git / GitHub CLI → 初始化 → 提交本地 → push 云端 → 开分支 → 合并 / 解决冲突 → 勤同步 → worktree 多 AI 并行 → Issue 开单 → PR 审核合并并关闭 Issue。',
    tip: '课后作业：把你最重要的一个项目用 Git 管理起来，并上传到 GitHub 私有仓库。',
  });

  // 按幕分组
  const acts: DemoAct[] = [];
  for (const st of steps) {
    let a = acts.find((x) => x.id === st.act);
    if (!a) {
      a = { id: st.act, title: st.actTitle, subtitle: st.actSubtitle, steps: [] };
      acts.push(a);
    }
    a.steps.push(st);
  }

  return {
    acts,
    steps,
    rollbackLab: buildRollbackLab(),
    syncLab: buildSyncLab(),
  };
}
