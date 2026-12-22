import { useEffect, useRef } from 'react';
import type { DemoStep } from '../engine/types';
import { actColor } from '../ui';

interface Props {
  steps: DemoStep[];
  currentIndex: number;
  onSelect: (index: number) => void;
}

export function TaskFlowPanel({ steps, currentIndex, onSelect }: Props) {
  const currentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentIndex]);

  const groups: { act: number; title: string; items: { step: DemoStep; index: number }[] }[] = [];
  steps.forEach((step, index) => {
    let group = groups.find((g) => g.act === step.act);
    if (!group) {
      group = { act: step.act, title: step.actTitle, items: [] };
      groups.push(group);
    }
    group.items.push({ step, index });
  });

  return (
    <aside className="taskflow">
      <div className="panel-head">
        <div>
          <div className="panel-title">AI 任务流</div>
          <div className="panel-sub">每一句人话 → 对应的 Git 动作</div>
        </div>
        <span className="panel-count">
          {currentIndex + 1}/{steps.length}
        </span>
      </div>
      <div className="taskflow-scroll">
        {groups.map((group) => (
          <div key={group.act} className="task-act">
            <div className="task-act-head">
              <span className="task-act-dot" style={{ background: actColor(group.act) }} />
              第 {group.act} 幕 · {group.title}
            </div>
            {group.items.map(({ step, index }) => {
              const state = index === currentIndex ? 'is-current' : index < currentIndex ? 'is-past' : 'is-future';
              return (
                <div
                  key={step.id}
                  ref={index === currentIndex ? currentRef : undefined}
                  className={`task-step ${state}`}
                  onClick={() => onSelect(index)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onSelect(index);
                  }}
                >
                  <div className="task-step-head">
                    <span className="task-step-index">{index + 1}</span>
                    <span className="task-step-title">{step.title}</span>
                    {index === currentIndex && <span className="task-now">当前</span>}
                  </div>
                  <div className="task-bubble">{step.userText}</div>
                  {step.gitActions.length > 0 && (
                    <div className="task-actions">
                      {step.gitActions.map((a) => (
                        <code key={a}>{a}</code>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </aside>
  );
}
