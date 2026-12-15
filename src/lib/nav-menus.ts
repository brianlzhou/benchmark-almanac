// The header's preview menus, after Hansard's site menus and Artificial Analysis's: a tab still links to its own page,
// and pointing at it (or tabbing to it) opens a panel with each page under it as a small preview plot, a name and a
// few words. The previews are sketches in the site's palette, drawn at 64 by 40, not live data.

export interface NavItem {
  href: string;
  name: string;
  line: string;
  /** The preview, as the inside of a 64 by 40 SVG. */
  art: string;
}
export interface NavMenu {
  /** The tab whose link opens this menu. */
  href: string;
  title: string;
  items: NavItem[];
  /** Pages under the tab, so it stays lit on each. */
  under: string[];
}

const C1 = 'var(--lab-openai)';
const C2 = 'var(--lab-anthropic)';
const C3 = 'var(--lab-google)';
const INK = 'var(--ink-4)';
const base = `<line x1="4" x2="60" y1="35" y2="35" stroke="${INK}" stroke-width="1"/>`;
const bars = (hs: number[], colors: string[], w = 5, gap = 2, group = 3) =>
  hs
    .map((h, i) => {
      const x = 6 + i * (w + gap) + Math.floor(i / group) * 4;
      return `<rect x="${x}" y="${35 - h}" width="${w}" height="${h}" rx="1" fill="${colors[i % colors.length]}"/>`;
    })
    .join('');

