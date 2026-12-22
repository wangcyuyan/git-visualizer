import type {
  CommitKind,
  CommitNode,
  ConflictInfo,
  FileItem,
  Issue,
  IssueComment,
  PrComment,
  PrFile,
  PullRequest,
  RepoState,
  Worktree,
} from './types';

interface SimCommit {
  id: string;
  parents: string[];
  message: string;
  author: string;
  time: string;
  kind: CommitKind;
  branch: string;
  tree: Record<string, string>;
  files: string[];
}

interface PendingMerge {
  branch: string;
  ours: string;
  theirs: string;
  kind: CommitKind;
  author: string;
}

function num(id: string): number {
  return Number(id.replace(/[^0-9]/g, '')) || 0;
}

function diffPaths(oldTree: Record<string, string>, newTree: Record<string, string>): string[] {
  const keys = new Set([...Object.keys(oldTree), ...Object.keys(newTree)]);
  return [...keys].filter((k) => oldTree[k] !== newTree[k]);
}

/** 行级三方合并：只处理"单段改动"的场景，足够覆盖演示剧本 */
function mergeText(
  base: string,
  ours: string,
  theirs: string,
): { ok: true; text: string } | { ok: false } {
  if (ours === theirs) return { ok: true, text: ours };
  if (ours === base) return { ok: true, text: theirs };
  if (theirs === base) return { ok: true, text: ours };
  const b = base.split('\n');
  const o = ours.split('\n');
  const t = theirs.split('\n');
  let prefix = 0;
  while (prefix < b.length && prefix < o.length && prefix < t.length && b[prefix] === o[prefix] && b[prefix] === t[prefix]) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < b.length - prefix &&
    suffix < o.length - prefix &&
    suffix < t.length - prefix &&
    b[b.length - 1 - suffix] === o[o.length - 1 - suffix] &&
    b[b.length - 1 - suffix] === t[t.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const bMid = b.slice(prefix, b.length - suffix);
  const oMid = o.slice(prefix, o.length - suffix);
  const tMid = t.slice(prefix, t.length - suffix);
  const bStr = bMid.join('\n');
  const oStr = oMid.join('\n');
  const tStr = tMid.join('\n');
  let chosen: string;
  if (oStr === tStr) chosen = oStr;
  else if (oStr === bStr) chosen = tStr;
  else if (tStr === bStr) chosen = oStr;
  else return { ok: false };
  return {
    ok: true,
    text: [...b.slice(0, prefix), ...(chosen === '' ? [] : chosen.split('\n')), ...b.slice(b.length - suffix)].join('\n'),
  };
}

export class SimRepo {
  files: Record<string, string> = {};
  ignored: string[] = [];
  staging: Record<string, string> = {};
  commits = new Map<string, SimCommit>();
  branches: Record<string, string> = {};
  head = 'main';
  counter = 0;
  remoteBranches: Record<string, string> = {};
  remoteCommits = new Set<string>();
  worktrees: Worktree[] = [];
  issues: Issue[] = [];
  prs: PullRequest[] = [];
  collaborator?: string;
  conflicts: ConflictInfo[] = [];
  pendingMerge?: PendingMerge;
  clock = 0;

  init(files: Record<string, string>, ignored: string[]): void {
    this.files = { ...files };
    this.ignored = [...ignored];
  }

  stamp(): string {
    this.clock += 3;
    const total = 9 * 60 + this.clock;
    const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
    const mm = String(total % 60).padStart(2, '0');
    return `12-22 ${hh}:${mm}`;
  }

  write(path: string, content: string): void {
    this.files[path] = content;
  }

  writeMany(changes: Record<string, string>): void {
    for (const [p, c] of Object.entries(changes)) this.files[p] = c;
  }

  addAll(): void {
    this.staging = { ...this.files };
  }

  discardWorkspace(): void {
    const tree = this.headTree();
    this.files = { ...tree };
    this.staging = {};
    this.conflicts = [];
  }

  headTree(): Record<string, string> {
    const id = this.branches[this.head];
    return id ? { ...this.commits.get(id)!.tree } : {};
  }

  commit(
    message: string,
    opts: { kind?: CommitKind; author?: string; branch?: string } = {},
  ): string {
    const branch = opts.branch ?? this.head;
    const parent = this.branches[branch];
    const parentTree = parent ? this.commits.get(parent)!.tree : {};
    const tree = { ...this.staging };
    const id = `c${++this.counter}`;
    this.commits.set(id, {
      id,
      parents: parent ? [parent] : [],
      message,
      author: opts.author ?? '你',
      time: this.stamp(),
      kind: opts.kind ?? 'normal',
      branch,
      tree,
      files: diffPaths(parentTree, tree),
    });
    this.branches[branch] = id;
    this.staging = {};
    if (branch === this.head) this.files = { ...tree };
    return id;
  }

  /** 在指定分支上提交（不切换当前工作区），用于模拟另一个 AI / 同事的工作 */
  commitOnBranch(
    branch: string,
    changes: Record<string, string | null>,
    message: string,
    opts: { author?: string; kind?: CommitKind } = {},
  ): string {
    const parent = this.branches[branch];
    const baseTree = parent ? { ...this.commits.get(parent)!.tree } : {};
    const tree = { ...baseTree };
    for (const [p, content] of Object.entries(changes)) {
      if (content === null) delete tree[p];
      else tree[p] = content;
    }
    const id = `c${++this.counter}`;
    this.commits.set(id, {
      id,
      parents: parent ? [parent] : [],
      message,
      author: opts.author ?? '你',
      time: this.stamp(),
      kind: opts.kind ?? 'normal',
      branch,
      tree,
      files: diffPaths(baseTree, tree),
    });
    this.branches[branch] = id;
    if (branch === this.head) {
      this.files = { ...tree };
      this.staging = {};
    }
    return id;
  }

  branch(name: string, from?: string): void {
    const source = from ?? this.head;
    const id = this.branches[source];
    if (id) this.branches[name] = id;
  }

  deleteBranch(name: string): void {
    if (name === this.head) return;
    delete this.branches[name];
  }

  checkout(name: string): void {
    this.head = name;
    const id = this.branches[name];
    if (id) {
      this.files = { ...this.commits.get(id)!.tree };
    }
    this.staging = {};
    this.conflicts = [];
    this.pendingMerge = undefined;
  }

  push(branch?: string): void {
    const b = branch ?? this.head;
    const id = this.branches[b];
    if (!id) return;
    this.remoteBranches[b] = id;
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      if (this.remoteCommits.has(cur)) continue;
      this.remoteCommits.add(cur);
      for (const p of this.commits.get(cur)?.parents ?? []) stack.push(p);
    }
  }

  isAncestor(ancestor: string, descendant: string): boolean {
    const stack = [descendant];
    const seen = new Set<string>();
    while (stack.length) {
      const cur = stack.pop()!;
      if (cur === ancestor) return true;
      if (seen.has(cur)) continue;
      seen.add(cur);
      for (const p of this.commits.get(cur)?.parents ?? []) stack.push(p);
    }
    return false;
  }

  mergeBase(ours: string, theirs: string): string | null {
    const ancestors = new Set<string>();
    const stack = [ours];
    while (stack.length) {
      const cur = stack.pop()!;
      if (ancestors.has(cur)) continue;
      ancestors.add(cur);
      for (const p of this.commits.get(cur)?.parents ?? []) stack.push(p);
    }
    const queue = [theirs];
    const seen = new Set<string>();
    while (queue.length) {
      const cur = queue.shift()!;
      if (ancestors.has(cur)) return cur;
      if (seen.has(cur)) continue;
      seen.add(cur);
      for (const p of this.commits.get(cur)?.parents ?? []) queue.push(p);
    }
    return null;
  }

  merge(
    branchName: string,
    opts: { message?: string; kind?: CommitKind; author?: string; noFF?: boolean } = {},
  ):
    | { type: 'ff'; id: string }
    | { type: 'merge'; id: string }
    | { type: 'up-to-date' }
    | { type: 'conflict'; conflicts: ConflictInfo[] } {
    const target = this.branches[branchName];
    const ours = this.branches[this.head];
    if (!target || !ours) throw new Error(`merge: 分支不存在 ${branchName}`);
    if (target === ours) return { type: 'up-to-date' };
    if (this.isAncestor(ours, target) && !opts.noFF) {
      this.branches[this.head] = target;
      this.files = { ...this.commits.get(target)!.tree };
      this.staging = {};
      return { type: 'ff', id: target };
    }
    if (this.isAncestor(target, ours) && !opts.noFF) return { type: 'up-to-date' };

    const baseId = this.mergeBase(ours, target);
    const baseTree = baseId ? this.commits.get(baseId)!.tree : {};
    const oursTree = this.commits.get(ours)!.tree;
    const theirsTree = this.commits.get(target)!.tree;
    const merged: Record<string, string> = {};
    const conflicts: ConflictInfo[] = [];
    const paths = new Set([...Object.keys(baseTree), ...Object.keys(oursTree), ...Object.keys(theirsTree)]);
    for (const p of paths) {
      const b = baseTree[p];
      const o = oursTree[p];
      const t = theirsTree[p];
      if (o === t) {
        if (o !== undefined) merged[p] = o;
        continue;
      }
      if (o === b) {
        if (t !== undefined) merged[p] = t;
        continue;
      }
      if (t === b) {
        if (o !== undefined) merged[p] = o;
        continue;
      }
      if (b !== undefined && o !== undefined && t !== undefined) {
        const r = mergeText(b, o, t);
        if (r.ok) {
          merged[p] = r.text;
          continue;
        }
      }
      conflicts.push({ path: p, base: b ?? '', ours: o ?? '', theirs: t ?? '' });
      merged[p] = `<<<<<<< HEAD\n${o ?? ''}\n=======\n${t ?? ''}\n>>>>>>> ${branchName}\n`;
    }
    if (conflicts.length > 0) {
      this.files = { ...merged };
      this.staging = {};
      this.conflicts = conflicts;
      this.pendingMerge = {
        branch: branchName,
        ours,
        theirs: target,
        kind: opts.kind ?? 'merge',
        author: opts.author ?? '你',
      };
      return { type: 'conflict', conflicts };
    }
    const id = `c${++this.counter}`;
    const message = opts.message ?? `Merge branch '${branchName}' into ${this.head}`;
    this.commits.set(id, {
      id,
      parents: [ours, target],
      message,
      author: opts.author ?? '你',
      time: this.stamp(),
      kind: opts.kind ?? 'merge',
      branch: this.head,
      tree: { ...merged },
      files: diffPaths(oursTree, merged),
    });
    this.branches[this.head] = id;
    this.files = { ...merged };
    this.staging = {};
    return { type: 'merge', id };
  }

  resolveConflict(path: string, choice: 'ours' | 'theirs'): void {
    const idx = this.conflicts.findIndex((c) => c.path === path);
    if (idx < 0) return;
    const c = this.conflicts[idx];
    const content = choice === 'ours' ? c.ours : c.theirs;
    if (content === '') delete this.files[path];
    else this.files[path] = content;
    this.conflicts.splice(idx, 1);
  }

  finishMerge(message: string, opts: { kind?: CommitKind; author?: string } = {}): string | null {
    const pending = this.pendingMerge;
    if (!pending) return null;
    const id = `c${++this.counter}`;
    const tree = { ...this.files };
    const oursTree = this.commits.get(pending.ours)!.tree;
    this.commits.set(id, {
      id,
      parents: [pending.ours, pending.theirs],
      message,
      author: opts.author ?? pending.author,
      time: this.stamp(),
      kind: opts.kind ?? pending.kind,
      branch: this.head,
      tree,
      files: diffPaths(oursTree, tree),
    });
    this.branches[this.head] = id;
    this.staging = {};
    this.conflicts = [];
    this.pendingMerge = undefined;
    return id;
  }

  resetHard(targetId: string): void {
    const c = this.commits.get(targetId);
    if (!c) return;
    this.branches[this.head] = targetId;
    this.files = { ...c.tree };
    this.staging = {};
    this.conflicts = [];
    this.pendingMerge = undefined;
  }

  revertTo(targetId: string, message?: string): string | null {
    const target = this.commits.get(targetId);
    const parent = this.branches[this.head];
    if (!target || !parent) return null;
    const id = `c${++this.counter}`;
    const parentTree = this.commits.get(parent)!.tree;
    const tree = { ...target.tree };
    this.commits.set(id, {
      id,
      parents: [parent],
      message: message ?? `revert: 回到 ${targetId}（${target.message}）`,
      author: '你',
      time: this.stamp(),
      kind: 'revert',
      branch: this.head,
      tree,
      files: diffPaths(parentTree, tree),
    });
    this.branches[this.head] = id;
    this.files = { ...tree };
    this.staging = {};
    return id;
  }

  /** 模拟 git rebase：把当前分支从分叉点之后的提交搬到目标分支后面重新生成 */
  rebaseOnto(ontoBranch: string): void {
    const ours = this.branches[this.head];
    const ontoId = this.branches[ontoBranch];
    if (!ours || !ontoId) return;
    const baseId = this.mergeBase(ours, ontoId);
    const chain: SimCommit[] = [];
    let cur: string | undefined = ours;
    while (cur && cur !== baseId) {
      const c: SimCommit | undefined = this.commits.get(cur);
      if (!c) break;
      chain.unshift(c);
      cur = c.parents[0];
    }
    let newParent = ontoId;
    const tree: Record<string, string> = { ...this.commits.get(ontoId)!.tree };
    for (const old of chain) {
      const oldParentTree = old.parents[0] ? this.commits.get(old.parents[0])!.tree : {};
      const keys = new Set([...Object.keys(oldParentTree), ...Object.keys(old.tree)]);
      for (const k of keys) {
        if (oldParentTree[k] !== old.tree[k]) {
          if (old.tree[k] === undefined) delete tree[k];
          else tree[k] = old.tree[k];
        }
      }
      const id = `c${++this.counter}`;
      const parentTree = this.commits.get(newParent)!.tree;
      this.commits.set(id, {
        ...old,
        id,
        parents: [newParent],
        tree: { ...tree },
        files: diffPaths(parentTree, tree),
        time: this.stamp(),
      });
      newParent = id;
    }
    this.branches[this.head] = newParent;
    this.files = { ...this.commits.get(newParent)!.tree };
    this.staging = {};
  }

  addWorktree(wt: Worktree): void {
    this.worktrees.push({ ...wt });
  }

  updateWorktree(name: string, patch: Partial<Worktree>): void {
    const wt = this.worktrees.find((w) => w.name === name);
    if (wt) Object.assign(wt, patch);
  }

  addIssue(issue: Issue): void {
    this.issues.push(structuredClone(issue));
  }

  addIssueComment(issueId: number, comment: IssueComment): void {
    const issue = this.issues.find((i) => i.id === issueId);
    if (issue) issue.comments.push({ ...comment });
  }

  closeIssue(issueId: number): void {
    const issue = this.issues.find((i) => i.id === issueId);
    if (issue) issue.status = 'closed';
  }

  addPR(pr: PullRequest): void {
    this.prs.push(structuredClone(pr));
  }

  updatePR(id: number, patch: Partial<PullRequest>): void {
    const pr = this.prs.find((p) => p.id === id);
    if (pr) Object.assign(pr, patch);
  }

  addPRComment(id: number, comment: PrComment): void {
    const pr = this.prs.find((p) => p.id === id);
    if (pr) pr.comments.push({ ...comment });
  }

  addPRFile(id: number, file: PrFile): void {
    const pr = this.prs.find((p) => p.id === id);
    if (pr) pr.files.push({ ...file });
  }

  private reachableCommits(): Set<string> {
    const result = new Set<string>();
    const stack = Object.values(this.branches);
    while (stack.length) {
      const cur = stack.pop()!;
      if (result.has(cur)) continue;
      result.add(cur);
      for (const p of this.commits.get(cur)?.parents ?? []) stack.push(p);
    }
    return result;
  }

  snapshot(): RepoState {
    const headTree = this.headTree();
    const stagedPaths = new Set(Object.keys(this.staging));
    const conflictPaths = new Set(this.conflicts.map((c) => c.path));
    const workspace: FileItem[] = [];
    const allPaths = new Set([...Object.keys(this.files), ...Object.keys(headTree)]);
    const order = (p: string) => (p === '.gitignore' ? 1 : 0);
    for (const p of [...allPaths].sort((a, b) => order(a) - order(b) || a.localeCompare(b))) {
      if (!(p in this.files)) {
        workspace.push({ path: p, status: 'deleted', note: '已删除' });
        continue;
      }
      if (conflictPaths.has(p)) {
        workspace.push({ path: p, status: 'conflict', note: '冲突' });
        continue;
      }
      if (stagedPaths.has(p)) {
        workspace.push({
          path: p,
          status: 'staged',
          note: p in headTree ? '已暂存' : '新文件 · 已暂存',
        });
        continue;
      }
      if (!(p in headTree)) {
        workspace.push({ path: p, status: 'untracked', note: '未跟踪' });
        continue;
      }
      if (this.files[p] !== headTree[p]) {
        workspace.push({ path: p, status: 'modified', note: '已修改' });
        continue;
      }
      workspace.push({
        path: p,
        status: 'clean',
        note: p === '.gitignore' ? '忽略规则' : undefined,
      });
    }
    for (const ig of this.ignored) {
      workspace.push({ path: ig, status: 'ignored', note: '忽略 · 不存档' });
    }

    const staging: FileItem[] = Object.keys(this.staging).map((p) => ({
      path: p,
      status: 'staged',
      note: p in headTree ? '已修改' : '新文件',
    }));

    const reachable = this.reachableCommits();
    const commits: CommitNode[] = [...reachable]
      .map((id) => {
        const c = this.commits.get(id)!;
        const refs = Object.entries(this.branches)
          .filter(([, v]) => v === id)
          .map(([k]) => k);
        return {
          id: c.id,
          parents: [...c.parents],
          message: c.message,
          author: c.author,
          time: c.time,
          kind: c.kind,
          branch: c.branch,
          refs,
          files: [...c.files],
        };
      })
      .sort((a, b) => num(a.id) - num(b.id));

    return {
      workspace,
      staging,
      commits,
      branches: { ...this.branches },
      head: this.head,
      remote: {
        branches: { ...this.remoteBranches },
        commits: [...this.remoteCommits].sort((a, b) => num(a) - num(b)),
      },
      ignored: [...this.ignored],
      worktrees: structuredClone(this.worktrees),
      issues: structuredClone(this.issues),
      prs: structuredClone(this.prs),
      collaborator: this.collaborator,
      conflicts: structuredClone(this.conflicts),
    };
  }
}
