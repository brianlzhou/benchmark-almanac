// A find we left out can come into the catalog later, when it clears the bar or when a second reading finds that the
// first one was wrong. data/reviewed.json keeps both decisions. The "What we left out" page shows only the finds that
// are still out.
interface Row { name: string; url?: string | null }
interface Cataloged { name: string; aliases?: string[]; links?: Record<string, string | null | undefined> }

const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const paper = (url?: string | null) => url?.match(/(?:arxiv\.org\/(?:abs|pdf|html)|huggingface\.co\/papers)\/(\d{4}\.\d{4,5})/)?.[1];
/** A name as written, without its gloss in brackets, and up to its colon ("SimBench: Benchmarking ..."). */
const forms = (name: string) => [name, name.replace(/\s*\([^)]*\)/g, ''), name.split(/[:(]/)[0]].map(key).filter((k) => k.length > 1);

/** Tells whether a left-out find is a catalog record by now: the same arXiv paper and the same name. */
export function graduatedLookup(benchmarks: Cataloged[]): (row: Row) => boolean {
  const names = new Map<string, Set<string>>();
  for (const b of benchmarks) {
    const id = paper(b.links?.paper);
    if (!id) continue;
    const set = names.get(id) ?? new Set<string>();
    for (const n of [b.name, ...(b.aliases ?? [])]) for (const f of forms(n)) set.add(f);
    names.set(id, set);
  }
  return (row) => {
    const set = names.get(paper(row.url) ?? '');
    return !!set && forms(row.name).some((f) => set.has(f));
  };
}
