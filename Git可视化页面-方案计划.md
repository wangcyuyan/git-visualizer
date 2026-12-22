# AI 时代 Git 可视化页面 · 实施计划

> 依据视频《全网最全！50分钟全面掌握 AI 时代 GitHub》的知识点拆解。
> 已确认：**演示 + 真实仓库**、**优先复用现成组件/项目**、**一次做全流程（11 幕）**。
> 本轮只出方案，不安装、不修改任何环境。

## 1. 目标与定位

把"看不见摸不着"的 Git 内部过程做成一个**可看、可点、可回放**的可视化页面：

- 每一次「AI 任务」（用户说的自然语言）→ 映射到具体 Git 动作（add / commit / push / revert…）→ 页面上实时看到 **四格子、分支图、远端仓库** 的变化。
- 覆盖视频全流程：**提交存档、回滚（reset vs revert）、分支隔离、合并/冲突、rebase vs merge 同步、worktree 多 AI 并行、Issue/PR 协作闭环**。
- 零密钥、零 GPU、离线可演示、本机可运行。

## 2. 现成项目 / 组件 / Skill 调研结论

### 2.1 Skill
- 检查了本机 `~/.trae-cn/skills`、`~/.claude/skills`、`~/.agents/skills`，以及 skills.sh 搜索：**没有 Git 可视化相关 skill**（现有 skill 均为视频/飞书/抖音/浏览器等方向），因此直接开发页面。

### 2.2 开源项目与组件候选（版本与 license 已用 `npm view` 核实）

| 候选 | 版本 / License | 能力 | 结论 |
|---|---|---|---|
| **@xyflow/react（React Flow）** | 13.1.0 / MIT | 节点-连线画布，支持自定义节点、缩放、拖拽、连线动画 | **采用**：统一渲染四格子流水线、提交分支图、任务时间线 |
| **@dagrejs/dagre** | 3.1.5 / MIT | DAG 自动分层布局 | **采用**：提交 DAG 自动排版 |
| **simple-git** | 4.3.0 / MIT | Node 端封装本机 `git` 命令 | **采用**：真实仓库适配器 |
| **react-diff-viewer-continued** | 4.4.0 / MIT | 红绿代码 diff 组件 | **采用**：PR 审核页 diff 展示 |
| Vite + React + TypeScript | Vite 8.4.5 / React 19.3.1 / MIT | 前端工程化 | **采用** |
| @gitgraph/js、@gitgraph/core | 1.4.0 / 1.5.0 / MIT | 现成 Git 提交图渲染与布局 | 备选：若 React Flow 分支图效果不佳，可换用 core 计算布局 |
| isomorphic-git | 1.45.16 / MIT | 纯 JS Git 实现（Node/浏览器） | 备选：不想依赖系统 git 时替换 simple-git |
| Learn Git Branching | MIT（pcottle/learnGitBranching，约 30k star） | 纯前端 Git 沙盒 + 提交树可视化 + 关卡 | **借鉴交互思路，不直接嵌入**：无四格子工作区/暂存区、无 worktree/PR/Issue、无真实仓库接入 |
| mermaid（gitGraph） | 13.0.0 / MIT | Markdown 静态提交图 | 不采用：不可交互 |
| Gitea / Forgejo | 自托管完整 Git 平台 | 原生 PR/Issue 看板 | 不采用：部署重，超出本地可视化范围 |

> 所有采用组件均为 MIT 许可。若后续引入任何第三方代码/资源，会在 README 的 Third-Party Notices 中标注名称、版本、来源链接与 license。

## 3. 视频知识点 → 页面功能映射

