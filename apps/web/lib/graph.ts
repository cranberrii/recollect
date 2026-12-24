/** Response of GET /api/v1/graph. See docs/adr/0002 for what these mean. */
export interface GraphNode {
  id: string;
  url: string;
  title: string | null;
  summary: string | null;
  favicon_url: string | null;
  topic: string;
  categories: string[];
}

export interface GraphLink {
  source: string;
  target: string;
  similarity: number;
}

export interface GraphData {
  topics: string[];
  nodes: GraphNode[];
  links: GraphLink[];
}

export function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function getTitle(node: GraphNode): string {
  return node.title || getDomain(node.url);
}

export interface TopicStyle {
  color: string;
  hollow: boolean;
}

// Checked for colour-blind separation between neighbours, in this order, on each
// theme's card background. No palette separates 11 hues, so later topics are
// neutral, and a text label always accompanies the colour.
const HUES = {
  light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
};
const NEUTRALS = {
  light: { strong: '#44403C', hollow: '#78716C', other: '#A8A29E' },
  dark: { strong: '#E7E5E4', hollow: '#A8A29E', other: '#78716C' },
};

export function getTopicStyle(topics: string[], topic: string, theme: 'light' | 'dark'): TopicStyle {
  const index = topics.indexOf(topic);
  const neutral = NEUTRALS[theme];
  if (index === -1 || index === topics.length - 1) return { color: neutral.other, hollow: false };
  if (index < HUES[theme].length) return { color: HUES[theme][index], hollow: false };
  return index === HUES[theme].length
    ? { color: neutral.strong, hollow: false }
    : { color: neutral.hollow, hollow: true };
}
