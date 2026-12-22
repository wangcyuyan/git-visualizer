# Git 可视化 · AI 时代版本管理（雏形）

把"看不见摸不着"的 Git 过程做成一个可看、可点、可回放的页面：

- **剧本演示**：按视频知识点拆成 11 幕、37 步，内置「黄金矿工」项目，从 `git init` 一路演示到 Issue/PR 闭环。
- **真实仓库**：输入本机任意 Git 仓库的绝对路径，**只读**查看真实的工作区、暂存区、提交分支图、worktree。
- 页面零密钥、零 GPU、离线可运行。

## 快速开始

环境要求：Node.js ≥ 20（已用 v24.18.0 验证）、本机安装 Git（已用 2.53.0 验证）。

```bash
# 1. 安装依赖（仅首次）
npm install

# 2. 开发模式（Vite + 本地 API 服务）
npm run dev
# 打开 http://127.0.0.1:5173

# 或者后台独立启动（不占用当前终端）
npm run dev:bg

# 或者：构建后用本地服务直接跑生产版本
npm run build
npm run start
# 打开 http://127.0.0.1:8787
```

### 一键启动（给不想敲命令的朋友）

- **Windows**：双击项目根目录的 `start.bat`，首次会自动安装依赖，然后启动服务并打开浏览器。
- **macOS / Linux**：在项目目录执行 `./start.sh`。

### URL 参数（方便直接跳到某一幕）

- `?step=12`：直接打开第 12 步（共 37 步）
- `?tab=graph | worktree | issuepr | lab`：默认打开右侧某个页签
- `?repo=D:\your-project`：直接进入真实仓库只读模式并加载该仓库（也支持在页面左侧手动输入路径）

## 页面功能

| 区域 | 说明 |
|---|---|
| 顶栏 | 模式切换（剧本演示 / 真实仓库）、回放控制（播放/暂停、上一步/下一步、重置）、步骤计数；键盘 `←` `→` 切换步骤，空格播放/暂停 |
| 左侧 · AI 任务流 | 37 步任务卡片：用户说的"人话" → 对应的 Git 动作；点击任意一步跳转 |
| 中部 · 四格子流水线 | 工作区 → 暂存区 → 提交历史 → 远端仓库；文件状态（已修改 / 未跟踪 / 已暂存 / 冲突 / 忽略）、冲突对比、`.git` 仓库标记、本地领先云端提示 |
| 右侧 · 提交分支图 | 基于 React Flow + dagre 的纵向提交 DAG：提交节点、合并点 M、同步点 C、回滚提交、分支标签、HEAD；点击节点查看提交详情 |
| 右侧 · Worktree | 多文件夹 / 多 AI 会话并行视图（第 9 幕） |
| 右侧 · Issue/PR | Issue 任务单、PR 合并申请单、审核意见、红绿 diff、`close #11` 关联（第 10 幕） |
| 右侧 · 回滚实验室 | 同一个起点下对比：丢弃未提交改动 / `reset --hard` / `revert`；以及 `merge` 合并同步 vs `rebase` 变基 |
| 底部 · 任务时间线 | 11 幕分组节点，可点击任意一步跳转，与播放控制联动 |

### 11 幕剧本（对应视频）

1. 初始化仓库（`.git` / `.gitignore`）
2. 第一个存档点（`add` → `commit` → `push`）
3. 暗色主题迭代（再次提交并推送）
4. 手绘风与回滚（未提交改动被丢弃）
5. 分支隔离（`ui` 分支提交 c4）
6. 同事协作（协作者 + `feature/miner`）
7. 合并与冲突（fast-forward、同一行冲突、合并点 M、删除分支）
8. 勤同步（`feature/share` 与主线分叉 → merge 同步点 C → 快进合回）
9. worktree 并行（宝藏图鉴 + 个人主页两个 AI 会话 → 合回主分支）
10. Issue 与 PR（开单 #11 → 评论对齐 → PR #12 → AI 审核 → 补测试 → 合并并关闭 Issue）
11. 全流程复盘

## 在线站点

### GitHub Pages（公开演示版）

