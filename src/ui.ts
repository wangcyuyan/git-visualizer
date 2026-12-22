import type { FileStatus } from './engine/types';

export const BRANCH_COLORS: Record<string, string> = {
  main: '#38bdf8',
  ui: '#f472b6',
  'feature/miner': '#f59e0b',
  'feature/share': '#22d3ee',
  'feature/treasure': '#34d399',
  'feature/profile': '#a78bfa',
  'feature/checkin': '#fb7185',
};

export function branchColor(name?: string): string {
  if (!name) return '#94a3b8';
  return BRANCH_COLORS[name] ?? '#94a3b8';
}

const ACT_COLORS = [
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#fb7185',
  '#a78bfa',
  '#22d3ee',
  '#f472b6',
  '#f59e0b',
  '#4ade80',
  '#c084fc',
  '#60a5fa',
];

export function actColor(act: number): string {
  return ACT_COLORS[(act - 1) % ACT_COLORS.length];
}

export const STATUS_LABEL: Record<FileStatus, string> = {
  clean: '干净',
  modified: '已修改',
  untracked: '未跟踪',
  staged: '已暂存',
  deleted: '已删除',
  conflict: '冲突',
  ignored: '忽略',
};

export const KIND_LABEL: Record<string, string> = {
  normal: '普通提交',
  merge: '合并点 M',
  sync: '同步点 C',
  revert: '回滚提交',
};
