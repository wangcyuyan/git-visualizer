import type { DemoStep } from '../engine/types';
import { actColor, branchColor } from '../ui';

interface Props {
  step: DemoStep;
  index: number;
  total: number;
}

export function StepDetail({ step, index, total }: Props) {
  const headCommit = step.state.branches[step.state.head];
  return (
    <section className="step-detail">
      <div className="step-detail-top">
        <div className="step-act-pill" style={{ borderColor: `${actColor(step.act)}66`, color: actColor(step.act) }}>
          第 {step.act} 幕 · {step.actTitle}
        </div>
        <h1 className="step-title">{step.title}</h1>
        <span className="step-index">
          STEP {index + 1} / {total}
        </span>
      </div>
      <p className="step-explain">{step.explanation}</p>
      {step.tip && (
        <div className="step-tip">
          <span className="step-tip-label">小贴士</span>
          <span>{step.tip}</span>
        </div>
      )}
      <div className="step-meta">
        <div className="step-actions">
          {step.gitActions.map((a) => (
            <code key={a}>{a}</code>
          ))}
        </div>
        <div className="step-badges">
          <span className="meta-badge">
            当前分支
            <b style={{ color: branchColor(step.state.head) }}>{step.state.head}</b>
          </span>
          <span className="meta-badge">
            HEAD
            <b>{headCommit ?? '未提交'}</b>
          </span>
          <span className="meta-badge">
            提交数
            <b>{step.state.commits.length}</b>
          </span>
          {step.state.collaborator && (
            <span className="meta-badge">
              协作者
              <b>{step.state.collaborator}</b>
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