推送到 GitHub 的 `main` 分支后，`.github/workflows/deploy.yml` 会自动构建并部署到 GitHub Pages，地址格式为：

```text
https://<你的 GitHub 用户名>.github.io/<仓库名>/
```

> 首次使用需要在 GitHub 仓库的 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。
> 在线版是纯前端静态站点，可以完整体验 11 幕剧本、分支图、Worktree、Issue/PR、回滚实验室；真实仓库只读模式需要在本地运行（见下方说明）。

### Trae 站点（私有，当前仅自己可见）

- 站点名称：Git 可视化 · AI 时代版本管理
- 访问地址：https://37r9zzai26wbn8o9fc2.traesite.cn
- 可见性：私有（仅自己可见，需使用当前 Trae 账号访问）
- 当前部署：`dep_6b2a3ddfbb1ea0e943a5f937`（StaticWeb，40 个文件，950,530 字节，部署成功）
- 本地开发服务：http://127.0.0.1:5173 （`npm run dev:bg` 后台启动）

## 发布到 GitHub

项目已准备好 Git 配置、MIT 协议和 GitHub Pages 自动部署工作流。首次发布只需三步：

```bash
# 1. 在项目根目录确认当前分支与提交
git status
git log --oneline -1

# 2. 在 GitHub 新建一个公开仓库（例如 git-visualizer），然后关联远程地址
git remote add origin https://github.com/<你的用户名>/git-visualizer.git

# 3. 推送到 GitHub，Actions 会自动构建并发布到 Pages
git push -u origin main
```

推送后打开 GitHub 仓库的 **Actions** 页面，等待 `Deploy to GitHub Pages` 变绿；再打开 **Settings → Pages** 确认 Source 为 **GitHub Actions**，即可获得公开访问地址。

## 真实仓库模式（只读）

- 输入本机 Git 仓库的绝对路径（例如 `D:\my-project`），点击「加载」。
- 后端 `server/gitOps.mjs` 只执行读取类 git 命令：`rev-parse`、`status`、`for-each-ref`、`log`、`worktree list`、`ls-files` 等；**没有任何写操作接口**。
- 页面展示：工作区（已修改/未跟踪/暂存/冲突/忽略 + 未改动文件）、暂存区、提交历史 DAG（最近 150 个提交）、本地分支、远端分支、worktree 列表。
- 不会修改你的仓库；实测脚本会在读取前后对比 `git status --porcelain` 与 `HEAD`，确认完全一致。
- Issue/PR 看板是剧本演示里的本地模拟数据，真实仓库模式不连接 GitHub 账号。
- **在线静态演示版**（部署到站点时）不包含本机 API 服务：进入真实仓库模式会自动检测并提示「请在本地运行 `npm run dev` / `npm run start`」，不会抛出原始报错；剧本演示、分支图、Worktree、Issue/PR、回滚实验室全部可正常使用。

## 验证与可复核证据

```bash
# 真实仓库适配器 vs 本机 git 输出（在系统临时目录创建仓库，测后清理）
npm run verify
# 输出 evidence/verify-real-repo.log

# 无头 Chrome 浏览器实测（自动启动本地服务，测后清理临时仓库）
npm run e2e
# 输出 evidence/e2e-browser.log 与 10 张截图
```

最近一次实测结果：

- `npm run verify`：**14 / 14 通过**（分支映射、提交集合、合并提交、revert 提交、未跟踪/忽略文件、worktree、暂存区、错误路径、只读未污染）。
- `npm run e2e`：**36 / 36 通过**（37 步任务流与时间线、上一步/下一步/自动播放、分支图节点、冲突展示、Worktree 面板、Issue/PR 看板与 diff、回滚实验室三种回滚与 rebase/merge 节点数、切换模式页签自动复位、最终 15 个提交复盘、1366×768 无横向溢出、真实仓库模式、静态站点无 API 的友好提示、控制台零错误）。
- 截图见 `evidence/`：
  - `01-demo-step1.png`
  - `02-demo-step12-branch.png`
  - `03-demo-step17-conflict.png`
  - `04-demo-step27-worktree.png`
  - `05-demo-step35-issuepr.png`
  - `06-demo-lab.png`
  - `07-real-repo.png`
  - `08-demo-step37-final.png`
  - `09-demo-1366x768.png`
  - `10-demo-static-offline.png`
  - `11-deployed-site.png`（线上站点渲染截图）

