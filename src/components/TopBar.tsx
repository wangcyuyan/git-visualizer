interface Props {
  mode: 'demo' | 'real';
  onModeChange: (mode: 'demo' | 'real') => void;
  stepIndex: number;
  totalSteps: number;
  playing: boolean;
  onPrev: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
  onReset: () => void;
}

function Icon({ name }: { name: 'reset' | 'prev' | 'next' | 'play' | 'pause' }) {
  const common = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (name === 'play') {
    return (
      <svg {...common} fill="currentColor" stroke="none">
        <path d="M7 4.5v15l12-7.5-12-7.5Z" />
      </svg>
    );
  }
  if (name === 'pause') {
    return (
      <svg {...common} fill="currentColor" stroke="none">
        <rect x="6" y="5" width="4" height="14" rx="1" />
        <rect x="14" y="5" width="4" height="14" rx="1" />
      </svg>
    );
  }
  if (name === 'reset') {
    return (
      <svg {...common}>
        <path d="M4 5v5h5" />
        <path d="M5.5 10a7.5 7.5 0 1 1 2 6.5" />
      </svg>
    );
  }
  if (name === 'prev') {
    return (
      <svg {...common}>
        <path d="M15 5l-7 7 7 7" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

export function TopBar({
  mode,
  onModeChange,
  stepIndex,
  totalSteps,
  playing,
  onPrev,
  onNext,
  onTogglePlay,
  onReset,
}: Props) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-logo" aria-hidden>
          <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
            <circle cx="9" cy="7" r="3.4" stroke="#e0f2fe" strokeWidth="2.4" />
            <circle cx="9" cy="25" r="3.4" stroke="#e0f2fe" strokeWidth="2.4" />
            <circle cx="23" cy="17" r="3.4" stroke="#e0f2fe" strokeWidth="2.4" />
            <path d="M9 10.4v11.2M12.2 8.6c4.4 0 7.4 2.4 7.4 5.2v.4" stroke="#e0f2fe" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <div className="brand-title">Git 可视化</div>
          <div className="brand-sub">AI 时代版本管理 · 看得见的存档、分支与协作</div>
        </div>
      </div>

      <div className="mode-switch" role="tablist" aria-label="模式切换">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'demo'}
          className={mode === 'demo' ? 'is-active' : ''}
          onClick={() => onModeChange('demo')}
        >
          剧本演示
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'real'}
          className={mode === 'real' ? 'is-active' : ''}
          onClick={() => onModeChange('real')}
        >
          真实仓库
        </button>
      </div>

      <div className="topbar-right">
        {mode === 'demo' ? (
          <div className="player">
            <button type="button" className="icon-btn" onClick={onReset} title="回到开头">
              <Icon name="reset" />
            </button>
            <button type="button" className="icon-btn" onClick={onPrev} title="上一步（←）" disabled={stepIndex === 0}>
              <Icon name="prev" />
            </button>
            <button type="button" className="play-btn" onClick={onTogglePlay} title={playing ? '暂停' : '自动播放'}>
              <Icon name={playing ? 'pause' : 'play'} />
              <span>{playing ? '暂停' : '播放'}</span>
            </button>
            <button type="button" className="icon-btn" onClick={onNext} title="下一步（→）" disabled={stepIndex >= totalSteps - 1}>
              <Icon name="next" />
            </button>
            <span className="step-counter">
              {stepIndex + 1} <i>/</i> {totalSteps}
            </span>
          </div>
        ) : (
          <div className="readonly-pill">
            <span className="readonly-dot" />
            真实仓库 · 只读模式
          </div>
        )}
      </div>
    </header>
  );
}
