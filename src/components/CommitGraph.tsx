import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from '@dagrejs/dagre';
import type { CommitNode, RepoState } from '../engine/types';
import { KIND_LABEL, branchColor } from '../ui';

const NODE_W = 196;
const NODE_H = 76;

type CommitFlowNode = Node<{ commit: CommitNode; isHead: boolean }, 'commit'>;

function CommitCard({ data, selected }: NodeProps<CommitFlowNode>) {
  const c = data.commit;
  const color = branchColor(c.branch);
  return (
    <div
      className={`commit-card kind-${c.kind} ${selected ? 'is-selected' : ''} ${data.isHead ? 'is-head' : ''}`}
      style={{ borderColor: color }}
    >
      <Handle type="target" position={Position.Top} className="commit-handle" />
      <div className="commit-card-top">
        <span className="commit-dot" style={{ background: color }} />
        <span className="commit-id">{c.id}</span>
        {c.kind !== 'normal' && (
          <span className={`commit-kind kind-${c.kind}`}>{KIND_LABEL[c.kind]}</span>
        )}
        {c.refs.slice(0, 2).map((r) => (
          <span
            key={r}
            className={`ref-pill ${r === 'main' ? 'ref-main' : ''}`}
            style={r === 'main' ? undefined : { borderColor: branchColor(r), color: branchColor(r) }}
          >
            {r}
          </span>
        ))}
        {data.isHead && <span className="head-pill">HEAD</span>}
      </div>
      <div className="commit-card-msg" title={c.message}>
        {c.message}
      </div>
      <div className="commit-card-meta">
        {c.author} · {c.time}
      </div>
      <Handle type="source" position={Position.Bottom} className="commit-handle" />
    </div>
  );
}

const nodeTypes = { commit: CommitCard };

function layoutGraph(state: RepoState): { nodes: CommitFlowNode[]; edges: Edge[] } {
  const commits = state.commits;
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 16, ranksep: 30, marginx: 12, marginy: 12 });
  g.setDefaultEdgeLabel(() => ({}));
  const ids = new Set(commits.map((c) => c.id));
  for (const c of commits) g.setNode(c.id, { width: NODE_W, height: NODE_H });
  for (const c of commits) {
    for (const p of c.parents) {
      if (ids.has(p)) g.setEdge(p, c.id);
    }
  }
  dagre.layout(g);

  const nodes: CommitFlowNode[] = commits.map((c) => {
    const pos = g.node(c.id);
    return {
      id: c.id,
      type: 'commit',
      position: { x: (pos?.x ?? 0) - NODE_W / 2, y: (pos?.y ?? 0) - NODE_H / 2 },
      data: { commit: c, isHead: state.branches[state.head] === c.id },
      draggable: false,
      connectable: false,
    };
  });

  const edges: Edge[] = [];
  for (const c of commits) {
    for (const p of c.parents) {
      if (!ids.has(p)) continue;
      const isMergeEdge = c.kind === 'merge' || c.kind === 'sync';
      edges.push({
        id: `${p}->${c.id}`,
        source: p,
        target: c.id,
        type: 'smoothstep',
        style: {
          stroke: isMergeEdge ? '#c084fc' : '#64748b',
          strokeWidth: isMergeEdge ? 2 : 1.6,
          opacity: 0.9,
        },
      });
    }
  }
  return { nodes, edges };
}

interface InnerProps {
  state: RepoState;
  compact?: boolean;
}