## 界面预览

![第 12 步 · 分支图](evidence/02-demo-step12-branch.png)
![第 17 步 · 冲突合并](evidence/03-demo-step17-conflict.png)
![第 27 步 · Worktree 并行](evidence/04-demo-step27-worktree.png)
![第 35 步 · Issue/PR 看板](evidence/05-demo-step35-issuepr.png)

## 目录结构

```text
.
├─ src/
│  ├─ engine/
│  │  ├─ types.ts        # RepoState / DemoStep 等类型
│  │  ├─ sim.ts          # Git 模拟器（init/add/commit/push/branch/merge/冲突/rebase/revert/worktree/Issue/PR）
│  │  └─ script.ts       # 11 幕 37 步剧本 + 回滚实验室 + 同步对比数据
│  ├─ components/
│  │  ├─ TopBar.tsx / TaskFlowPanel.tsx / StepDetail.tsx
│  │  ├─ FourZones.tsx / CommitGraph.tsx / Timeline.tsx
│  │  ├─ WorktreePanel.tsx / IssuePrBoard.tsx / RollbackLab.tsx
│  ├─ App.tsx / main.tsx / styles.css / ui.ts
├─ server/
│  ├─ server.mjs         # 静态服务 + /api/health + /api/repo（只读）
│  └─ gitOps.mjs         # simple-git 读取真实仓库，映射为 RepoState
├─ scripts/
│  ├─ dev.mjs            # 同时启动 API 服务与 Vite
│  ├─ start-background.mjs # 后台独立启动（不随终端退出）
│  ├─ verify.mjs         # 真实仓库适配器验证
│  └─ e2e.mjs            # 浏览器端到端验证 + 截图
├─ evidence/             # 验证日志与截图
├─ .github/workflows/deploy.yml # GitHub Pages 自动构建部署
├─ start.bat / start.sh  # 一键启动脚本
├─ LICENSE               # MIT 开源协议
├─ Git可视化页面-方案计划.md
└─ README.md
```

## 第三方组件与 License

本项目仅复用以下开源组件（均为直接依赖，未拷贝第三方业务代码）：

| 组件 | 版本 | License | 用途 |
|---|---|---|---|
| @xyflow/react（React Flow） | 13.1.0 | MIT | 提交分支图渲染与交互 |
| @dagrejs/dagre | 3.1.5 | MIT | 提交 DAG 自动布局 |
| react-diff-viewer-continued | 4.4.0 | MIT | PR 红绿 diff |
| simple-git | 4.3.0 | MIT | Node 端读取本机 git |
| react / react-dom | 19.3.1 | MIT | 前端框架 |
| vite / @vitejs/plugin-react | 8.4.5 / 6.3.1 | MIT | 构建与开发服务 |
| typescript | 5.x | Apache-2.0 | 类型检查 |
| puppeteer-core（仅开发验证） | 26.3.0 | Apache-2.0 | 驱动本机 Chrome 做 e2e 实测，不下载浏览器 |

交互思路参考了 Learn Git Branching（MIT，https://github.com/pcottle/learnGitBranching），未直接拷贝其代码。

## 开源协议

本项目采用 [MIT License](LICENSE)。第三方依赖的许可证见上方表格。

## 当前边界与后续可做

- 真实仓库模式目前**只读**；写入操作（commit / branch / merge / revert 等）仅存在于剧本模拟器，后续可在沙盒仓库或用户明确确认的仓库上开放。
- 提交图对线性 / 单分叉 / 菱形合并做了纵向布局；提交特别多时节点会自动缩小，可滚轮缩放、拖拽查看。
- PR / Issue 为本地模拟看板，不连接 GitHub 账号；后续可选接入 `gh` CLI。
- 回滚实验室的 `revert` 演示为"生成一个内容回到目标版本的回滚提交"，用于展示"历史线继续延长、不删旧提交"的语义。
