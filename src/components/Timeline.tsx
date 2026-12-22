import type { CSSProperties } from 'react';
import type { DemoStep } from '../engine/types';
import { actColor } from '../ui';

interface Props {
  steps: DemoStep[];
  currentIndex: number;
  onSelect: (index: number) => void;
}

export function Timeline({ steps, currentIndex, onSelect }: Props) {
  const current = steps[currentIndex];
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
    <footer className="timeline">
      <div className="timeline-now">
        <span className="timeline-act" style={{ color: actColor(current.act) }}>
          第 {current.act} 幕
        </span>
        <span className="timeline-title">{current.actTitle}</span>
        <span className="timeline-sub">{current.actSubtitle}</span>
      </div>
      <div className="timeline-track">
        {groups.map((group) => (
          <div className="timeline-group" key={group.act}>
            <div className="timeline-dots">
              {group.items.map(({ step, index }) => {
                const color = actColor(group.act);
                const cls =
                  index === currentIndex ? 'is-current' : index < currentIndex ? 'is-done' : 'is-future';
                return (
                  <button
                    key={step.id}
                    type="button"
                    className={`timeline-dot ${cls}`}
                    style={{ '--dot-color': color } as CSSProperties}
                    title={`${index + 1}. ${step.title} · ${step.userText}`}
                    onClick={() => onSelect(index)}
                    aria-label={`第 ${index + 1} 步：${step.title}`}
                  />
                );
              })}
            </div>
            <div className="timeline-group-label" style={{ color: `${actColor(group.act)}cc` }}>
              {group.act}
            </div>
          </div>
        ))}
      </div>
      <div className="timeline-count">
        {currentIndex + 1} / {steps.length}
      </div>
    </footer>
  );
}
