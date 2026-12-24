'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D, { type ForceGraphMethods, type NodeObject } from 'react-force-graph-2d';
import { Maximize } from 'lucide-react';
import { useTheme } from '@/contexts/theme-context';
import { getTitle, getTopicStyle, type GraphData, type GraphNode } from '@/lib/graph';

type CanvasNode = NodeObject<GraphNode>;
interface CanvasLink {
  source: string | CanvasNode;
  target: string | CanvasNode;
  similarity: number;
}

interface GraphCanvasProps {
  data: GraphData;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

const NODE_RADIUS = 6;
const FIT_PADDING = 56;
const NARROW_WIDTH = 640;
const MAX_FIT_ZOOM = 2;
const FONT = '"DM Sans", system-ui, sans-serif';
const INK = {
  light: { text: '#1C1917', halo: '#FFFFFF', line: '87, 83, 78', selected: '#F59E0B' },
  dark: { text: '#F5F5F4', halo: '#1C1917', line: '214, 211, 209', selected: '#FBBF24' },
};

/** Places topics around an ellipse, giving larger topics more room. */
function getTopicAnchors(data: GraphData, aspect: number) {
  const present = data.topics
    .map((topic) => ({ topic, count: data.nodes.filter((n) => n.topic === topic).length }))
    .filter(({ count }) => count > 0)
    .map(({ topic, count }) => ({ topic, size: 30 + 13 * Math.sqrt(count) }));
  const total = present.reduce((sum, { size }) => sum + size, 0);
  const radius = present.length > 1 ? Math.max(total / Math.PI, 70) : 0;
  const stretch = Math.sqrt(Math.min(Math.max(aspect, 0.6), 1.8));

  const anchors = new Map<string, { x: number; y: number }>();
  let angle = -Math.PI / 2;
  for (const { topic, size } of present) {
    const sweep = (size / total) * 2 * Math.PI;
    // The first topic is centred at the top, so start half a sweep back.
    const middle = angle + sweep / 2 - (present[0].size / total) * Math.PI;
    anchors.set(topic, {
      x: Math.cos(middle) * radius * stretch,
      y: (Math.sin(middle) * radius) / stretch,
    });
    angle += sweep;
  }
  return anchors;
}

const idOf = (end: string | CanvasNode) => (typeof end === 'object' ? end.id : end);

export default function GraphCanvas({ data, selectedId, onSelect }: GraphCanvasProps) {
  const { theme } = useTheme();
  const ink = INK[theme];
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<ForceGraphMethods<CanvasNode, CanvasLink>>();
  const hasSettled = useRef(false);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ width, height });
    });
    observer.observe(containerRef.current!);
    return () => observer.disconnect();
  }, []);

  // Lay out once, for the first measured shape; later resizes only refit.
  const [aspect, setAspect] = useState<number | null>(null);
  useEffect(() => {
    if (size && aspect === null) setAspect(size.width / size.height);
  }, [size, aspect]);

  // The library writes positions onto these objects, so give it copies.
  const { graphData, anchors } = useMemo(() => {
    const anchors = getTopicAnchors(data, aspect ?? 1);
    const placed: Record<string, number> = {};
    const nodes: CanvasNode[] = data.nodes.map((node) => {
      const i = (placed[node.topic] = (placed[node.topic] ?? 0) + 1);
      const anchor = anchors.get(node.topic)!;
      // Start on a sunflower spiral around the topic, so layouts are repeatable.
      return {
        ...node,
        x: anchor.x + 9 * Math.sqrt(i) * Math.cos(i * 2.4),
        y: anchor.y + 9 * Math.sqrt(i) * Math.sin(i * 2.4),
      };
    });
    const links: CanvasLink[] = data.links.map((link) => ({ ...link }));
    return { graphData: { nodes, links }, anchors };
  }, [data, aspect]);

  const isReady = size !== null && aspect !== null;

  useEffect(() => {
    const graph = graphRef.current;
    if (!isReady || !graph) return;
    let nodes: CanvasNode[] = graphData.nodes;
    const pullToTopic = (alpha: number) => {
      for (const node of nodes) {
        const anchor = anchors.get(node.topic)!;
        node.vx = (node.vx ?? 0) + (anchor.x - node.x!) * 0.25 * alpha;
        node.vy = (node.vy ?? 0) + (anchor.y - node.y!) * 0.25 * alpha;
      }
    };
    pullToTopic.initialize = (all: CanvasNode[]) => {
      nodes = all;
    };
    hasSettled.current = false;
    graph.d3Force('topic', pullToTopic);
    graph.d3Force('center', null);
    graph.d3Force('charge')?.strength(-45).distanceMax(90);
    // Links barely pull: topics set the layout, lines show what crosses it.
    graph.d3Force('link')?.strength(0.02);
    graph.d3ReheatSimulation();
  }, [isReady, graphData, anchors]);

  const fit = useCallback(() => {
    const graph = graphRef.current;
    if (!graph) return;
    graph.zoomToFit(0, containerRef.current!.clientWidth < NARROW_WIDTH ? FIT_PADDING / 2 : FIT_PADDING);
    // Two or three bookmarks would otherwise fill the canvas.
    if (graph.zoom() > MAX_FIT_ZOOM) graph.zoom(MAX_FIT_ZOOM);
  }, []);

  useEffect(() => {
    if (hasSettled.current) fit();
  }, [size, fit]);

  const handleEngineStop = () => {
    // Also fires after a drag, when refitting would undo the user's view.
    if (hasSettled.current) return;
    hasSettled.current = true;
    fit();
  };

  const neighbours = useMemo(() => {
    const ids = new Set<string>();
    if (selectedId) {
      ids.add(selectedId);
      for (const { source, target } of data.links) {
        if (source === selectedId) ids.add(target);
        if (target === selectedId) ids.add(source);
      }
    }
    return ids;
  }, [data.links, selectedId]);

  // Scores sit close together, so spread them over the range actually present.
  const strengthOf = useMemo(() => {
    const scores = data.links.map((l) => l.similarity);
    const min = Math.min(...scores);
    const range = Math.max(...scores) - min;
    return (link: CanvasLink) => (range > 0 ? (link.similarity - min) / range : 0.5);
  }, [data.links]);

  const isSelectedLink = (link: CanvasLink) =>
    selectedId !== null && (idOf(link.source) === selectedId || idOf(link.target) === selectedId);

  const drawText = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, scale: number) => {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4 / scale;
    ctx.strokeStyle = ink.halo;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = ink.text;
    ctx.fillText(text, x, y);
  };

  const drawNode = (node: CanvasNode, ctx: CanvasRenderingContext2D, scale: number) => {
    const style = getTopicStyle(data.topics, node.topic, theme);
    const isSelected = node.id === selectedId;
    const radius = isSelected || node.id === hoveredId ? NODE_RADIUS * 1.35 : NODE_RADIUS;

    ctx.globalAlpha = selectedId && !neighbours.has(node.id) ? 0.25 : 1;
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(node.x!, node.y!, radius + 4, 0, 2 * Math.PI);
      ctx.fillStyle = ink.selected;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(node.x!, node.y!, radius, 0, 2 * Math.PI);
    ctx.fillStyle = style.hollow ? ink.halo : style.color;
    ctx.fill();
    ctx.lineWidth = style.hollow ? 2.5 : 2 / scale;
    ctx.strokeStyle = style.hollow ? style.color : ink.halo;
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  const drawLabels = (ctx: CanvasRenderingContext2D, scale: number) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    const groups = new Map<string, CanvasNode[]>();
    for (const node of graphData.nodes) {
      groups.set(node.topic, [...(groups.get(node.topic) ?? []), node]);
    }
    ctx.font = `600 ${12 / scale}px ${FONT}`;
    const lineHeight = 14 / scale;
    const gap = NODE_RADIUS + 6 / scale;
    // From the canvas, not graphRef: the first frame is drawn before the ref is set.
    const { a: zoom, e: offsetX } = ctx.getTransform();
    const left = -offsetX / zoom;
    const right = (ctx.canvas.width - offsetX) / zoom;
    const placed: Array<{ x: number; y: number; width: number; height: number }> = [];
    groups.forEach((nodes, topic) => {
      const lines = size!.width < NARROW_WIDTH ? topic.split(/ (?=& )/) : [topic];
      const width = Math.max(...lines.map((line) => ctx.measureText(line).width));
      const height = lines.length * lineHeight;
      const ys = nodes.map((n) => n.y!);

      // Keep labels of visible topics inside the canvas.
      const centre = nodes.reduce((sum, n) => sum + n.x!, 0) / nodes.length;
      const margin = width / 2 + 6 / scale;
      const isVisible = centre > left && centre < right;
      const x = isVisible
        ? Math.max(left + margin, Math.min(centre, right - margin))
        : centre;

      // Above the topic. Below it if a label is in the way there and nothing is
      // below: next to another topic's nodes, it would seem to name those.
      const above = Math.min(...ys) - gap;
      const below = Math.max(...ys) + gap + height;
      const overlapsLabel = (bottom: number) =>
        placed.some(
          (box) =>
            Math.abs(box.x - x) < (box.width + width) / 2 + 4 / scale &&
            bottom > box.y - box.height &&
            bottom - height < box.y
        );
      const isNearNodes = graphData.nodes.some(
        (n) =>
          n.topic !== topic &&
          Math.abs(n.x! - x) < width / 2 + gap &&
          n.y! > below - height &&
          n.y! < below + height + gap
      );
      const y = overlapsLabel(above) && !overlapsLabel(below) && !isNearNodes ? below : above;
      placed.push({ x, y, width, height });
      lines.forEach((line, i) => drawText(ctx, line, x, y - (lines.length - 1 - i) * lineHeight, scale));
    });

    const hovered = graphData.nodes.find((n) => n.id === hoveredId);
    if (hovered) {
      const title = getTitle(hovered);
      ctx.font = `500 ${13 / scale}px ${FONT}`;
      ctx.textBaseline = 'top';
      drawText(
        ctx,
        title.length > 60 ? `${title.slice(0, 59)}…` : title,
        hovered.x!,
        hovered.y! + NODE_RADIUS * 1.35 + 5 / scale,
        scale
      );
    }
  };

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Graph of ${data.nodes.length} bookmarks arranged by topic. The same bookmarks are listed below.`}
      className="absolute inset-0"
    >
      {isReady && (
        <>
          <ForceGraph2D<GraphNode, CanvasLink>
            ref={graphRef as never}
            width={size.width}
            height={size.height}
            graphData={graphData}
            maxZoom={4}
            // Settle before the first paint: nothing moves on screen.
            warmupTicks={200}
            cooldownTicks={0}
            onEngineStop={handleEngineStop}
            nodeLabel={() => ''}
            nodeCanvasObject={drawNode}
            nodePointerAreaPaint={(node, color, ctx) => {
              ctx.fillStyle = color;
              ctx.beginPath();
              ctx.arc(node.x!, node.y!, NODE_RADIUS * 2, 0, 2 * Math.PI);
              ctx.fill();
            }}
            linkWidth={(link) => (isSelectedLink(link as CanvasLink) ? 1.5 : 0.5) + 2 * strengthOf(link as CanvasLink)}
            linkColor={(link) => {
              const strength = strengthOf(link as CanvasLink);
              if (isSelectedLink(link as CanvasLink)) return `rgba(${ink.line}, ${0.6 + 0.4 * strength})`;
              return `rgba(${ink.line}, ${selectedId ? 0.06 : 0.12 + 0.4 * strength})`;
            }}
            onRenderFramePost={drawLabels}
            onNodeHover={(node) => setHoveredId(node ? node.id : null)}
            onNodeClick={(node) => onSelect(node.id)}
            onBackgroundClick={() => onSelect(null)}
          />
          <button
            type="button"
            onClick={fit}
            aria-label="Fit graph to view"
            title="Fit graph to view"
            className="focus-visible:focus-ring absolute bottom-3 right-3 p-2 rounded-lg bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-500 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100 shadow-soft transition-colors"
          >
            <Maximize className="w-4 h-4" />
          </button>
        </>
      )}
    </div>
  );
}
