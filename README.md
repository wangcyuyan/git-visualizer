# Git 可视化 · AI 时代版本管理

把 Git 的版本管理过程做成一个可看、可点、可回放的交互页面。

**在线体验：** https://wangcyuyan.github.io/git-visualizer/

![第 12 步 · 分支图](evidence/02-demo-step12-branch.png)

## 功能

- **11 幕 37 步剧本**：从 `git init` 到 Issue/PR 合并关闭，完整覆盖视频知识点。
- **四格子流水线**：工作区 → 暂存区 → 提交历史 → 远端仓库，文件状态实时流转。
- **提交分支图**：基于 React Flow 的提交 DAG，展示分支、合并点、同步点、回滚提交与 HEAD。
- **回滚实验室**：对比丢弃未提交改动、`reset --hard`、`revert`，以及 `merge` 同步 vs `rebase` 变基。
- **Worktree 并行**：多个文件夹 / 多个 AI 会话同时开发，最后合回主分支。
- **Issue / PR 看板**：任务单、评论区、红绿 diff、审核合并与 `close #11` 闭环。
- **真实仓库只读模式**：本地运行时输入本机 Git 仓库绝对路径，查看工作区、暂存区、分支图和 worktree，不修改原仓库。

## 在线体验

打开 https://wangcyuyan.github.io/git-visualizer/ 即可使用，无需安装。

在线版是纯前端静态站点，支持全部剧本演示、分支图、Worktree、Issue/PR 和回滚实验室；**不读取本机 Git 仓库**，真实仓库模式需要在本地运行。

## 本地运行

环境要求：Node.js 20 或更高版本、本机已安装 Git。

### Windows 一键启动

双击项目根目录的 `start.bat`，首次会自动安装依赖并打开浏览器。

### 命令行启动

```bash
npm install
npm run dev
```

打开 http://127.0.0.1:5173/

### 生产模式

```bash
npm run build
npm run start
```

打开 http://127.0.0.1:8787/

### macOS / Linux

```bash
./start.sh
```

或执行 `npm install && npm run dev`。

## 真实仓库模式

1. 在页面顶栏切换到「真实仓库」。
2. 输入本机 Git 仓库的绝对路径（例如 `D:\my-project`），点击「加载」。
3. 后端只执行读取类 Git 命令，不提供写操作接口，不会修改你的仓库。

## URL 参数

- `?step=12`：直接打开第 12 步（共 37 步）
- `?tab=graph | worktree | issuepr | lab`：打开指定页签
- `?repo=D:\your-project`：直接进入真实仓库只读模式并加载该仓库

## 界面预览

![第 17 步 · 冲突合并](evidence/03-demo-step17-conflict.png)
![第 27 步 · Worktree 并行](evidence/04-demo-step27-worktree.png)
![第 35 步 · Issue/PR 看板](evidence/05-demo-step35-issuepr.png)

## 第三方组件与许可证

| 组件 | 版本 | License | 用途 |
| --- | --- | --- | --- |
| @xyflow/react（React Flow） | 13.1.0 | MIT | 提交分支图渲染与交互 |
| @dagrejs/dagre | 3.1.5 | MIT | 提交 DAG 自动布局 |
| react-diff-viewer-continued | 4.4.0 | MIT | PR 红绿 diff |
| simple-git | 4.3.0 | MIT | Node 端读取本机 Git |
| react / react-dom | 19.3.1 | MIT | 前端框架 |
| vite / @vitejs/plugin-react | 8.4.5 / 6.3.1 | MIT | 构建与开发服务 |
| typescript | 5.x | Apache-2.0 | 类型检查 |
| puppeteer-core（仅开发验证） | 26.3.0 | Apache-2.0 | 驱动本机 Chrome 做端到端测试 |
| Impeccable（仅开发期布局审计） | 4.13.16 | Apache-2.0 | 布局、可读性与对比度检测，未打包进站点 |

交互思路参考了 Learn Git Branching（MIT，https://github.com/pcottle/learnGitBranching），未直接拷贝其代码。

## License

[MIT](LICENSE)
