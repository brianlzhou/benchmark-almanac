// Benchmark makers, split into the organizations they name, with a lab page where one of them is a lab we
// track. "Princeton NLP + OpenAI" is two makers, "Qwen Team, Alibaba Group" and "xAI (SpaceXAI)" are one lab.
// The rules for splitting a maker field and naming its page are in maker-slug.ts, which the sitemap shares.
import { benchmarks, labs } from './data.ts';
import { buildLabLookup, labOfWith, makerIdWith, makerPartsWith, type MakerPart } from './maker-slug.ts';

export type { MakerPart };

const LAB_BY_NAME = buildLabLookup(labs);

/** The lab an organization name belongs to: an exact name or alias, or a name that starts with one ("Google Research"). */
export const labOf = (org: string): string | undefined => labOfWith(org, LAB_BY_NAME);

/** The maker field as parts, each with its lab when it has one, and the separator that came before it. */
export const makerParts = (org: string): MakerPart[] => makerPartsWith(org, LAB_BY_NAME);

// One page per organization that made two or more records. The id comes from the organization's name without its
// note in parentheses, so "MathArena (ETH Zurich SRI Lab)" and "MathArena (ETH Zurich SRI Lab and INSAIT)" share
// one, and a lab takes its lab id. "X with Y" counts toward X, the lead maker.
// names the catalog writes with a note that a page title shouldn't drop or keep
const TITLE: Record<string, string> = { arena: 'Arena (formerly LMArena)', designarena: 'Design Arena' };

/** The maker page id an organization name belongs to, or none for a name that isn't an organization. */
export const makerId = (text: string): string | undefined => makerIdWith(text, LAB_BY_NAME);

export interface Maker {
  id: string;
  /** The lab's name, or the spelling the catalog uses most for this maker. */
  name: string;
  lab?: string;
  /** Every record it made or helped make, in catalog order. */
  ids: string[];
}

const spellings = new Map<string, Map<string, number>>();
const made = new Map<string, string[]>();
for (const b of benchmarks) {
  for (const id of new Set(makerParts(b.org ?? '').map((p) => makerId(p.text)).filter((x): x is string => !!x))) made.set(id, [...(made.get(id) ?? []), b.id]);
  for (const p of makerParts(b.org ?? '')) {
    const id = makerId(p.text);
    if (!id) continue;
    const m = spellings.get(id) ?? new Map<string, number>();
    const text = p.text.replace(/^and /, '').replace(/\(.*?\)/g, '').replace(/ with .*$/, '').replace(/\s+/g, ' ').trim();
    m.set(text, (m.get(text) ?? 0) + 1);
    spellings.set(id, m);
  }
}
const labName = new Map(labs.map((l) => [l.id, l.name]));
/** Makers with a page: two or more records. */
export const makers = new Map<string, Maker>(
  [...made]
    .filter(([, ids]) => ids.length >= 2)
    .map(([id, ids]) => {
      const lab = labName.has(id) ? id : undefined;
      const name = TITLE[id] ?? (lab ? labName.get(id)! : [...spellings.get(id)!].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0]);
      return [id, { id, name, lab, ids }];
    }),
);

/** Where a maker's name links: its maker page, else its lab page, else undefined. */
export function makerHref(text: string): string | undefined {
  const id = makerId(text);
  if (id && makers.has(id)) return `/makers/${id}/`;
  const lab = labOf(text);
  return lab ? `/labs/${lab}/` : undefined;
}
