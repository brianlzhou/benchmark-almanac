import type { Benchmark } from './types.ts';

// The Spaces reader drops a terminal leaderboard label from the display name only.
// Keep the full, case-sensitive owner and slug for identity, including that suffix.
export const spaceName = (slug: string) => slug.replace(/[-_ ]+leaderboards?$/i, '');
const root = (url?: string | null) => url?.match(/^https:\/\/huggingface\.co\/spaces\/([\w.-]+\/[\w.-]+)\/?$/)?.[1];
const label = (name: string) => spaceName(name.trim()).toLowerCase().replace(/[-_ ]+/g, ' ');

interface Find {
  name: string;
  title?: string;
  url?: string;
  org?: string;
  feeds?: string[];
  curated?: unknown[];
  registries?: unknown[];
  introduced?: boolean;
  sameNameAs?: string;
  arxiv?: string;
  repo?: string;
  site?: string;
}

/** Match only the Space itself, never a paper, a new launch or a task hosted on the same board. */
export function spaceLookup(benchmarks: Benchmark[], rejected: { name: string; url?: string | null }[]) {
  const records = new Map<string, Benchmark | null>();
  function add(url: string | null | undefined, b: Benchmark) {
    const id = root(url);
    if (!id) return;
    // A site and leaderboard can point to one Space. A board shared by several records is ambiguous.
    records.set(id, records.has(id) && records.get(id) !== b ? null : b);
  }
  for (const b of benchmarks) {
    add(b.links?.site, b);
    add(b.links?.leaderboard, b);
  }
  for (const r of rejected) add(r.url, { id: 'left-out:' + r.url, name: r.name });

  return (c: Find): string | undefined => {
    if (c.introduced || c.sameNameAs || c.arxiv || c.repo || c.site || c.curated?.length || c.registries?.length ||
        (c.feeds && (c.feeds.length !== 1 || c.feeds[0] !== 'Hugging Face Spaces'))) return;
    const id = root(c.url);
    const b = id && records.get(id);
    if (!id || !b) return;
    const [owner, slug] = id.split('/');
    const name = label(slug);
    const title = c.title?.match(/^(.+) \(Hugging Face Space, \d+ likes\)$/)?.[1];
    if (spaceName(slug) === slug || owner !== c.org || !title || label(title) !== name || label(c.name) !== name) return;
    const words = name.split(' ');
    if (b.version && !words.includes(b.version.toLowerCase())) return;

    const names = [b.name, ...(b.aliases ?? [])].map(label);
    if (names[0].split(' ').some((w) => /^(?:20\d{2}|v\d+(?:\.\d+)*)$/.test(w) && !words.includes(w))) return;
    if (names.includes(name)) return b.id;
    if (b.id.startsWith('left-out:')) return;
    // Some catalog labels include the Space owner ("Salesforce CRM LLM Leaderboard"),
    // or spell out an acronym that is also the record id ("S1MB (System One Mosaic Benchmark)").
    if (names.includes(owner.toLowerCase() + ' ' + name)) return b.id;
    if (b.id === name && names[0].startsWith(name + ' (') && names[0].endsWith(' benchmark)')) return b.id;
    // "2026 BEHAVIOR Challenge" names the owner between the edition and the task.
    const edition = /^(\d{4}) (.+)$/.exec(name);
    if (edition && edition[1] === b.version && names.includes([b.version, owner.split('-')[0].toLowerCase(), edition[2]].join(' '))) return b.id;
  };
}
