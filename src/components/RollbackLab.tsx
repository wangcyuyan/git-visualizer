import { useState } from 'react';
import type { LabOption, SyncOption } from '../engine/types';
import { branchColor } from '../ui';
import { CommitGraph } from './CommitGraph';

interface Props {
  rollbackLab: LabOption[];
  syncLab: SyncOption[];
}

export function RollbackLab({ rollbackLab, syncLab }: Props) {
  const [rollbackId, setRollbackId] = useState(
    rollbackLab.find((o) => o.safe)?.id ?? rollbackLab[0]?.id ?? '',
  );
  const [syncId, setSyncId] = useState(
    syncLab.find((o) => o.recommended)?.id ?? syncLab[0]?.id ?? '',
  );
  const rollback = rollbackLab.find((o) => o.id === rollbackId) ?? rollbackLab[0];
  const sync = syncLab.find((o) => o.id === syncId) ?? syncLab[0];

  return (
    <div className="lab">
      <section className="lab-section">
        <div className="lab-title">
          回滚实验室 <span>同一个起点：c1 亮色 → c2 暗色 → c3 手绘风</span>
        </div>
        <div className="lab-options">
          {rollbackLab.map((o) => (
            <button
              key={o.id}
              type="button"
              className={`lab-option ${o.id === rollback?.id ? 'is-active' : ''} ${o.safe ? 'is-safe' : 'is-risk'}`}
              onClick={() => setRollbackId(o.id)}
            >
              <div className="lab-option-head">
                <span className="lab-option-title">{o.title}</span>
                <span className={`lab-flag ${o.safe ? 'safe' : 'risk'}`}>{o.safe ? '更安全 · AI 默认' : '有风险'}</span>
              </div>
              <code className="lab-cmd">{o.command}</code>
              <div className="lab-result">{o.result}</div>
              {o.warning && <div className="lab-warning">{o.warning}</div>}
            </button>
          ))}
        </div>
        {rollback && (
          <>
            <div className="lab-graph-head">
              <span>结果：</span>
              <span className="lab-chip">当前分支 {rollback.state.head}</span>
              <span className="lab-chip">提交数 {rollback.state.commits.length}</span>
              <span className="lab-chip">
                历史链 {rollback.state.commits.map((c) => c.id).join(' → ')}
              </span>
              <span className="lab-chip">
                工作区{' '}
                {rollback.state.workspace.filter((f) => f.status !== 'clean' && f.status !== 'ignored').length === 0
                  ? '干净'
                  : '有改动'}
              </span>
            </div>
            <div className="lab-graph">
              <CommitGraph state={rollback.state} compact />
            </div>
          </>
        )}
      </section>

      <section className="lab-section">
        <div className="lab-title">
          同步对比 <span>长期分支勤同步：merge 合并 vs rebase 变基</span>
        </div>
        <div className="lab-options two">
          {syncLab.map((o) => (
            <button
              key={o.id}
              type="button"
              className={`lab-option ${o.id === sync?.id ? 'is-active' : ''} ${o.recommended ? 'is-safe' : 'is-risk'}`}
              onClick={() => setSyncId(o.id)}
            >
              <div className="lab-option-head">
                <span className="lab-option-title">{o.title}</span>
                <span className={`lab-flag ${o.recommended ? 'safe' : 'risk'}`}>
                  {o.recommended ? 'AI 默认 · 推荐' : '改写历史'}
                </span>
              </div>
              <code className="lab-cmd">{o.command}</code>
              <div className="lab-result">{o.result}</div>
            </button>
          ))}
        </div>
        {sync && (
          <>
            <div className="lab-graph-head">
              <span>结果：</span>
              <span className="lab-chip">当前分支 {sync.state.head}</span>
              <span className="lab-chip">提交数 {sync.state.commits.length}</span>
              {Object.entries(sync.state.branches).map(([name, id]) => (
                <span key={name} className="lab-chip" style={{ color: branchColor(name) }}>
                  {name} → {id}
                </span>
              ))}
            </div>
            <div className="lab-graph">
              <CommitGraph state={sync.state} compact />
            </div>
          </>
        )}
      </section>
    </div>
  );
}
