import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildDemo } from './engine/script';
import { EMPTY_STATE, type RealRepoData } from './engine/types';
import { TopBar } from './components/TopBar';
import { TaskFlowPanel } from './components/TaskFlowPanel';
import { StepDetail } from './components/StepDetail';
import { FourZones } from './components/FourZones';
import { CommitGraph } from './components/CommitGraph';
import { Timeline } from './components/Timeline';
import { WorktreePanel } from './components/WorktreePanel';
import { IssuePrBoard } from './components/IssuePrBoard';
import { RollbackLab } from './components/RollbackLab';
import { branchColor } from './ui';

type RightTab = 'graph' | 'worktree' | 'issuepr' | 'lab';

function initialRepoParam(): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('repo') ?? '';
}

function storedRepoPath(): string {
  try {
    return localStorage.getItem('gitviz.realPath') ?? '';
  } catch {
    return '';
  }
}

function initialStepIndex(): number {
  if (typeof window === 'undefined') return 0;
  const raw = Number(new URLSearchParams(window.location.search).get('step'));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) - 1 : 0;
}

function initialTab(): RightTab {
  if (typeof window === 'undefined') return 'graph';
  const t = new URLSearchParams(window.location.search).get('tab');
  if (t === 'worktree' || t === 'issuepr' || t === 'lab') return t;
  return 'graph';
}

