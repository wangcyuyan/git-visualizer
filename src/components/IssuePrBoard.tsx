import ReactDiffViewer, { DiffMethod } from 'react-diff-viewer-continued';
import type { Issue, PullRequest, RepoState } from '../engine/types';

function IssueCard({ issue }: { issue: Issue }) {
  return (
    <article className={`issue-card st-${issue.status}`}>
      <div className="issue-head">
        <span className="issue-number">#{issue.id}</span>
        <span className="issue-title">{issue.title}</span>
        <span className={`status-pill issue-${issue.status}`}>{issue.status === 'open' ? 'open · 待办' : 'closed · 已完成'}</span>
      </div>
      <div className="issue-labels">
        {issue.labels.map((l) => (
          <span key={l} className="label-pill">
            {l}
          </span>
        ))}
        <span className="issue-author">由 {issue.author} 创建</span>
      </div>
      <div className="issue-body">{issue.body}</div>
      {issue.comments.length > 0 && (
        <div className="issue-comments">
          {issue.comments.map((c, i) => (
            <div key={i} className="comment">
              <span className="comment-author">{c.author}</span>
              <span className="comment-time">{c.time}</span>
              <div className="comment-text">{c.text}</div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

function PrCard({ pr }: { pr: PullRequest }) {
  const statusText =
    pr.status === 'open' ? 'open · 待审核' : pr.status === 'merged' ? 'merged · 已合并' : 'closed · 已关闭';
  return (
    <article className={`pr-card st-${pr.status}`}>
      <div className="pr-head">
        <span className="issue-number">#{pr.id}</span>
        <span className="pr-title">{pr.title}</span>
        <span className={`status-pill pr-${pr.status}`}>{statusText}</span>
      </div>
      <div className="pr-meta">
        <span className="branch-tag pr-branch">{pr.branch}</span>
        <span className="pr-arrow">→</span>
        <span className="branch-tag ref-main">{pr.base}</span>
        {pr.issueId && <span className="pr-issue-link">close #{pr.issueId}</span>}
      </div>
      <div className="pr-desc">{pr.description}</div>
      {pr.files.map((f) => (
        <div key={f.path} className="pr-file">
          <div className="pr-file-head">
            <code>{f.path}</code>
            <span className="diff-stat">
              <b>+{f.additions}</b>
              <i>-{f.deletions}</i>
            </span>
          </div>
          <div className="diff-box">
            <ReactDiffViewer
              oldValue={f.oldCode}
              newValue={f.newCode}
              splitView={false}
              useDarkTheme
              hideLineNumbers={false}
              compareMethod={DiffMethod.LINES}
            />
          </div>
        </div>
      ))}
      {pr.comments.length > 0 && (
        <div className="pr-comments">
          {pr.comments.map((c, i) => (
            <div key={i} className={`comment ${c.kind === 'review' ? 'is-review' : ''}`}>
              <span className="comment-author">{c.author}</span>
              {c.kind === 'review' && <span className="review-pill">审核意见</span>}
              <div className="comment-text">{c.text}</div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export function IssuePrBoard({ state }: { state: RepoState }) {
  if (state.issues.length === 0 && state.prs.length === 0) {
    return (
      <div className="tab-empty">
        <div className="tab-empty-title">还没有 Issue / PR</div>
        <p>
          Issue 是任务单 / 待办池，PR 是合并申请单。到了第 10 幕，会走完「开单 → 对齐 → 开发 → 审核 → 合并关闭」的完整闭环。
        </p>
      </div>
    );
  }
  return (
    <div className="board">
      {state.issues.length > 0 && (
        <section className="board-section">
          <div className="board-title">
            Issue <span>任务单 · 待办池</span>
          </div>
          {state.issues.map((issue) => (
            <IssueCard key={issue.id} issue={issue} />
          ))}
        </section>
      )}
      {state.prs.length > 0 && (
        <section className="board-section">
          <div className="board-title">
            Pull Request <span>合并申请单 · 审核台</span>
          </div>
          {state.prs.map((pr) => (
            <PrCard key={pr.id} pr={pr} />
          ))}
        </section>
      )}
    </div>
  );
}
