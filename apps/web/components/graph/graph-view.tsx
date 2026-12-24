'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ExternalLink, Loader2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useTheme } from '@/contexts/theme-context';
import { getDomain, getTitle, getTopicStyle, type GraphData, type GraphNode } from '@/lib/graph';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// The graph library needs a browser canvas.
const GraphCanvas = dynamic(() => import('./graph-canvas'), { ssr: false });

async function fetchGraph(): Promise<GraphData> {
  const { data: { session } } = await createClient().auth.getSession();
  const response = await fetch(`${API_URL}/api/v1/graph`, {
    headers: { Authorization: `Bearer ${session?.access_token}` },
  });
  if (!response.ok) throw new Error(`Graph request failed: ${response.status}`);
  return response.json();
}

const cardClass =
  'bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl';

export function GraphView() {
  const [data, setData] = useState<GraphData | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const openedFrom = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let isCurrent = true;
    setHasFailed(false);
    fetchGraph()
      .then((graph) => isCurrent && setData(graph))
      .catch((error) => {
        console.error(error);
        if (isCurrent) setHasFailed(true);
      });
    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  const select = useCallback((id: string | null) => {
    setSelectedId((current) => {
      if (id && !current) openedFrom.current = document.activeElement as HTMLElement | null;
      return id;
    });
    if (!id) openedFrom.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') select(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedId, select]);

  if (hasFailed) {
    return (
      <div role="alert" className={`${cardClass} p-8 text-center`}>
        <p className="text-sm text-surface-600 dark:text-surface-400">
          We couldn&apos;t load your graph. The server may still be starting up.
        </p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="focus-visible:focus-ring mt-4 px-4 py-2.5 rounded-xl text-sm font-medium bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-700 transition-colors"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div role="status" className={`${cardClass} h-[60vh] min-h-80 flex flex-col items-center justify-center gap-3`}>
        <Loader2 className="w-6 h-6 text-surface-400 animate-spin motion-reduce:animate-none" />
        <p className="text-sm text-surface-500 dark:text-surface-400">Loading your graph…</p>
      </div>
    );
  }

  if (data.nodes.length < 2) {
    return (
      <div className={`${cardClass} p-8 text-center`}>
        <p className="text-sm text-surface-600 dark:text-surface-400">
          Save at least two bookmarks to see how they connect.
        </p>
        <Link
          href="/dashboard"
          className="focus-visible:focus-ring inline-block mt-4 rounded text-sm font-semibold text-surface-800 dark:text-surface-200 hover:text-accent-700 dark:hover:text-accent-400 transition-colors"
        >
          Add a bookmark
        </Link>
      </div>
    );
  }

  const selected = data.nodes.find((node) => node.id === selectedId);

  return (
    <div className={selected ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-4 lg:items-start' : ''}>
      <div className="min-w-0">
        <div className={`${cardClass} relative h-[60vh] min-h-80 overflow-hidden`}>
          <GraphCanvas data={data} selectedId={selectedId} onSelect={select} />
        </div>
        <TopicList data={data} selectedId={selectedId} onSelect={select} />
      </div>
      {selected && <DetailsPanel data={data} node={selected} onSelect={select} />}
    </div>
  );
}

function TopicDot({ topics, topic }: { topics: string[]; topic: string }) {
  const { theme } = useTheme();
  const { color, hollow } = getTopicStyle(topics, topic, theme);
  return (
    <span
      aria-hidden
      className="inline-block w-2.5 h-2.5 rounded-full border-2 flex-shrink-0"
      style={{ borderColor: color, backgroundColor: hollow ? 'transparent' : color }}
    />
  );
}

interface SelectionProps {
  data: GraphData;
  onSelect: (id: string | null) => void;
}

function TopicList({ data, selectedId, onSelect }: SelectionProps & { selectedId: string | null }) {
  return (
    <div className="mt-6 space-y-6">
      {data.topics.map((topic) => {
        const nodes = data.nodes.filter((node) => node.topic === topic);
        if (nodes.length === 0) return null;
        return (
          <section key={topic}>
            <h3 className="flex items-center gap-2 font-display font-semibold text-base text-surface-900 dark:text-surface-100">
              <TopicDot topics={data.topics} topic={topic} />
              {topic}
              <span className="font-sans text-sm font-normal text-surface-500 dark:text-surface-400">{nodes.length}</span>
            </h3>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {nodes.map((node) => (
                <li key={node.id} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelect(node.id)}
                    aria-pressed={node.id === selectedId}
                    className={`focus-visible:focus-ring w-full text-left px-3 py-2 rounded-xl transition-colors ${
                      node.id === selectedId
                        ? 'bg-surface-200 dark:bg-surface-800'
                        : 'hover:bg-surface-100 dark:hover:bg-surface-800'
                    }`}
                  >
                    <span className="block truncate text-sm font-medium text-surface-700 dark:text-surface-300">
                      {getTitle(node)}
                    </span>
                    <span className="block truncate font-mono text-xs text-surface-500 dark:text-surface-400">
                      {getDomain(node.url)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function DetailsPanel({ data, node, onSelect }: SelectionProps & { node: GraphNode }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus here so keyboard and screen-reader users land on the new details.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [node.id]);

  const similar = useMemo(() => {
    const byId = new Map(data.nodes.map((n) => [n.id, n]));
    return data.links
      .filter((link) => link.source === node.id || link.target === node.id)
      .sort((a, b) => b.similarity - a.similarity)
      .map((link) => ({
        node: byId.get(link.source === node.id ? link.target : link.source)!,
        similarity: link.similarity,
      }));
  }, [data, node.id]);

  return (
    <aside
      aria-label="Bookmark details"
      className="fixed inset-x-0 bottom-0 z-30 max-h-[60vh] overflow-y-auto rounded-t-2xl lg:sticky lg:inset-auto lg:top-0 lg:max-h-[calc(100vh-8rem)] lg:rounded-2xl p-5 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 shadow-lifted"
    >
      <div className="flex items-start gap-3">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="flex-1 min-w-0 break-words font-display font-semibold text-lg leading-snug text-surface-900 dark:text-surface-100 outline-none"
        >
          {getTitle(node)}
        </h2>
        <button
          type="button"
          onClick={() => onSelect(null)}
          aria-label="Close details"
          className="focus-visible:focus-ring -mt-1 -mr-1 p-2 rounded-lg text-surface-400 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="mt-1 truncate font-mono text-xs text-surface-500 dark:text-surface-400">{getDomain(node.url)}</p>
      <p className="mt-3 flex items-center gap-2 text-sm text-surface-700 dark:text-surface-300">
        <TopicDot topics={data.topics} topic={node.topic} />
        {node.topic}
      </p>

      {node.summary && (
        <p className="mt-3 text-sm leading-relaxed text-surface-600 dark:text-surface-400">{node.summary}</p>
      )}

      {node.categories.length > 0 && (
        <ul aria-label="Categories" className="mt-3 flex flex-wrap gap-1.5">
          {node.categories.map((category) => (
            <li
              key={category}
              className="text-xs font-medium bg-sage-50 dark:bg-sage-900/30 text-sage-700 dark:text-sage-400 border border-sage-200 dark:border-sage-800 px-2 py-0.5 rounded-full"
            >
              {category}
            </li>
          ))}
        </ul>
      )}

      <a
        href={node.url}
        target="_blank"
        rel="noopener noreferrer"
        className="focus-visible:focus-ring mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-accent-500 hover:bg-accent-400 text-surface-950 shadow-soft transition-colors"
      >
        Open link
        <ExternalLink className="w-4 h-4" />
      </a>

      <h3 className="mt-5 font-display font-semibold text-base text-surface-900 dark:text-surface-100">Most similar</h3>
      {similar.length > 0 ? (
        <ul className="mt-1 -mx-2">
          {similar.map((item) => (
            <li key={item.node.id}>
              <button
                type="button"
                onClick={() => onSelect(item.node.id)}
                className="focus-visible:focus-ring w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left text-sm text-surface-700 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
              >
                <TopicDot topics={data.topics} topic={item.node.topic} />
                <span className="flex-1 min-w-0 truncate">{getTitle(item.node)}</span>
                <span className="font-mono text-xs tabular-nums text-surface-500 dark:text-surface-400">
                  {Math.round(item.similarity * 100)}%
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
          Not compared yet, because this bookmark has no readable content or is still being processed.
        </p>
      )}
    </aside>
  );
}