export default function App() {
  const demo = useMemo(() => buildDemo(), []);
  const [mode, setMode] = useState<'demo' | 'real'>(() => (initialRepoParam() ? 'real' : 'demo'));
  const [stepIndex, setStepIndex] = useState(initialStepIndex);
  const [playing, setPlaying] = useState(false);
  const [rightTab, setRightTab] = useState<RightTab>(initialTab);

  const [realPath, setRealPath] = useState(() => initialRepoParam() || storedRepoPath());
  const [realData, setRealData] = useState<RealRepoData | null>(null);
  const [realLoading, setRealLoading] = useState(false);
  const [realError, setRealError] = useState('');
  const [apiAvailable, setApiAvailable] = useState<boolean | null>(null);

  const total = demo.steps.length;
  const safeIndex = Math.max(0, Math.min(total - 1, stepIndex));
  const step = demo.steps[safeIndex];

  const loadReal = useCallback(async (rawPath: string) => {
    const p = rawPath.trim();
    if (!p) {
      setRealError('请输入本机 Git 仓库的绝对路径');
      return;
    }
    setRealLoading(true);
    setRealError('');
    setRealData(null);
    try {
      const res = await fetch(`/api/repo?path=${encodeURIComponent(p)}`);
      const text = await res.text();
      let data: (Partial<RealRepoData> & { error?: string }) | null = null;
      try {
        data = JSON.parse(text) as Partial<RealRepoData> & { error?: string };
      } catch {
        data = null;
      }
      if (!data) {
        throw new Error(
          '当前页面没有可用的本地 API 服务：真实仓库只读模式请在本地运行 npm run dev 或 npm run start 后访问 http://127.0.0.1:5173 使用。',
        );
      }
      if (!res.ok || data.error) throw new Error(data.error || '读取仓库失败');
      setRealData(data as RealRepoData);
      setRightTab('graph');
      try {
        localStorage.setItem('gitviz.realPath', p);
      } catch {
        /* ignore */
      }
    } catch (e) {
      setRealData(null);
      const msg = e instanceof Error ? e.message : String(e);
      if (/NetworkError|Failed to fetch|fetch failed|Load failed|Network request failed/i.test(msg)) {
        setRealError(
          '无法连接本地 API 服务（127.0.0.1:8787）。请双击 start.bat，或运行 npm run dev 启动完整服务后，再点击「加载」。',
        );
      } else {
        setRealError(msg);
      }
    } finally {
      setRealLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/health', { cache: 'no-store' })
      .then(async (res) => {
        const text = await res.text();
        let data: { ok?: boolean } | null = null;
        try {
          data = JSON.parse(text) as { ok?: boolean };
        } catch {
          data = null;
        }
        if (!cancelled) setApiAvailable(Boolean(res.ok && data?.ok));
      })
      .catch(() => {
        if (!cancelled) setApiAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const p = initialRepoParam();
    if (p) void loadReal(p);
  }, [loadReal]);

  useEffect(() => {
    if (!playing || mode !== 'demo') return;
    const timer = window.setInterval(() => {
      setStepIndex((i) => {
        if (i >= total - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 2300);
    return () => window.clearInterval(timer);
  }, [playing, mode, total]);

  const jumpTo = useCallback((i: number) => {
    setPlaying(false);
    setStepIndex(Math.max(0, Math.min(total - 1, i)));
  }, [total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (mode !== 'demo') return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        setStepIndex((i) => Math.min(total - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        setStepIndex((i) => Math.max(0, i - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, total]);

  const switchMode = (next: 'demo' | 'real') => {
    setMode(next);
    setPlaying(false);
    if (next === 'real') {
      setRightTab((t) => (t === 'lab' ? 'graph' : t));
      if (apiAvailable !== false && realPath && !realData && !realLoading) {
        void loadReal(realPath);
      }
    }
  };

  const realState = realData ?? EMPTY_STATE;
  const effectiveTab: RightTab = mode === 'real' && rightTab === 'lab' ? 'graph' : rightTab;

  return (
    <div className="app">
      <TopBar
        mode={mode}
        onModeChange={switchMode}
        stepIndex={safeIndex}
        totalSteps={total}
        playing={playing}
        onPrev={() => jumpTo(safeIndex - 1)}
        onNext={() => jumpTo(safeIndex + 1)}
        onTogglePlay={() => setPlaying((p) => !p)}
        onReset={() => {
          setPlaying(false);
          setStepIndex(0);
        }}
      />

      {mode === 'demo' ? (
        <>
          <main className="workspace">
            <TaskFlowPanel steps={demo.steps} currentIndex={safeIndex} onSelect={jumpTo} />

            <section className="center">
              <StepDetail step={step} index={safeIndex} total={total} />
              <FourZones state={step.state} highlight={step.highlight} gitActions={step.gitActions} />
            </section>

            <aside className="right-panel">
              <div className="tabs" role="tablist">
                <button type="button" className={rightTab === 'graph' ? 'is-active' : ''} onClick={() => setRightTab('graph')}>
                  提交分支图
                </button>
                <button type="button" className={rightTab === 'worktree' ? 'is-active' : ''} onClick={() => setRightTab('worktree')}>
                  Worktree
                  {step.state.worktrees.length > 0 && <span className="tab-badge">{step.state.worktrees.length}</span>}
                </button>
                <button type="button" className={rightTab === 'issuepr' ? 'is-active' : ''} onClick={() => setRightTab('issuepr')}>
                  Issue/PR
                  {step.state.issues.length + step.state.prs.length > 0 && (
                    <span className="tab-badge">{step.state.issues.length + step.state.prs.length}</span>
                  )}
                </button>
                <button type="button" className={rightTab === 'lab' ? 'is-active' : ''} onClick={() => setRightTab('lab')}>
                  回滚实验室
                </button>
              </div>
              <div className="tab-body">
                {rightTab === 'graph' && <CommitGraph state={step.state} />}
                {rightTab === 'worktree' && <WorktreePanel state={step.state} />}
                {rightTab === 'issuepr' && <IssuePrBoard state={step.state} />}
                {rightTab === 'lab' && <RollbackLab rollbackLab={demo.rollbackLab} syncLab={demo.syncLab} />}
              </div>
            </aside>
          </main>
          <Timeline steps={demo.steps} currentIndex={safeIndex} onSelect={jumpTo} />
        </>
      ) : (
        <main className="workspace">
          <aside className="taskflow real-side">
            <div className="panel-head">
              <div>
                <div className="panel-title">真实仓库</div>
                <div className="panel-sub">只读读取 · 不会修改你的仓库</div>
              </div>
              <span className="panel-count">只读</span>
            </div>
            {apiAvailable === false ? (
              <div className="real-offline-note">
                当前为<strong>在线静态演示</strong>，无法读取你电脑上的 Git 仓库。真实仓库只读模式请在本地运行{' '}
                <code>npm run dev</code> 或 <code>npm run start</code> 后访问 <code>http://127.0.0.1:5173</code> 使用。
              </div>
            ) : (
              <div className="real-form">
                <label htmlFor="repo-path">本机 Git 仓库绝对路径</label>
                <div className="real-input-row">
                  <input
                    id="repo-path"
                    value={realPath}
                    placeholder="例如 D:\\my-project（包含 .git 的项目根目录）"
                    onChange={(e) => setRealPath(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void loadReal(realPath);
                    }}
                  />
                  <button type="button" className="primary-btn" disabled={realLoading} onClick={() => void loadReal(realPath)}>
                    {realLoading ? '读取中…' : '加载'}
                  </button>
                </div>
                {realError && <div className="real-error">{realError}</div>}
                <p className="real-hint">
                  请填写包含 <code>.git</code> 的项目根目录（不是 Git 安装目录，例如不要填 <code>D:\Git</code>）。后端只执行读取类 git
                  命令（status / log / branch / worktree），不会执行 commit、push、reset 等写操作。
                </p>
              </div>
            )}

            {realData && (
              <div className="real-info">
                <div className="real-info-row">
                  <span>仓库</span>
                  <b>{realData.repoName}</b>
                </div>
                <div className="real-info-row">
                  <span>路径</span>
                  <code title={realData.repoPath}>{realData.repoPath}</code>
                </div>
                <div className="real-info-row">
                  <span>当前分支</span>
                  <b style={{ color: branchColor(realData.head) }}>{realData.head}</b>
                </div>
                <div className="real-info-row">
                  <span>提交数（最多 150）</span>
                  <b>{realData.commits.length}</b>
                </div>
                <div className="real-info-row">
                  <span>本地分支</span>
                  <b>{Object.keys(realData.branches).length}</b>
                </div>
                <div className="real-info-row">
                  <span>worktree</span>
                  <b>{realData.worktrees.length}</b>
                </div>
              </div>
            )}
          </aside>

          <section className="center">
            {realData ? (
              <>
                <section className="step-detail">
                  <div className="step-detail-top">
                    <div className="step-act-pill" style={{ borderColor: '#38bdf866', color: '#38bdf8' }}>
                      真实仓库 · 只读
                    </div>
                    <h1 className="step-title">{realData.repoName}</h1>
                    <span className="step-index">{realData.repoPath}</span>
                  </div>
                  <p className="step-explain">
                    以下状态来自本机 git 的真实输出：工作区 / 暂存区来自 <code>git status</code>，提交历史来自{' '}
                    <code>git log --all</code>，分支来自 <code>git branch</code>，worktree 来自{' '}
                    <code>git worktree list</code>。
                  </p>
                </section>
                <FourZones state={realData} />
              </>
            ) : apiAvailable === false ? (
              <div className="real-welcome">
                <h2>在线演示版不读取本机仓库</h2>
                <p>
                  当前页面是部署到站点的静态演示版，只能体验 11 幕剧本、分支图、Worktree、Issue/PR 与回滚实验室。真实仓库只读模式需要调用本机
                  API 服务，请在本地项目目录运行 <code>npm run dev</code> 或 <code>npm run start</code> 后使用。
                </p>
                <ul>
                  <li>切回「剧本演示」即可查看完整 37 步演示与全部交互。</li>
                  <li>本地运行时输入任意 Git 仓库绝对路径，即可只读查看真实状态。</li>
                </ul>
              </div>
            ) : (
              <div className="real-welcome">
                <h2>读取你的真实 Git 仓库</h2>
                <p>在左侧输入本机任意一个 Git 仓库的绝对路径，点击「加载」即可看到真实的工作区、暂存区、提交分支图与 worktree。</p>
                <ul>
                  <li>只读模式：不会提交、不会推送、不会回滚，不会修改你的项目。</li>
                  <li>提交图最多读取最近 150 个提交，适合查看自己的项目。</li>
                  <li>Issue/PR 为演示模式里的本地模拟看板，真实仓库模式不连接 GitHub 账号。</li>
                </ul>
              </div>
            )}
          </section>

          <aside className="right-panel">
            <div className="tabs" role="tablist">
              <button type="button" className={effectiveTab === 'graph' ? 'is-active' : ''} onClick={() => setRightTab('graph')}>
                提交分支图
              </button>
              <button type="button" className={effectiveTab === 'worktree' ? 'is-active' : ''} onClick={() => setRightTab('worktree')}>
                Worktree
                {realData && realData.worktrees.length > 0 && <span className="tab-badge">{realData.worktrees.length}</span>}
              </button>
              <button type="button" className={effectiveTab === 'issuepr' ? 'is-active' : ''} onClick={() => setRightTab('issuepr')}>
                Issue/PR
              </button>
            </div>
            <div className="tab-body">
              {effectiveTab === 'graph' &&
                (realData ? (
                  <CommitGraph state={realData} />
                ) : (
                  <div className="tab-empty">
                    <div className="tab-empty-title">等待加载仓库</div>
                    <p>加载成功后，这里会显示真实的提交历史分支图。</p>
                  </div>
                ))}
              {effectiveTab === 'worktree' &&
                (realData ? (
                  <WorktreePanel state={realData} />
                ) : (
                  <div className="tab-empty">
                    <div className="tab-empty-title">等待加载仓库</div>
                    <p>加载成功后，这里会显示真实仓库的 worktree 列表。</p>
                  </div>
                ))}
              {effectiveTab === 'issuepr' && (
                <div className="tab-empty">
                  <div className="tab-empty-title">真实仓库模式不读取 Issue/PR</div>
                  <p>这里是只读的本地 Git 视图；Issue/PR 协作闭环在「剧本演示」第 10 幕中展示。</p>
                </div>
              )}
            </div>
          </aside>
        </main>
      )}
    </div>
  );
}
