import type { ConflictInfo, DemoStep, FileItem, RepoState } from '../engine/types';
import { branchColor } from '../ui';

interface Props {
  state: RepoState;
  highlight?: DemoStep['highlight'];
  gitActions?: string[];
}

function FileChip({ file }: { file: FileItem }) {
  return (
    <div className={`file-chip st-${file.status}`} title={`${file.path}${file.note ? ` · ${file.note}` : ''}`}>
      <span className="file-dot" />
      <span className="file-name">{file.path}</span>
      {file.note && <span className="file-note">{file.note}</span>}
    </div>
  );
}

function firstDiffLine(a: string, b: string): { ours: string; theirs: string } {
  const al = a.split('\n');
  const bl = b.split('\n');
  const len = Math.max(al.length, bl.length);
  for (let i = 0; i < len; i += 1) {
    if ((al[i] ?? '') !== (bl[i] ?? '')) {
      return { ours: (al[i] ?? '（无）').trim(), theirs: (bl[i] ?? '（无）').trim() };
    }
  }
  return { ours: a.trim(), theirs: b.trim() };
}

function ConflictBanner({ conflicts }: { conflicts: ConflictInfo[] }) {
  return (
    <div className="conflict-banner">
      {conflicts.map((c) => {
        const lines = firstDiffLine(c.ours, c.theirs);
        return (
          <div key={c.path} className="conflict-item">
            <div className="conflict-title">冲突：{c.path}</div>
            <div className="conflict-line conflict-ours">
              <span>main（当前）</span>
              <code>{lines.ours}</code>
            </div>
            <div className="conflict-line conflict-theirs">
              <span>对方分支</span>
              <code>{lines.theirs}</code>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ZoneArrow({ label, active }: { label: string; active: boolean }) {
  return (
    <div className={`zone-arrow ${active ? 'is-active' : ''}`}>
      <span className="zone-arrow-label">{label}</span>
      <div className="zone-arrow-line">
        <span className="zone-arrow-head" />
      </div>
    </div>
  );
}

export function FourZones({ state, highlight, gitActions = [] }: Props) {
  const zone = highlight?.zone;
  const actionsText = gitActions.join(' ');
  const addActive = /git add|\badd\b|暂存/.test(actionsText);
  const commitActive = /git commit|commit/.test(actionsText);
  const pushActive = /git push|gh repo create|push/.test(actionsText);

  const remoteSet = new Set(state.remote.commits);
  const headCommitId = state.branches[state.head];
  const commitMap = new Map(state.commits.map((c) => [c.id, c]));
  let ahead = 0;
  {
    const seen = new Set<string>();
    const stack = headCommitId ? [headCommitId] : [];
    while (stack.length) {
      const id = stack.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      if (!remoteSet.has(id)) ahead += 1;
      for (const p of commitMap.get(id)?.parents ?? []) stack.push(p);
    }
  }
  const headPushed = headCommitId ? remoteSet.has(headCommitId) : false;

  const recentCommits = [...state.commits].slice(-4).reverse();
  const remoteBranches = Object.entries(state.remote.branches);
  const headTree = headCommitId ? commitMap.get(headCommitId) : undefined;

  return (
    <div className="four-zones">
      {/* 1. 工作区 */}
      <section className={`zone zone-workspace ${zone === 'workspace' ? 'is-highlight' : ''}`}>
        <header className="zone-head">
          <span className="zone-index">1</span>
          <div>
            <div className="zone-title">工作区</div>
            <div className="zone-sub">你正在编辑的文件夹</div>
          </div>
        </header>
        <div className="zone-body">
          <div className="file-list">
            {state.workspace.map((f) => (
              <FileChip key={`${f.path}-${f.status}`} file={f} />
            ))}
          </div>
          {state.conflicts.length > 0 && <ConflictBanner conflicts={state.conflicts} />}
          {state.workspace.length === 0 && <div className="zone-empty">文件夹为空</div>}
        </div>
      </section>

      <ZoneArrow label="git add" active={addActive} />

      {/* 2. 暂存区 */}
      <section className={`zone zone-staging ${zone === 'staging' ? 'is-highlight' : ''}`}>
        <header className="zone-head">
          <span className="zone-index">2</span>
          <div>
            <div className="zone-title">暂存区</div>
            <div className="zone-sub">打包台 · 准备提交</div>
          </div>
        </header>
        <div className="zone-body">
          {state.staging.length > 0 ? (
            <div className="file-list">
              {state.staging.map((f) => (
                <FileChip key={f.path} file={f} />
              ))}
            </div>
          ) : (
            <div className="zone-empty">空 · 还没有暂存的改动</div>
          )}
        </div>
      </section>

      <ZoneArrow label="git commit" active={commitActive} />

      {/* 3. 提交历史 */}
      <section className={`zone zone-history ${zone === 'history' ? 'is-highlight' : ''}`}>
        <header className="zone-head">
          <span className="zone-index">3</span>
          <div>
            <div className="zone-title">
              提交历史 <span className="repo-badge">.git 仓库</span>
            </div>
            <div className="zone-sub">
              本地存档 · 当前分支
              <span className="branch-tag" style={{ borderColor: branchColor(state.head), color: branchColor(state.head) }}>
                {state.head}
              </span>
            </div>
          </div>
        </header>
        <div className="zone-body">
          <div className="zone-stat">
            共 <b>{state.commits.length}</b> 个提交
            {headTree && (
              <span className="zone-stat-sub">
                HEAD → {headTree.id}
              </span>
            )}
          </div>
          <div className="commit-mini-list">
            {recentCommits.map((c) => (
              <div
                key={c.id}
                className={`commit-mini ${highlight?.commitId === c.id ? 'is-target' : ''} kind-${c.kind}`}
              >
                <span className="commit-mini-id">{c.id}</span>
                <span className="commit-mini-msg" title={c.message}>
                  {c.message}
                </span>
                {c.refs.map((r) => (
                  <span
                    key={r}
                    className="mini-ref"
                    style={{ background: `${branchColor(r)}22`, color: branchColor(r) }}
                  >
                    {r}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <ZoneArrow label="git push" active={pushActive} />

      {/* 4. 远端仓库 */}
      <section className={`zone zone-remote ${zone === 'remote' ? 'is-highlight' : ''}`}>
        <header className="zone-head">
          <span className="zone-index">4</span>
          <div>
            <div className="zone-title">
              远端仓库 <span className="repo-badge remote-badge">GitHub 私有</span>
            </div>
            <div className="zone-sub">云端备份 · 在线协作</div>
          </div>
        </header>
        <div className="zone-body">
          {remoteBranches.length > 0 ? (
            <>
              <div className="remote-branches">
                {remoteBranches.map(([name, id]) => (
                  <div key={name} className="remote-branch">
                    <span className="branch-tag" style={{ borderColor: branchColor(name), color: branchColor(name) }}>
                      {name}
                    </span>
                    <span className="remote-id">{id}</span>
                  </div>
                ))}
              </div>
              <div className="zone-stat">
                已推送 <b>{state.remote.commits.length}</b> 个提交
              </div>
            </>
          ) : (
            <div className="zone-empty">尚未推送 · 本地项目还没上云</div>
          )}
          {remoteBranches.length > 0 &&
            (ahead > 0 ? (
              <div className="ahead-pill warn">当前分支 {state.head} 领先云端 {ahead} 个提交（未 push）</div>
            ) : headPushed ? (
              <div className="ahead-pill ok">当前分支 {state.head} 已与云端同步</div>
            ) : null)}
        </div>
      </section>
    </div>
  );
}