function GraphInner({ state, compact }: InnerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { fitView, setViewport } = useReactFlow();
  const canvasRef = useRef<HTMLDivElement | null>(null);

  const signature =
    state.commits.map((c) => `${c.id}:${c.parents.join(',')}:${c.refs.join(',')}:${c.kind}`).join('|') +
    '#' +
    state.head +
    '#' +
    JSON.stringify(state.branches);

  const { nodes, edges } = useMemo(() => layoutGraph(state), [state]);

  useEffect(() => {
    setSelectedId(null);
  }, [signature]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const el = canvasRef.current;
      if (!el || nodes.length === 0) return;
      const rect = el.getBoundingClientRect();
      const pad = 14;
      const minX = Math.min(...nodes.map((n) => n.position.x));
      const maxX = Math.max(...nodes.map((n) => n.position.x + NODE_W));
      const minY = Math.min(...nodes.map((n) => n.position.y));
      const maxY = Math.max(...nodes.map((n) => n.position.y + NODE_H));
      const gw = Math.max(1, maxX - minX);
      const gh = Math.max(1, maxY - minY);
      const fitZoom = Math.min((rect.width - pad * 2) / gw, (rect.height - pad * 2) / gh, 1);
      if (fitZoom >= 0.7) {
        void fitView({ padding: 0.14, duration: 240, maxZoom: 1, minZoom: 0.7 });
      } else {
        // 提交很多时保持可读缩放，从顶部开始显示，可拖拽 / 小地图查看完整历史
        const zoom = 0.78;
        const x = (rect.width - gw * zoom) / 2 - minX * zoom;
        const y = pad - minY * zoom;
        void setViewport({ x, y, zoom }, { duration: 240 });
      }
    }, 60);
    return () => window.clearTimeout(t);
  }, [signature, fitView, setViewport, nodes]);

  const detailCommit =
    state.commits.find((c) => c.id === selectedId) ??
    state.commits.find((c) => c.id === state.branches[state.head]) ??
    state.commits[state.commits.length - 1];

  if (state.commits.length === 0) {
    return (
      <div className="graph-empty">
        <div className="graph-empty-title">还没有任何提交</div>
        <p>当前仓库还没有存档点。先对 AI 说「提交一版吧」，这里就会出现第一条版本线。</p>
      </div>
    );
  }

  return (
    <div className={`graph-wrap ${compact ? 'is-compact' : ''}`}>
      <div className="graph-legend">
        {Object.entries(state.branches).map(([name]) => (
          <span key={name} className="legend-item">
            <i style={{ background: branchColor(name) }} />
            {name}
          </span>
        ))}
        <span className="graph-count">{state.commits.length} 个提交 · 拖拽平移 / 滚轮缩放</span>
      </div>
      <div className="graph-canvas" ref={canvasRef}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.14, maxZoom: 1, minZoom: 0.7 }}
          minZoom={0.15}
          maxZoom={1.8}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          zoomOnDoubleClick={false}
          onNodeClick={(_, node) => setSelectedId(node.id)}
          onPaneClick={() => setSelectedId(null)}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} color="#334155" />
          <Controls showInteractive={false} />
          {!compact && state.commits.length > 6 && (
            <MiniMap
              pannable
              zoomable
              nodeColor={(node) => {
                const data = node.data as { commit?: CommitNode };
                return branchColor(data.commit?.branch);
              }}
              maskColor="rgba(2, 6, 23, 0.6)"
              style={{
                background: '#0b1424',
                border: '1px solid rgba(148,163,184,0.2)',
                borderRadius: 8,
                width: 126,
                height: 82,
              }}
            />
          )}
        </ReactFlow>
      </div>

      {detailCommit && !compact && (
        <div className="commit-detail">
          <div className="commit-detail-head">
            <span className="commit-id">{detailCommit.id}</span>
            <span className={`commit-kind kind-${detailCommit.kind}`}>
              {KIND_LABEL[detailCommit.kind] ?? detailCommit.kind}
            </span>
            {detailCommit.refs.map((r) => (
              <span
                key={r}
                className={`ref-pill ${r === 'main' ? 'ref-main' : ''}`}
                style={r === 'main' ? undefined : { borderColor: branchColor(r), color: branchColor(r) }}
              >
                {r}
              </span>
            ))}
            <span className="commit-detail-time">
              {detailCommit.author} · {detailCommit.time}
            </span>
          </div>
          <div className="commit-detail-msg">{detailCommit.message}</div>
          <div className="commit-detail-meta">
            <span>父提交：{detailCommit.parents.length ? detailCommit.parents.join('、') : '无（第一个提交）'}</span>
            <span>
              改动文件：
              {detailCommit.files.length ? detailCommit.files.join('、') : '—'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function CommitGraph({ state, compact }: { state: RepoState; compact?: boolean }) {
  return (
    <ReactFlowProvider>
      <GraphInner state={state} compact={compact} />
    </ReactFlowProvider>
  );
}
