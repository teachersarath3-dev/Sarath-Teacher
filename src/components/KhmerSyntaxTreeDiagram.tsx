import { useEffect, useState } from 'react';
import type { SyntaxTreeNode } from '../data/dictationExamsTypes';

interface KhmerSyntaxTreeDiagramProps {
  sentence?: string;
  tree: SyntaxTreeNode;
  defaultView?: 'tree' | 'box';
  compact?: boolean;
}

interface PositionedNode {
  id: string;
  label: string;
  word?: string;
  x: number;
  depth: number;
  isLeaf: boolean;
  isClause: boolean;
  isEmptySymbol: boolean;
  minX: number;
  maxX: number;
  maxSubDepth: number;
  children: PositionedNode[];
}

function isClauseLabel(label: string): boolean {
  const clean = label.replace(/\s+/g, '');
  return (
    clean === 'ឃ' ||
    clean.startsWith('ឃ១') ||
    clean.startsWith('ឃ២') ||
    clean.startsWith('ឃ៣') ||
    clean.startsWith('ឃ=') ||
    clean.startsWith('ឃរណប') ||
    clean.startsWith('ឃច្បង') ||
    clean.startsWith('ឃ(')
  );
}

function getNonFrontedLeafCount(node: SyntaxTreeNode): number {
  if (node.fronted) return 0;
  if (!node.children || node.children.length === 0) {
    return 1;
  }
  return node.children.reduce((sum, ch) => sum + getNonFrontedLeafCount(ch), 0);
}

function getAllLeafCount(node: SyntaxTreeNode): number {
  if (!node.children || node.children.length === 0) {
    return 1;
  }
  return node.children.reduce((sum, ch) => sum + getAllLeafCount(ch), 0);
}

function getMaxDepth(node: SyntaxTreeNode, depth = 0): number {
  if (!node.children || node.children.length === 0) {
    return depth;
  }
  return Math.max(...node.children.map((ch) => getMaxDepth(ch, depth + 1)));
}

function collectLeavesNormal(node: SyntaxTreeNode): SyntaxTreeNode[] {
  if (!node.children || node.children.length === 0) {
    return [node];
  }
  return node.children.flatMap((ch) => collectLeavesNormal(ch));
}

function orderLeavesWithFronted(
  node: SyntaxTreeNode,
  isRoot = false
): { main: SyntaxTreeNode[]; fronted: SyntaxTreeNode[] } {
  if (node.fronted && !isRoot) {
    return { main: [], fronted: collectLeavesNormal(node) };
  }
  if (!node.children || node.children.length === 0) {
    return { main: [node], fronted: [] };
  }

  const allMain: SyntaxTreeNode[] = [];
  const allFronted: SyntaxTreeNode[] = [];
  for (const ch of node.children) {
    const res = orderLeavesWithFronted(ch, false);
    allMain.push(...res.main);
    allFronted.push(...res.fronted);
  }

  if (isRoot || isClauseLabel(node.label)) {
    return { main: [...allFronted, ...allMain], fronted: [] };
  }
  return { main: allMain, fronted: allFronted };
}

function collectSurfaceLeaves(tree: SyntaxTreeNode): SyntaxTreeNode[] {
  const res = orderLeavesWithFronted(tree, true);
  return [...res.fronted, ...res.main];
}

function extractFrontedSubtreesForClause(
  node: SyntaxTreeNode,
  isRootOrClause = false
): SyntaxTreeNode[] {
  if (!node.children || node.children.length === 0) return [];
  const found: SyntaxTreeNode[] = [];
  for (const ch of node.children) {
    if (ch.fronted) {
      found.push(ch);
    } else if (!isClauseLabel(ch.label)) {
      found.push(...extractFrontedSubtreesForClause(ch, false));
    }
  }
  return found;
}

interface LeafSlot {
  x: number;
  minX: number;
  maxX: number;
}