| 视频知识点 | 视频时间点 | 页面呈现 |
|---|---|---|
| Git=游戏存档、GitHub=云端网盘 | 02:00–03:50 | 顶部定位卡 + 存档点图标 |
| `.git` 仓库 / `.gitignore` 免存档名单 | 06:53–08:40 | 文件卡片区分"已接管 / 被忽略" |
| 四个格子：工作区→暂存区→提交历史→远端仓库 | 08:44–16:30 | 主视图：四段式流水线，文件卡片随操作流动 |
| 自然语言三句话：装 Git / 初始化 / 提交 | 11:55–12:15 | 左侧 AI 任务对话流："人话 → Git 动作"映射 |
| push / pull / clone | 15:20–17:49 | 本地↔远端方向箭头动画；克隆生成新本地仓库 |
| 回滚：未提交丢失、reset --hard、revert | 18:20–21:25 | 回滚对比模式：三种结果切换展示 + 丢失警告 |
| 分支 main、开分支、隔离 | 23:49–27:30 | 提交图分叉动画，主分支保持稳定 |
| 合并：fast-forward、合并点 M、冲突、rebase vs merge 同步 | 27:35–35:20 | 合并动画；冲突标记；rebase 改写历史 vs merge 生成同步点 C |
| worktree 多 AI 并行 | 35:50–39:40 | 多文件夹/多会话面板，各自分支、同时预览、合回主线 |
| PR 合并申请单（open/merged/closed、diff、评论） | 40:52–43:35 | PR 看板 + 红绿 diff + 审核状态流转 |
| Issue 任务单与四步闭环 | 43:37–47:30 | 任务大厅 + Issue 卡片 + PR 关联 `close #11` |
| 全流程复盘与课后作业 | 47:32–49:39 | "总览路线图"页签 + 操作口诀卡片 |

## 4. 页面信息架构（单页应用）

1. **顶栏**：模式切换（`剧本演示` / `真实仓库`）、当前仓库与分支、回放控制（播放/暂停/上一步/下一步/重置）。
2. **左侧 · AI 任务流**：每轮自然语言指令卡片 → 标注对应 Git 动作、目标文件、影响的格子。
3. **中部 · 四格子流水线**：工作区 → 暂存区 → 提交历史 → 远端仓库；文件卡片动画流转；未提交改动高亮。
4. **右侧 · 提交历史分支图**：DAG 节点（提交 / 合并点 M / 同步点 C / 分支标签）；点击节点看快照；对比 reset 折线与 revert 新增点。
5. **底部 · 任务流程时间线**：每步一个节点，可拖动 scrubber 回放任意一步的完整页面状态。
6. **扩展面板**：Worktree 多文件夹视图；Issue/PR 看板（状态、评论、diff、`close #11` 关联）。
7. **总览页签**：11 幕路线图 + 复盘口诀（对应视频 47:32 之后）。

## 5. 核心设计

### 5.1 状态模型

```text
RepoState {
  workspace: File[]          // 工作区（含未提交改动标记）
  staging: File[]            // 暂存区
  commits: CommitNode[]      // DAG：id/parents/message/branch/refs/snapshot
  branches: { main, ui, ... }// 分支指针
  head: branch               // 当前所在分支
  remote: { main, ... }      // 远端仓库
  worktrees: Worktree[]      // 每个文件夹对应分支
  issues: Issue[]            // 任务单
  prs: PullRequest[]         // 合并申请单
}
```

- **事件溯源**：每个操作记录 `{ 自然语言, gitAction, before, after, 说明 }`，回放/上一步/下一步基于快照，保证与真实 Git 语义一致。
- **演示引擎**：纯前端状态机 + 内置剧本（黄金矿工项目），覆盖 11 幕，离线可用。
- **真实仓库适配器**：本地 Node 服务通过 simple-git 调系统 `git`，读取 status/log/branch/worktree/reflog 生成同一份 `RepoState`，前端复用同一套视图。

### 5.2 剧本 11 幕

1. 初始化仓库（`.git` / `.gitignore` 出现）
2. 黄金矿工 v1 亮色 → 首次提交
3. 改暗色 → 再次提交
4. 改手绘风+首页（不提交）→ 回滚演示：直接丢弃 vs `reset --hard` vs `revert`
5. 主分支升级 → 新开 `UI` 分支做 3D+赛博朋克
6. 同事加入协作者，在 `main` 开分支做"矿工任务"
7. 合并：fast-forward（主线未动）vs 合并点 M（两边分叉）
8. 冲突演示（同一按钮"立即游玩" vs "开始淘金"）→ AI 处理 + 人工裁决
9. 勤同步：rebase 变基（改写历史）vs merge 同步（生成点 C）
10. worktree：两个 AI 同时做"宝藏图鉴"与"个人主页"，各自文件夹/分支/预览
11. Issue 开单 → 评论区对齐 → PR 提交（`close #11`）→ 审核合并关闭

