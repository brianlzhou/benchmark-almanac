// Public Gradio tables are read without authenticating to their private backing datasets.
import { text } from '../html.ts';
export interface GradioTable { headers: string[]; data: unknown[][]; path: string[] }
interface Component { id: number; type: string; props: { label?: string; value?: { headers?: string[]; data?: unknown[][] } } }
interface Layout { id?: number; children?: Layout[] }
export function gradioTables(config: { components: Component[]; layout: Layout }): GradioTable[] {
  const components = new Map(config.components.map(c => [c.id, c]));
  const tables: GradioTable[] = [];
  function walk(node: Layout, path: string[]) {
    const c = node.id === undefined ? undefined : components.get(node.id);
    const next = c?.props.label ? [...path, c.props.label] : path;
    if (c?.type === 'dataframe') {
      const v = c.props.value;
      if (!Array.isArray(v?.headers) || !Array.isArray(v?.data)) throw new Error('Gradio table has no public value');
      tables.push({ headers: v.headers.map(h => h.replace(/\s+/g, ' ').trim()), data: v.data, path: next });
    }
    for (const child of node.children ?? []) walk(child, next);
  }
  walk(config.layout, []);
  if (!tables.length) throw new Error('No public Gradio tables');
  return tables;
}
export function numeric(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Invalid numeric score: ${String(value)}`);
  return value;
}
export function modelText(value: unknown): string {
  const raw = String(value ?? '');
  // A second anchor links the paper. It is not part of the model's name.
  return text(raw.replace(/<a\b[^>]*title="Read paper"[^>]*>[\s\S]*?<\/a>/g, '')).trim();
}