function buildLayout(
  node: SyntaxTreeNode,
  depth: number,
  leafSlots: Map<SyntaxTreeNode, LeafSlot>,
  cursor: { nodeId: number }
): PositionedNode {
  const myId = `n-${cursor.nodeId++}`;
  if (!node.children || node.children.length === 0) {
    const slot = leafSlots.get(node) ?? { x: 48, minX: 18, maxX: 78 };
    const trimmedWord = (node.word ?? '').trim();
    return {
      id: myId,
      label: node.label,
      word: node.word,
      x: slot.x,
      depth,
      isLeaf: true,
      isClause: isClauseLabel(node.label),
      isEmptySymbol: trimmedWord === 'Ø' || node.label.trim() === 'Ø',
      minX: slot.minX,
      maxX: slot.maxX,
      maxSubDepth: depth,
      children: [],
    };
  }

  const children = node.children.map((ch) =>
    buildLayout(ch, depth + 1, leafSlots, cursor)
  );
  const nonFrontedChildren = children.filter((_, idx) => !node.children![idx].fronted);
  const anchorChildren = nonFrontedChildren.length > 0 ? nonFrontedChildren : children;
  const firstX = anchorChildren[0].x;
  const lastX = anchorChildren[anchorChildren.length - 1].x;
  const minX = Math.min(...children.map((c) => c.minX));
  const maxX = Math.max(...children.map((c) => c.maxX));
  const maxSubDepth = Math.max(...children.map((c) => c.maxSubDepth));

  return {
    id: myId,
    label: node.label,
    word: node.word,
    x: (firstX + lastX) / 2,
    depth,
    isLeaf: false,
    isClause: depth > 0 && isClauseLabel(node.label),
    isEmptySymbol: false,
    minX,
    maxX,
    maxSubDepth,
    children,
  };
}

function collectNodesAndEdges(
  node: PositionedNode,
  nodes: PositionedNode[],
  edges: Array<{ from: PositionedNode; to: PositionedNode; isFrontedEdge: boolean }>,
  rawNode?: SyntaxTreeNode
) {
  nodes.push(node);
  node.children.forEach((ch, idx) => {
    const rawChild = rawNode?.children?.[idx];
    edges.push({
      from: node,
      to: ch,
      isFrontedEdge: Boolean(rawChild?.fronted),
    });
    collectNodesAndEdges(ch, nodes, edges, rawChild);
  });
}

function estimateLabelWidth(label: string): number {
  const len = label.length;
  return Math.max(38, Math.round(len * 8.4 + 20));
}

function getBoxAccentClasses(label: string): string {
  const clean = label.replace(/\./g, '').trim();
  if (clean === 'ល' || clean.startsWith('ល(')) {
    return 'border-[#06394d]/40 bg-[#06394d]/6 text-[#06394d] dark:border-sky-400/35 dark:bg-sky-950/35 dark:text-sky-200';
  }
  if (isClauseLabel(label)) {
    return 'border-[#f24570]/45 bg-[#f24570]/6 text-[#9f1239] dark:border-rose-400/40 dark:bg-rose-950/30 dark:text-rose-200';
  }
  if (clean.startsWith('កន')) {
    return 'border-[#128ab6]/40 bg-[#128ab6]/8 text-[#0b5e7e] dark:border-cyan-500/40 dark:bg-cyan-950/30 dark:text-cyan-200';
  }
  if (clean.startsWith('កកិ')) {
    return 'border-emerald-500/40 bg-emerald-50/75 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200';
  }
  if (clean.startsWith('កមធ') || clean.startsWith('កធ')) {
    return 'border-amber-500/45 bg-amber-50/75 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200';
  }
  if (clean.startsWith('ព') || clean.startsWith('កំ')) {
    return 'border-violet-400/45 bg-violet-50/70 text-violet-900 dark:border-violet-500/40 dark:bg-violet-950/30 dark:text-violet-200';
  }
  return 'border-slate-300 bg-white text-stone-800 dark:border-slate-600 dark:bg-slate-900/80 dark:text-slate-200';
}

function BoxConstituentNode({
  node,
  isRoot = false,
  isFrontedBadge = false,
  insideFronted = false,
}: {
  node: SyntaxTreeNode;
  isRoot?: boolean;
  isFrontedBadge?: boolean;
  insideFronted?: boolean;
}) {
  const isLeaf = !node.children || node.children.length === 0;
  const leafSpan = insideFronted ? getAllLeafCount(node) : getNonFrontedLeafCount(node);
  const boxTone = getBoxAccentClasses(node.label);
  const displayLabel = isFrontedBadge ? `${node.label} ↳ កកិ` : node.label;

  if (isLeaf) {
    const isEmpty = (node.word ?? '').trim() === 'Ø';
    return (
      <div
        className={`flex flex-col justify-between rounded-lg border px-2 py-1.5 text-center ${boxTone}`}
        style={{ flex: `${Math.max(1, leafSpan)} 1 0%`, minWidth: '58px' }}
      >
        <div className="text-[11px] font-extrabold tracking-tight border-b border-current/15 pb-1 whitespace-nowrap">
          {displayLabel}
        </div>
        <div
          className={`pt-1.5 text-xs sm:text-[13px] font-bold whitespace-nowrap ${
            isEmpty
              ? 'font-mono text-[#f24570] dark:text-rose-300'
              : 'text-stone-900 dark:text-white'
          }`}
        >
          {node.word}
        </div>
      </div>
    );
  }

  const isClauseScope = isRoot || isClauseLabel(node.label);
  const hoistedFronted = isClauseScope ? extractFrontedSubtreesForClause(node, true) : [];
  const visibleChildren = node.children!.filter((ch) => !ch.fronted);

  return (
    <div
      className={`flex flex-col rounded-lg border p-1.5 gap-1.5 ${boxTone}`}
      style={{ flex: `${Math.max(1, leafSpan)} 1 0%` }}
    >
      <div className="text-center text-[11px] font-extrabold border-b border-current/15 pb-0.5 whitespace-nowrap">
        {displayLabel}
      </div>
      <div className="flex items-stretch gap-1.5 flex-1">
        {hoistedFronted.map((fChild, fIdx) => (
          <BoxConstituentNode
            key={`fronted-${fIdx}`}
            node={fChild}
            isFrontedBadge
            insideFronted
          />
        ))}
        {visibleChildren.map((child, idx) => (
          <BoxConstituentNode
            key={idx}
            node={child}
            insideFronted={insideFronted}
          />
        ))}
      </div>
    </div>
  );
}