### 5.3 真实仓库模式（安全边界）

- 默认**只读**：展示分支、提交图、工作区/暂存区状态、worktree、reflog。
- 写操作（commit/branch/checkout/merge/rebase/revert/reset/worktree）仅允许：
  1. 内置**沙盒仓库**（工作区下 `.sandbox/` 临时库），或
  2. 用户明确选择并二次确认的真实仓库。
- 拒绝把用户主目录、系统目录、工作区根目录作为操作目标。
- 测试只用临时仓库，测后清理，**不触碰用户真实项目**。

## 6. 目录结构规划

```text
git-visualizer/
  package.json / vite.config.ts / tsconfig.json
  index.html
  src/
    main.tsx / App.tsx
    components/
      TopBar.tsx  TaskFlowPanel.tsx  FourZones.tsx  CommitGraph.tsx
      Timeline.tsx  WorktreePanel.tsx  IssuePrBoard.tsx  DiffViewer.tsx
    engine/
      types.ts  simulate.ts  script.ts  realRepoAdapter.ts
    styles/
  server/
    server.mjs        # 静态服务 + /api/repo/*
    gitOps.mjs        # simple-git 封装 + 路径安全校验
  scripts/
    verify.mjs        # 沙盒真实 git 对照验证
  evidence/           # 验证日志与截图
  README.md           # 运行说明 + Third-Party Notices
```

## 7. 分阶段实施（一次交付全流程，按模块推进）

| 阶段 | 内容 | 产出 |
|---|---|---|
| **M0 脚手架** | Vite+React+TS 工程、静态服务、`RepoState` 与事件日志、React Flow 画布基础 | 可运行空页面 |
| **M1 核心（剧本 1–4 幕）** | 四格子流水线、AI 任务流、提交图、时间线回放、提交/push/回滚对比 | 单人版本管理与回滚可回放 |
| **M2 分支协作（剧本 5–9 幕）** | 分支分叉/合并动画、fast-forward、合并点 M、冲突、rebase vs merge 同步 | 分支合并全流程可视化 |
| **M3 并行与审核（剧本 10–11 幕）** | Worktree 面板、Issue/PR 看板、diff、状态流转、`close #11` 关联 | 多 AI 并行 + PR/Issue 闭环 |
| **M4 真实仓库 + 验收** | simple-git 适配器（只读 + 沙盒写）、验证脚本、浏览器验收截图、README | 可接自己的真实仓库，证据齐全 |

## 8. 验收标准（每项附可复核证据）

1. **剧本完整**：打开页面可播放 11 幕，任一步可前进/后退/重置；状态与 Git 真实语义一致。
2. **回滚对比**：未提交改动被丢弃有明确警告；`reset --hard` 折线清后续、`revert` 新增节点保留历史，可交互查看。
3. **真实仓库只读**：选定本机 Git 仓库，页面显示的分支/提交图/状态与 `git log --graph`、`git status` 输出逐项一致（脚本自动比对并保存日志到 `evidence/`）。
4. **沙盒写操作**：临时仓库执行 commit/branch/merge/revert/reset/worktree 后，页面状态与 `git status` / `git log` 一致；测后清理临时库。
5. **浏览器实测**：用浏览器自动化打开页面，验证 11 幕可播放、按钮交互与关键视觉状态，并保存截图。
6. **资源约束**：无网络请求、无密钥、无 GPU 依赖；`npm run dev` 本机可跑。

## 9. 边界与风险

- 分支图布局优先支持线性/单分叉/菱形合并，超复杂历史降级为列表视图。
- 冲突解决演示为规则驱动；真实仓库模式只识别并提示冲突，不替用户做功能取舍。
- PR/Issue 为本地模拟数据，不连接 GitHub 账号（后续可选接入 `gh` CLI）。
- 首次构建需 `npm install` 安装上述 MIT 依赖，体积可控；不引入后端数据库。
