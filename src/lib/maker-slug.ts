// How a benchmark's maker field splits into organizations, and the page id each organization gets. These take the
// lab names as an argument and import no data, so src/lib/makers.ts (the pages) and scripts/lib/sitemap-meta.ts
// (the sitemap, loaded by astro.config.mjs before the site's modules exist) share one set of rules.

export const normMaker = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Every lab name and alias, normalized, with its lab id. */
export function buildLabLookup(labs: { id: string; name: string; aliases?: string[] }[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const l of labs) for (const n of [l.name, ...(l.aliases ?? [])]) if (normMaker(n)) map.set(normMaker(n), l.id);
  return map;
}

/** The lab an organization name belongs to: an exact name or alias, or a name that starts with one ("Google Research"). */
export function labOfWith(org: string, labByName: Map<string, string>): string | undefined {
  const n = normMaker(org);
  if (!n) return undefined;
  if (labByName.has(n)) return labByName.get(n);
  const words = n.split(' ');
  for (let k = words.length - 1; k >= 1; k--) {
    const id = labByName.get(words.slice(0, k).join(' '));
    if (id) return id;
  }
  return undefined;
}

export interface MakerPart {
  text: string;
  sep: string;
  lab?: string;
}

const HOLD = '⁣';
const KEEP_AND = /\b(Science|Sciences|Finance|Arts|Engineering|Research|Information) and (Technology|Economics|Engineering|Sciences?|Design|Development|Artificial Intelligence Laboratory)\b/g;

/** The maker field as parts, each with its lab when it has one, and the separator that came before it. */
export function makerPartsWith(org: string, labByName: Map<string, string>): MakerPart[] {
  const re = /(\s\+\s|,\s|\sand\s|\s&\s|\s\/\s)/;
  // "University of Science and Technology of China" is one name: its "and" is held out of the split
  const held = org.replace(KEEP_AND, `$1${HOLD}and${HOLD}$2`);
  const back = (s: string) => s.replaceAll(HOLD, ' ');
  // the separators inside "(…)" belong to the note, so only the text outside it is split
  const bare = held.replace(/\(.*?\)/g, '');
  if (!re.test(bare)) return [{ text: org, sep: '', lab: labOfWith(org, labByName) }];
  const out: MakerPart[] = [];
  const bits = held.split(re).map(back);
  for (let i = 0; i < bits.length; i += 2) out.push({ text: bits[i], sep: i ? bits[i - 1] : '', lab: labOfWith(bits[i], labByName) });
  return out;
}

// SAME joins renames by hand.
const SAME: Record<string, string> = {
  // LMSYS ran Chatbot Arena, which became LMArena and then Arena
  lmsys: 'arena',
  lmarena: 'arena',
  // Arcada Labs runs Design Arena
  'arcada labs': 'designarena',
  'shanghai ai laboratory': 'shanghai-ai-lab',
};
// words that name no organization: "OpenAI and collaborators", "Amber Stubbs and colleagues", "OpenAgents and
// university collaborators", "Hendrycks et al."
const GENERIC = /^(?:(?:university|academic|community|industry|partner|external|other) )?(?:colleagues|collaborators|others|coauthors|co authors|contributors|partners|institutions|community)$|\bet al\b/;

/** The maker page id an organization name belongs to, or none for a name that isn't an organization. */
export function makerIdWith(text: string, labByName: Map<string, string>): string | undefined {
  const lab = labOfWith(text, labByName);
  if (lab) return lab;
  // "A, B, and C" splits into "A", "B" and "and C"; an accent folds to its letter, so "Håvard" is "havard"
  const n = normMaker(text.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''))
    .replace(/^and /, '')
    .replace(/ with .*$/, '');
  if (!n || GENERIC.test(n)) return undefined;
  return (SAME[n] ?? n).replace(/ /g, '-');
}