export default function KhmerSyntaxTreeDiagram({
  sentence,
  tree,
  defaultView = 'tree',
  compact = false,
}: KhmerSyntaxTreeDiagramProps) {
  const [viewType, setViewType] = useState<'tree' | 'box'>(defaultView);

  useEffect(() => {
    setViewType(defaultView);
  }, [defaultView, sentence]);

  const surfaceLeaves = collectSurfaceLeaves(tree);
  const leafWidths = surfaceLeaves.map((leaf) => {
    const clean = (leaf.word ?? '').trim();
    if (clean === 'Ø') return 54;
    return Math.max(58, clean.length * 9.5 + 24);
  });
  const leafSlots = new Map<SyntaxTreeNode, LeafSlot>();
  let cursorX = 18;
  surfaceLeaves.forEach((leaf, idx) => {
    const w = leafWidths[idx] ?? 78;
    leafSlots.set(leaf, {
      x: cursorX + w / 2,
      minX: cursorX + 6,
      maxX: cursorX + w - 6,
    });
    cursorX += w;
  });

  const totalWidth = Math.max(
    460,
    leafWidths.reduce((s, w) => s + w, 0) + 36
  );
  const maxDepth = getMaxDepth(tree);
  const rowGap = compact ? 48 : 54;
  const topPad = 24;
  const leafWordY = topPad + (maxDepth + 1) * rowGap + 24;
  const totalHeight = leafWordY + 26;

  const rootPositioned = buildLayout(tree, 0, leafSlots, {
    nodeId: 1,
  });
  const allNodes: PositionedNode[] = [];
  const allEdges: Array<{ from: PositionedNode; to: PositionedNode; isFrontedEdge: boolean }> = [];
  collectNodesAndEdges(rootPositioned, allNodes, allEdges, tree);

  return (
    <div className="rounded-xl border border-[#128ab6]/25 bg-[#F8FBFD] dark:bg-slate-950/60 dark:border-slate-700 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <span className="text-[11px] font-bold tracking-wide text-[#128ab6] dark:text-sky-300">
            គំនូសតាងវិភាគល្បះ ({viewType === 'tree' ? 'មែកធាង' : 'ប្រអប់'})
          </span>
          {sentence && (
            <p className="text-xs sm:text-sm font-bold text-stone-900 dark:text-white leading-relaxed">
              «{sentence}»
            </p>
          )}
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewType('tree')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewType === 'tree'
                ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            មែកធាង
          </button>
          <button
            type="button"
            onClick={() => setViewType('box')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewType === 'box'
                ? 'bg-[#06394d] text-white dark:bg-[#128ab6]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            ប្រអប់
          </button>
        </div>
      </div>

      {viewType === 'tree' ? (
        <div className="overflow-x-auto rounded-lg bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-2">
          <svg
            viewBox={`0 0 ${totalWidth} ${totalHeight}`}
            className="w-full h-auto min-w-[460px]"
            role="img"
            aria-label={sentence ? `មែកធាងល្បះ៖ ${sentence}` : 'មែកធាងវិភាគល្បះ'}
          >
            <defs>
              <marker
                id="khmer-tree-arrow"
                viewBox="0 0 10 10"
                refX="5"
                refY="6"
                markerWidth="5"
                markerHeight="5"
                orient="auto"
              >
                <path d="M 1 2 L 5 8 L 9 2 z" fill="#128ab6" />
              </marker>
            </defs>

            {/* Dashed sub-clause frames matching textbook embedded clause boxes (ឃ / ឃរណប / ឃ=ព) */}
            {allNodes
              .filter((n) => n.isClause && !n.isLeaf)
              .map((n) => {
                const boxX = n.minX - 4;
                const boxY = topPad + n.depth * rowGap - 18;
                const boxW = Math.max(60, n.maxX - n.minX + 8);
                const boxH = leafWordY - boxY + 12;
                return (
                  <rect
                    key={`clause-box-${n.id}`}
                    x={boxX}
                    y={boxY}
                    width={boxW}
                    height={boxH}
                    rx={8}
                    fill="rgba(242, 69, 112, 0.035)"
                    stroke="#f24570"
                    strokeOpacity={0.45}
                    strokeWidth={1.2}
                    strokeDasharray="4 3"
                  />
                );
              })}

            {/* Branch edges between syntactic labels */}
            {allEdges.map(({ from, to, isFrontedEdge }, idx) => {
              const y1 = topPad + from.depth * rowGap + 12;
              const y2 = topPad + to.depth * rowGap - 13;
              return (
                <line
                  key={`edge-${idx}`}
                  x1={from.x}
                  y1={y1}
                  x2={to.x}
                  y2={y2}
                  stroke={isFrontedEdge ? '#128ab6' : '#64748b'}
                  strokeWidth={isFrontedEdge ? 1.6 : 1.55}
                  strokeDasharray={isFrontedEdge ? '5 3' : undefined}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Vertical drop lines from each leaf POS node to the bottom word baseline */}
            {allNodes
              .filter((n) => n.isLeaf)
              .map((n) => {
                const yStart = topPad + n.depth * rowGap + 12;
                const yEnd = leafWordY - 17;
                return (
                  <line
                    key={`drop-${n.id}`}
                    x1={n.x}
                    y1={yStart}
                    x2={n.x}
                    y2={yEnd}
                    stroke={n.isEmptySymbol ? '#f24570' : '#128ab6'}
                    strokeWidth={1.45}
                    strokeDasharray={n.isEmptySymbol ? '3 2' : undefined}
                    markerEnd="url(#khmer-tree-arrow)"
                  />
                );
              })}

            {/* Node labels */}
            {allNodes.map((n) => {
              const cy = topPad + n.depth * rowGap;
              const boxW = estimateLabelWidth(n.label);
              const isClause = n.isClause || isClauseLabel(n.label);
              return (
                <g key={`lbl-${n.id}`}>
                  <rect
                    x={n.x - boxW / 2}
                    y={cy - 12}
                    width={boxW}
                    height={22}
                    rx={6}
                    className={
                      isClause
                        ? 'fill-rose-50 dark:fill-rose-950/70 stroke-rose-300 dark:stroke-rose-700'
                        : 'fill-sky-50 dark:fill-slate-800 stroke-sky-300 dark:stroke-slate-600'
                    }
                    strokeWidth={1}
                  />
                  <text
                    x={n.x}
                    y={cy + 3}
                    textAnchor="middle"
                    className={
                      isClause
                        ? 'fill-[#9f1239] dark:fill-rose-200 text-[11.5px] font-bold'
                        : 'fill-[#06394d] dark:fill-sky-200 text-[11.5px] font-bold'
                    }
                  >
                    {n.label}
                  </text>
                </g>
              );
            })}

            {/* Leaf word tokens aligned at the bottom */}
            {allNodes
              .filter((n) => n.isLeaf)
              .map((n) => (
                <text
                  key={`word-${n.id}`}
                  x={n.x}
                  y={leafWordY}
                  textAnchor="middle"
                  className={
                    n.isEmptySymbol
                      ? 'fill-[#f24570] dark:fill-rose-300 font-mono text-[13px] font-bold'
                      : 'fill-stone-900 dark:fill-white text-[12.5px] font-bold'
                  }
                >
                  {n.word}
                </text>
              ))}
          </svg>
        </div>
      ) : (
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[460px]">
            <BoxConstituentNode node={tree} isRoot />
          </div>
        </div>
      )}

      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
        កំណត់សម្គាល់៖ <strong>ល</strong> = ល្បះ · <strong>ឃ</strong> = ឃ្លា ·{' '}
        <strong>កន</strong> = កន្សោមនាម · <strong>កកិ</strong> = កន្សោមកិរិយា ·{' '}
        <strong>កមធ</strong> = កន្សោមមានធ្នាក់ · <strong>ន</strong> = នាម ·{' '}
        <strong>កិ</strong> = កិរិយាសព្ទ · <strong>ព</strong> = ពង្រីក ·{' '}
        <strong>កំ</strong> = កំណត់ · <strong>ស.ឈ</strong> = សព្វនាមឈ្នាប់ ·{' '}
        <strong>ឈ.ច / ឈ.ឃ</strong> = ឈ្នាប់ · <strong>Ø</strong> = ធាតុទទេ
      </p>
    </div>
  );
}