const ART = {
  compare: base + bars([22, 18, 25, 14, 12, 17, 27, 24, 20], [C1, C2, C3]),
  build:
    [9, 20, 31]
      .map((y, i) => `<line x1="8" x2="56" y1="${y}" y2="${y}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><line x1="8" x2="${[40, 22, 48][i]}" y1="${y}" y2="${y}" stroke="${[C1, C2, C3][i]}" stroke-width="2" stroke-linecap="round"/><circle cx="${[40, 22, 48][i]}" cy="${y}" r="3.4" fill="var(--bg)" stroke="${[C1, C2, C3][i]}" stroke-width="1.6"/>`)
      .join(''),
  progress:
    base +
    `<path d="M6 28H18V22H30V19H44V12H58" fill="none" stroke="${C1}" stroke-width="1.8"/><path d="M6 33H22V29H36V24H48V20H58" fill="none" stroke="${C2}" stroke-width="1.8"/><circle cx="44" cy="12" r="2.2" fill="${C1}"/><circle cx="48" cy="20" r="2.2" fill="${C2}"/>`,
  gap:
    base +
    `<path d="M6 30H16V24H28V17H40V12H58V12" fill="none" stroke="${C1}" stroke-width="1.8"/><path d="M6 33H20V29H34V25H46V20H58" fill="none" stroke="${C2}" stroke-width="1.8" stroke-dasharray="3 2"/><path d="M46 12H58V20H46Z" fill="${C1}" opacity="0.14"/>`,
  perplexity:
    base +
    `<path d="M8 10C20 13 30 18 38 24S50 31 58 32" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="3 2"/>` +
    [
      [12, 11, C1],
      [20, 14, C2],
      [27, 17, C1],
      [33, 21, C2],
      [40, 25, C1],
      [47, 28, C2],
    ]
      .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${c}"/>`)
      .join('') +
    `<circle cx="53" cy="30" r="2.6" fill="var(--bg)" stroke="${C3}" stroke-width="1.4"/>`,
  timeMachine:
    `<line x1="6" x2="58" y1="28" y2="28" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` +
    [10, 18, 26, 34, 42, 50].map((x) => `<line x1="${x}" x2="${x}" y1="25" y2="31" stroke="${INK}" stroke-width="1"/>`).join('') +
    `<line x1="6" x2="38" y1="28" y2="28" stroke="${C1}" stroke-width="2" stroke-linecap="round"/><circle cx="38" cy="28" r="4" fill="var(--bg)" stroke="${C1}" stroke-width="1.8"/><rect x="26" y="7" width="24" height="10" rx="3" fill="${C1}" opacity="0.18"/><rect x="30" y="11" width="16" height="2" rx="1" fill="${C1}"/>`,
  sql:
    `<rect x="6" y="6" width="52" height="28" rx="3" fill="none" stroke="${INK}" stroke-width="1"/><rect x="6" y="6" width="52" height="7" rx="3" fill="${C3}" opacity="0.35"/>` +
    [17, 23, 29].map((y) => `<line x1="10" x2="54" y1="${y}" y2="${y}" stroke="${INK}" stroke-width="1"/>`).join('') +
    `<line x1="24" x2="24" y1="6" y2="34" stroke="${INK}" stroke-width="1"/><line x1="42" x2="42" y1="6" y2="34" stroke="${INK}" stroke-width="1"/>`,
  reporting: base + bars([10, 16, 21, 27, 24, 30], [C1, C1, C2, C2, C3, C3], 6, 3, 2),
  evals:
    base +
    `<path d="M6 34C16 33 22 30 30 24S46 10 58 8" fill="none" stroke="${C3}" stroke-width="1.8"/><path d="M6 34C18 34 30 32 40 28S52 22 58 21" fill="none" stroke="${C2}" stroke-width="1.8" stroke-dasharray="3 2"/>`,
  frontier:
    base +
    [
      [10, 30],
      [16, 26],
      [22, 27],
      [28, 20],
      [34, 22],
      [40, 15],
      [46, 17],
      [52, 9],
    ]
      .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${[C1, C2, C3][i % 3]}"/>`)
      .join('') +
    `<path d="M8 30H16V26H28V20H40V15H52V9H58" fill="none" stroke="var(--ink-2)" stroke-width="1.2"/>`,
  models:
    `<rect x="6" y="8" width="52" height="7" rx="2" fill="${INK}" opacity="0.5"/><rect x="6" y="8" width="34" height="7" rx="2" fill="${C1}"/><rect x="6" y="19" width="52" height="7" rx="2" fill="${INK}" opacity="0.5"/><rect x="6" y="19" width="20" height="7" rx="2" fill="${C2}"/><rect x="6" y="30" width="52" height="4" rx="2" fill="${INK}" opacity="0.5"/><rect x="6" y="30" width="42" height="4" rx="2" fill="${C3}"/>`,
  claims:
    `<line x1="8" x2="56" y1="34" y2="6" stroke="${INK}" stroke-width="1" stroke-dasharray="2.5 2"/>` +
    [
      [18, 28, C2],
      [26, 26, C2],
      [34, 24, C2],
      [40, 21, C2],
      [48, 17, C2],
      [24, 20, C3],
      [32, 15, C3],
      [42, 11, C3],
      [30, 21, C1],
      [46, 12, C1],
    ]
      .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.1" fill="${c}"/>`)
      .join(''),
  cards:
    `<rect x="8" y="8" width="15" height="24" rx="2.5" fill="none" stroke="${INK}" stroke-width="1.2"/><rect x="11" y="12" width="9" height="2.5" rx="1" fill="${C1}"/><line x1="11" x2="20" y1="19" y2="19" stroke="${INK}" stroke-width="1.2"/><line x1="11" x2="18" y1="24" y2="24" stroke="${INK}" stroke-width="1.2"/>` +
    `<rect x="25" y="6" width="15" height="26" rx="2.5" fill="none" stroke="${INK}" stroke-width="1.2"/><rect x="28" y="10" width="9" height="2.5" rx="1" fill="${C2}"/><line x1="28" x2="37" y1="17" y2="17" stroke="${INK}" stroke-width="1.2"/><line x1="28" x2="35" y1="22" y2="22" stroke="${INK}" stroke-width="1.2"/>` +
    `<rect x="42" y="9" width="15" height="23" rx="2.5" fill="none" stroke="${INK}" stroke-width="1.2"/><rect x="45" y="13" width="9" height="2.5" rx="1" fill="${C3}"/><line x1="45" x2="54" y1="20" y2="20" stroke="${INK}" stroke-width="1.2"/><line x1="45" x2="52" y1="25" y2="25" stroke="${INK}" stroke-width="1.2"/>`,
  recent:
    base +
    [
      [10, 8, INK],
      [18, 12, INK],
      [26, 10, INK],
      [34, 15, INK],
      [42, 20, C1],
      [50, 26, C3],
    ]
      .map(([x, h, c]) => `<rect x="${x}" y="${35 - Number(h)}" width="5" height="${h}" rx="1.2" fill="${c}"/>`)
      .join(''),
  leftOut:
    [10, 20, 30]
      .map(
        (y, i) =>
          `<rect x="8" y="${y - 3}" width="${[28, 22, 32][i]}" height="5" rx="1.5" fill="${INK}" opacity="0.65"/>` +
          `<path d="M46 ${y - 2.5}l5 5M51 ${y - 2.5}l-5 5" stroke="${i === 1 ? C2 : INK}" stroke-width="1.5" stroke-linecap="round"/>`,
      )
      .join(''),
  views:
    [
      [8, 7, C1],
      [34, 7, C2],
      [8, 22, C3],
      [34, 22, INK],
    ]
      .map(
        ([x, y, c]) =>
          `<rect x="${x}" y="${y}" width="22" height="11" rx="2.5" fill="none" stroke="${INK}" stroke-width="1.1"/><rect x="${Number(x) + 3}" y="${Number(y) + 3}" width="9" height="2.5" rx="1" fill="${c}"/><line x1="${Number(x) + 3}" x2="${Number(x) + 18}" y1="${Number(y) + 8}" y2="${Number(y) + 8}" stroke="${INK}" stroke-width="1"/>`,
      )
      .join(''),
  audits:
    `<path d="M10 11l2.5 2.5 4.5-5" fill="none" stroke="${C3}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><line x1="22" x2="54" y1="11" y2="11" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M10 21l2.5 2.5 4.5-5" fill="none" stroke="${C3}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><line x1="22" x2="48" y1="21" y2="21" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` +
    `<circle cx="13" cy="30" r="3" fill="${C2}"/><line x1="22" x2="42" y1="30" y2="30" stroke="${C2}" stroke-width="2" stroke-linecap="round" opacity="0.7"/>`,
  sources:
    [10, 20, 30]
      .map(
        (y, i) =>
          `<circle cx="12" cy="${y}" r="3" fill="${[C1, C2, C3][i]}"/><path d="M16 ${y}C26 ${y} 28 20 38 20" fill="none" stroke="${INK}" stroke-width="1.3"/>`,
      )
      .join('') +
    `<rect x="39" y="11" width="16" height="18" rx="3" fill="none" stroke="${INK}" stroke-width="1.3"/><line x1="43" x2="51" y1="17" y2="17" stroke="${C1}" stroke-width="1.6" stroke-linecap="round"/><line x1="43" x2="51" y1="22" y2="22" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`,
  contribute:
    `<rect x="12" y="7" width="40" height="26" rx="4" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="3 2.5"/><path d="M32 14v12M26 20h12" stroke="${C1}" stroke-width="2" stroke-linecap="round"/>`,
  harnesses:
    [10, 20, 30]
      .map(
        (y, i) =>
          `<line x1="8" x2="56" y1="${y}" y2="${y}" stroke="${INK}" stroke-width="1" opacity="0.45"/>` +
          `<line x1="${[16, 22, 12][i]}" x2="${[48, 44, 52][i]}" y1="${y}" y2="${y}" stroke="${[C1, C2, C3][i]}" stroke-width="2" stroke-linecap="round"/>` +
          `<circle cx="${[16, 22, 12][i]}" cy="${y}" r="2.6" fill="var(--bg)" stroke="${INK}" stroke-width="1.4"/>` +
          `<circle cx="${[48, 44, 52][i]}" cy="${y}" r="2.8" fill="${[C1, C2, C3][i]}"/>`,
      )
      .join(''),
  products:
    `<rect x="7" y="7" width="50" height="26" rx="3" fill="none" stroke="${INK}" stroke-width="1.2"/>` +
    `<line x1="7" x2="57" y1="14" y2="14" stroke="${INK}" stroke-width="1"/>` +
    `<circle cx="12" cy="10.5" r="1.4" fill="${C1}"/><circle cx="17" cy="10.5" r="1.4" fill="${C2}"/><circle cx="22" cy="10.5" r="1.4" fill="${C3}"/>` +
    `<rect x="12" y="18" width="22" height="3.5" rx="1" fill="${C1}"/><rect x="12" y="25" width="34" height="3.5" rx="1" fill="${C2}" opacity="0.75"/>`,
  gyms:
    `<rect x="8" y="8" width="16" height="11" rx="2" fill="none" stroke="${C3}" stroke-width="1.3"/><rect x="8" y="23" width="16" height="10" rx="2" fill="none" stroke="${C1}" stroke-width="1.3"/>` +
    `<path d="M24 13.5H33V20H40M24 28H33V20" fill="none" stroke="${INK}" stroke-width="1.2"/>` +
    `<rect x="40" y="12" width="16" height="16" rx="2.5" fill="none" stroke="${C2}" stroke-width="1.4"/><circle cx="48" cy="20" r="3" fill="${C2}"/>`,
  benchmarks:
    [10, 20, 30]
      .map(
        (y, i) =>
          `<circle cx="10" cy="${y}" r="2.6" fill="${[C1, C2, C3][i]}"/>` +
          `<rect x="17" y="${y - 2.5}" width="${[36, 26, 32][i]}" height="5" rx="1.5" fill="${INK}" opacity="0.55"/>` +
          `<rect x="17" y="${y - 2.5}" width="${[22, 18, 25][i]}" height="5" rx="1.5" fill="${[C1, C2, C3][i]}"/>`,
      )
      .join(''),
  arenas:
    base +
    `<path d="M8 29L20 24L32 19L44 13L56 9" fill="none" stroke="${C1}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M8 31L20 27L32 24L44 19L56 16" fill="none" stroke="${C2}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="56" cy="9" r="2.4" fill="${C1}"/><circle cx="56" cy="16" r="2.4" fill="${C2}"/>`,
  indexes:
    base +
    `<path d="M8 30C18 28 28 22 38 15S50 9 58 8" fill="none" stroke="${C3}" stroke-width="1.8" stroke-linecap="round"/>` +
    [
      [14, 29, C1],
      [24, 25, C2],
      [34, 18, C1],
      [44, 13, C2],
      [54, 9, C3],
    ]
      .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="${c}"/>`)
      .join(''),
};

export const BENCHMARKS: NavMenu = {
  href: '/benchmarks/',
  title: 'What we track',
  under: ['/benchmarks/', '/categories/', '/harnesses/', '/products/', '/gyms/'],
  items: [
    { href: '/benchmarks/', name: 'All benchmarks', line: 'The full catalog, with filters', art: ART.benchmarks },
    { href: '/arenas/', name: 'Arenas', line: 'Head-to-head human preference boards', art: ART.arenas },
    { href: '/indexes/', name: 'Indexes', line: 'Composite scores across benchmarks', art: ART.indexes },
    { href: '/harnesses/', name: 'Harnesses', line: 'Agent harnesses and same-model lifts', art: ART.harnesses },
    { href: '/products/', name: 'Products', line: 'Hosted AI products and API lifts', art: ART.products },
    { href: '/gyms/', name: 'RL gyms', line: 'Interactive RL gyms and simulators', art: ART.gyms },
  ],
};

export const PLAYGROUND: NavMenu = {
  href: '/playground/',
  title: 'Tools to explore the data',
  under: ['/playground/', '/compare/', '/build/', '/open-gap/', '/progress/', '/perplexity/', '/time-machine/', '/sql/'],
  items: [
    { href: '/compare/', name: 'Compare models', line: 'Up to four, side by side', art: ART.compare },
    { href: '/build/', name: 'Build your own index', line: 'Your benchmarks, your weights', art: ART.build },
    { href: '/open-gap/', name: 'Open vs. closed models', line: 'Open and closed models over time', art: ART.gap },
    { href: '/progress/', name: 'Progress over time', line: 'Best scores by release date', art: ART.progress },
    { href: '/perplexity/', name: 'Perplexity estimates', line: 'Estimated loss for other labs', art: ART.perplexity },
    { href: '/time-machine/', name: 'Time machine', line: 'Any day since 2023', art: ART.timeMachine },
    { href: '/sql/', name: 'Query with SQL', line: 'Every score, in your browser', art: ART.sql },
  ],
};

export const INSIGHTS: NavMenu = {
  href: '/insights/',
  title: 'How AI evaluation is changing',
  under: ['/insights/', '/claims/'],
  items: [
    { href: '/insights/reporting/', name: 'What labs report', line: 'Benchmarks in launch posts', art: ART.reporting },
    { href: '/insights/evals/', name: 'How are evals changing?', line: 'New tests and how fast they fill', art: ART.evals },
    { href: '/insights/frontier/', name: 'How fast is the frontier moving?', line: 'Best models over time', art: ART.frontier },
    { href: '/insights/models/', name: 'How do new models get tested?', line: 'Claims against independent runs', art: ART.models },
    { href: '/claims/', name: 'Claims vs. official scores', line: 'Lab numbers beside leaderboards', art: ART.claims },
  ],
};

export const MORE_MENU: NavMenu = {
  href: '#more',
  title: 'About the catalog',
  under: ['/new/', '/left-out/', '/views/', '/audits/', '/sources/', '/contribute/'],
  items: [
    { href: '/new/', name: 'New this month', line: 'Recent benchmarks and boards', art: ART.recent },
    { href: '/left-out/', name: 'What we left out', line: 'Finds checked and rejected', art: ART.leftOut },
    { href: '/views/', name: 'Views', line: 'Curated slices of the catalog', art: ART.views },
    { href: '/audits/', name: 'Audits', line: 'Data checks and known issues', art: ART.audits },
    { href: '/sources/', name: 'Sources', line: 'Where every score comes from', art: ART.sources },
    { href: '/contribute/', name: 'Contribute', line: 'Add a benchmark or fix data', art: ART.contribute },
  ],
};

/** Previews for nav links that fold into More on mid-size screens (960 to 1259px). */
export const FOLD_PREVIEWS: Record<string, { line: string; art: string }> = {
  '/cards/': { line: 'Launch posts and system cards', art: ART.cards },
  '/insights/': { line: 'How AI evaluation is changing', art: ART.reporting },
  '/playground/': { line: 'Tools to explore the data', art: ART.compare },
};

export const NAV_MENUS: Record<string, NavMenu> = {
  [BENCHMARKS.href]: BENCHMARKS,
  [PLAYGROUND.href]: PLAYGROUND,
  [INSIGHTS.href]: INSIGHTS,
};
