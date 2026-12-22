export type FileStatus =
  | 'clean'
  | 'modified'
  | 'untracked'
  | 'staged'
  | 'deleted'
  | 'conflict'
  | 'ignored';

export interface FileItem {
  path: string;
  status: FileStatus;
  note?: string;
}

export type CommitKind = 'normal' | 'merge' | 'sync' | 'revert';

export interface CommitNode {
  id: string;
  parents: string[];
  message: string;
  author: string;
  time: string;
  kind: CommitKind;
  branch?: string;
  refs: string[];
  files: string[];
}

export interface Worktree {
  name: string;
  path: string;
  branch: string;
  ai: string;
  status: 'idle' | 'working' | 'ready' | 'merged';
  preview?: string;
  files: string[];
}

export interface IssueComment {
  author: string;
  text: string;
  time: string;
}

export interface Issue {
  id: number;
  title: string;
  body: string;
  labels: string[];
  status: 'open' | 'closed';
  comments: IssueComment[];
  author: string;
}

export interface PrFile {
  path: string;
  oldCode: string;
  newCode: string;
  additions: number;
  deletions: number;
}

export interface PrComment {
  author: string;
  text: string;
  kind: 'comment' | 'review';
}

export interface PullRequest {
  id: number;
  title: string;
  branch: string;
  base: string;
  status: 'open' | 'merged' | 'closed';
  issueId?: number;
  description: string;
  files: PrFile[];
  comments: PrComment[];
}

export interface ConflictInfo {
  path: string;
  ours: string;
  theirs: string;
  base: string;
}

export interface RepoState {
  workspace: FileItem[];
  staging: FileItem[];
  commits: CommitNode[];
  branches: Record<string, string>;
  head: string;
  remote: {
    branches: Record<string, string>;
    commits: string[];
  };
  ignored: string[];
  worktrees: Worktree[];
  issues: Issue[];
  prs: PullRequest[];
  collaborator?: string;
  conflicts: ConflictInfo[];
}

export type ZoneKey = 'workspace' | 'staging' | 'history' | 'remote';

export interface DemoStep {
  id: string;
  act: number;
  actTitle: string;
  actSubtitle: string;
  title: string;
  userText: string;
  gitActions: string[];
  explanation: string;
  tip?: string;
  highlight?: {
    zone?: ZoneKey;
    branch?: string;
    commitId?: string;
  };
  state: RepoState;
}

export interface DemoAct {
  id: number;
  title: string;
  subtitle: string;
  steps: DemoStep[];
}

export interface LabOption {
  id: string;
  title: string;
  command: string;
  result: string;
  warning?: string;
  safe?: boolean;
  state: RepoState;
}

export interface SyncOption {
  id: string;
  title: string;
  command: string;
  result: string;
  recommended?: boolean;
  state: RepoState;
}

export interface DemoBundle {
  acts: DemoAct[];
  steps: DemoStep[];
  rollbackLab: LabOption[];
  syncLab: SyncOption[];
}

export interface RealRepoData extends RepoState {
  real: true;
  repoPath: string;
  repoName: string;
  error?: never;
}

export const EMPTY_STATE: RepoState = {
  workspace: [],
  staging: [],
  commits: [],
  branches: {},
  head: 'main',
  remote: { branches: {}, commits: [] },
  ignored: [],
  worktrees: [],
  issues: [],
  prs: [],
  conflicts: [],
};
