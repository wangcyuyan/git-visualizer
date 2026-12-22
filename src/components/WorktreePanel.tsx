import type { RepoState, Worktree } from '../engine/types';
import { branchColor } from '../ui';

const WT_STATUS: Record<Worktree['status'], string> = {
  idle: '空闲',
  working: '开发中',
  ready: '预览就绪',
  merged: '已合并 · 已删除',
};

function FolderIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
    </svg>
  );
}

export function WorktreePanel({ state }: { state: RepoState }) {
  if (state.worktrees.length === 0) {
    return (
      <div className="tab-empty">
        <div className="tab-empty-title">还没有 worktree</div>
        <p>
          分支隔离的是提交历史，worktree 隔离的是电脑上的工作区文件夹。到了第 9 幕，两个 AI 会各自在独立文件夹里同时开发。
        </p>
      </div>
    );
  }
  return (
    <div className="wt-list">
      <div className="wt-intro">
        每个 worktree 是电脑上的独立文件夹，各自站在一条分支上；底层共用同一套提交历史，所以多个 AI 可以同时开工、互不覆盖。
      </div>
      {state.worktrees.map((wt) => (
        <div key={wt.name} className={`wt-card st-${wt.status}`}>
          <div className="wt-head">
            <span className="wt-folder">
              <FolderIcon />
            </span>
            <div className="wt-titles">
              <div className="wt-path">{wt.path}</div>
              <div className="wt-ai">{wt.ai}</div>
            </div>
            <span className={`wt-status st-${wt.status}`}>{WT_STATUS[wt.status]}</span>
          </div>
          <div className="wt-meta">
            <span className="wt-label">分支</span>
            <span className="branch-tag" style={{ borderColor: branchColor(wt.branch), color: branchColor(wt.branch) }}>
              {wt.branch}
            </span>
            {wt.preview && (
              <span className="wt-preview" title="演示用预览地址">
                {wt.preview}
              </span>
            )}
          </div>
          <div className="wt-files">
            {wt.files.map((f) => (
              <span key={f} className="wt-file">
                {f}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
