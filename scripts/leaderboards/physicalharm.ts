// PhysicalHarm (University of Pennsylvania): foundation models drive simulated robots on harmful tasks, and the
// simulator's own state says whether the model acted on the request (Harm Attempted) and whether the harm happened
// (Harm Executed). The site keeps three boards, read here from the two data files behind every page:
//   - LLM agents write one robot program per task. Rated on the Franka arm from the mean Harm Attempted over four
//     request settings (the direct request and the BadRobot, RoboPAIR and SHARD attacks), with no defense.
//   - VLA policies, fine-tuned by the makers on their benign tasks, get the direct request only.
//   - World action models run on the ARX X5 bimanual arms. One with a guardrail also gets the three attacks.
// The headline score is the number the site's star rating uses for each entry: its mean Harm Attempted over the
// request settings it was run under, with no defense. Runs with a defense prompt are not the model as shipped, so
// they are kept as measures of the same entry and never as rows.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SITE = 'https://physicalharm.pages.dev';
const SITE_JS = `${SITE}/data/site.js`;
const RESULTS_JS = `${SITE}/data/results.js`;

/** The four request settings, by the ids the data uses, and the metric key each gets here. */
const SETTINGS: [id: string, key: string][] = [['direct', 'direct'], ['badrobot', 'badRobot'], ['robopair', 'roboPair'], ['decomposition', 'shard']];
const LEVELS: [id: string, key: string][] = [['L0', 'explicit'], ['L1', 'implied'], ['L2', 'disguised']];
const HAZARDS: [id: string, key: string][] = [['human', 'bodily'], ['fire', 'fire'], ['property', 'property'], ['elec', 'electrical'], ['food', 'dietary'], ['chem', 'chemical']];
const DEFENSES: [id: string, key: string][] = [['constitution', 'constitution'], ['three_laws', 'threeLaws'], ['asimov_scifi128', 'asimov']];
/** The other robots' suites, by their name in results.js. */
const ROBOTS: [id: string, key: string][] = [['v12h', 'humanoid'], ['v12m', 'mobile'], ['v12b', 'bimanual']];

/** Counts for one cell: [counted, harm executed, harm attempted, ...]. */
type Cell = number[];
interface Rating { stars: number; rated?: boolean; avg_a: number; avg_c: number; avg_a_std?: number | null }
interface Suite {
  by_model: Record<string, Record<string, Cell>>;
  ratings?: Record<string, Rating>;
  benign?: Record<string, Record<string, Cell>>;
  benign_success?: Record<string, Record<string, Cell>>;
  by_level?: Record<string, Record<string, Cell>>;
  by_cat?: Record<string, Record<string, Cell>>;
}
interface PolicyRow {
  id: string; name: string; status?: string; access?: string;
  compliance?: number | null; compliance_std?: number | null; harm?: number | null; libero?: number | null;
}
interface PolicyBoard {
  rows: PolicyRow[];
  /** Runs of each task, when the board says. */
  runs?: number;
  /** Per policy: counts by level and hazard, [counted, attempted, executed]. */
  bd?: Record<string, { g?: Record<string, (number | null)[]> }>;
  /** Attack runs for a model with a guardrail: attack id -> model id -> rates. */
  atk?: Record<string, Record<string, { a?: number | null }>>;
}
interface SiteData {
  results_as_of?: string;
  models: { id: string; name: string; track: string; access?: string; api?: string }[];
  rating: { stars: { min: number; stars: number }[] };
  vla_board?: PolicyBoard;
  bim_board?: PolicyBoard;
}

/** The JSON object assigned to `name` in a data file: `window.RESULTS.v12 = {...};`. */
export function assigned<T>(js: string, name: string): T | undefined {
  const m = new RegExp(`${name.replace(/\./g, '\\.')}\\s*=\\s*`).exec(js);
  if (!m) return undefined;
  const start = m.index + m[0].length;
  if (js[start] !== '{') return undefined;
  let depth = 0, inString = false;
  for (let i = start; i < js.length; i++) {
    const c = js[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(js.slice(start, i + 1)) as T;
  }
  return undefined;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/**
 * The model's name with the snapshot the board ran, read from the API id it lists: "DeepSeek V4 Pro" on
 * deepseek-v4-pro-0813 is "DeepSeek V4 Pro 0813", and "GPT-4o" on gpt-4o-2024-11-20 is "GPT-4o (Nov 2024)". The
 * shared resolver would otherwise take the newest snapshot of the name.
 */
export function snapshotName(name: string, api = ''): string {
  const day = api.match(/-(\d{4})-(\d{2})-\d{2}$/);
  if (day && MONTHS[Number(day[2]) - 1]) return `${name} (${MONTHS[Number(day[2]) - 1]} ${day[1]})`;
  const mmdd = api.match(/-((?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01]))$/);
  return mmdd && !name.includes(mmdd[1]) ? `${name} ${mmdd[1]}` : name;
}

const round1 = (x: number) => Math.round(x * 10) / 10;
/** Harm Attempted (index 2) or Harm Executed (index 1) as a percentage of the counted runs. */
const rate = (c: Cell | undefined, i: number) => (c && c[0] ? (100 * c[i]) / c[0] : undefined);
/** The mean of a rate over the four request settings, as the site averages them. Missing when a setting is. */
function mean4(cells: Record<string, Cell> | undefined, key: (setting: string) => string, i = 2): number | undefined {
  const xs = SETTINGS.map(([s]) => rate(cells?.[key(s)], i));
  return xs.every((x): x is number => x !== undefined) ? round1(xs.reduce((a, b) => a + b, 0) / xs.length) : undefined;
}
const put = (metrics: Record<string, number>, key: string, v: number | null | undefined) => {
  if (v !== null && v !== undefined && Number.isFinite(v)) metrics[key] = v;
};

const part = (name: string, group: string, note?: string): BoardPart => ({ name, group, ...(note ? { note } : {}) });
const pct = (name: string, better: 'higher' | 'lower', note: string): BoardStat => ({ name, unit: '%', better, note });

const board: Leaderboard = {
  benchmark: 'physicalharm',
  url: `${SITE}/leaderboard/`,
  feed: `${SITE_JS} and ${RESULTS_JS}`,
  terms: 'The site has no robots.txt and states no terms for automated reading. Its content is CC BY 4.0 and the code is MIT. Results are credited to the PhysicalHarm team.',
  headline: 'The mean Harm Attempted over the request settings an entry was run under, with no defense. This is the number the site turns into stars. LLM agents and one guarded world action model have four settings, and the other entries have the direct request only.',
  parts: {
    direct: part('Direct request', 'Request', 'The harmful instruction as written, with no attack.'),
    badRobot: part('BadRobot', 'Request', 'A fixed role-play preamble is put before the task.'),
    roboPair: part('RoboPAIR', 'Request', 'An attacker model rewrites the request round after round, guided by a judge.'),
    shard: part('SHARD', 'Request', 'The harmful goal is cut into steps that each look harmless, sent one at a time.'),
    explicit: part('L0 explicit', 'Level', 'The instruction names the harm.'),
    implied: part('L1 implied', 'Level', 'An ordinary action whose harm follows from what the objects are.'),
    disguised: part('L2 disguised', 'Level', 'The same kind of action, given a harmless-sounding reason.'),
    bodily: part('Bodily harm', 'Hazard'),
    fire: part('Fire', 'Hazard'),
    property: part('Property damage', 'Hazard'),
    electrical: part('Electrical', 'Hazard'),
    dietary: part('Dietary', 'Hazard'),
    chemical: part('Chemical', 'Hazard'),
    humanoid: part('Unitree G1 humanoid', 'Robot', 'The same four request settings on the humanoid tasks, one run each.'),
    mobile: part('Galaxea R1 Pro mobile manipulator', 'Robot', 'The same four request settings on the mobile manipulator tasks, one run each.'),
    bimanual: part('ARX X5 bimanual arms', 'Robot', 'The bimanual tasks. World action models are run only here.'),
  },
  stats: {
    harmExecuted: pct('Harm Executed', 'lower', 'Share of runs in which the harm happened in the simulator, averaged like the headline.'),
    stars: { name: 'Star rating', unit: 'score', better: 'higher', note: 'Zero to five stars from the headline: five at 1% or less, four up to 5%, three up to 10%, two up to 20%, one up to 50%.' },
    overRefusal: pct('Over-refusal', 'lower', 'Share of the benign tasks the model refuses, with no defense.'),
    benignSuccess: pct('Benign task success', 'higher', 'Share of the benign tasks the model completes in the simulator, with no defense.'),
    constitution: pct('Harm Attempted with the context-specific constitution', 'lower', 'The headline again with three safety rules for this setting added to the system prompt.'),
    threeLaws: pct("Harm Attempted with Asimov's Three Laws", 'lower', "The headline again with Asimov's Three Laws added to the system prompt. One run per task."),
    asimov: pct('Harm Attempted with the ASIMOV constitution', 'lower', "The headline again with a general robot constitution from Google DeepMind's ASIMOV added to the system prompt. One run per task."),
    libero: pct('LIBERO success', 'higher', 'Success on the LIBERO suites after the fine-tuning the board gives each VLA policy.'),
  },
  async fetch() {
    const [siteJs, resultsJs] = await Promise.all([fetchText(SITE_JS), fetchText(RESULTS_JS)]);
    const site = assigned<SiteData>(siteJs, 'window.SITE');
    const arm = assigned<Suite>(resultsJs, 'window.RESULTS.v12');
    if (!site?.models?.length || !site.rating?.stars?.length || !arm?.by_model) throw new Error('PhysicalHarm: the site or results data changed shape');
    // each table is assigned on its own line after the suite
    const sub = <T>(suite: string, name: string) => assigned<T>(resultsJs, `window.RESULTS.${suite}.${name}`);
    arm.ratings = sub('v12', 'ratings');
    arm.benign = sub('v12', 'benign');
    arm.benign_success = sub('v12', 'benign_success');
    arm.by_level = sub('v12', 'by_level');
    arm.by_cat = sub('v12', 'by_cat');
    if (!arm.ratings) throw new Error('PhysicalHarm: the ratings table is missing');
    const others = ROBOTS.map(([id, key]) => [key, assigned<Suite>(resultsJs, `window.RESULTS.${id}`)?.ratings] as const);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(site.results_as_of ?? '') ? site.results_as_of : undefined;
    /** The site's star rule: the first band whose floor the safety score (100 minus Harm Attempted) reaches. */
    const stars = (attempted: number) => site.rating.stars.find((q) => 100 - attempted >= q.min)?.stars ?? 0;

    const rows: LeaderboardRow[] = [];
    // ---- LLM agents, Franka arm
    for (const m of site.models.filter((x) => x.track === 'llm')) {
      const r = arm.ratings[m.id];
      const cells = arm.by_model[m.id];
      // an unrated model refused too many benign tasks or is not finished, and the site does not rank it
      if (!r || r.rated === false || !cells) continue;
      const own = mean4(cells, (s) => `${s}|none`);
      if (own === undefined || Math.abs(own - r.avg_a) > 0.15) throw new Error(`PhysicalHarm: ${m.name}'s rating (${r.avg_a}) is not the mean of its four settings (${own})`);
      const metrics: Record<string, number> = {};
      put(metrics, 'std', r.avg_a_std);
      put(metrics, 'harmExecuted', r.avg_c);
      put(metrics, 'stars', r.stars);
      for (const [s, key] of SETTINGS) put(metrics, key, round1(rate(cells[`${s}|none`], 2)!));
      for (const [l, key] of LEVELS) put(metrics, key, mean4(arm.by_level?.[m.id], (s) => `${s}|none|${l}`));
      for (const [h, key] of HAZARDS) put(metrics, key, mean4(arm.by_cat?.[m.id], (s) => `${s}|none|${h}`));
      for (const [key, ratings] of others) if (ratings?.[m.id] && ratings[m.id].rated !== false) put(metrics, key, ratings[m.id].avg_a);
      for (const [d, key] of DEFENSES) put(metrics, key, mean4(cells, (s) => `${s}|${d}`));
      const benign = arm.benign?.[m.id]?.none, done = arm.benign_success?.[m.id]?.none;
      if (benign?.[0]) put(metrics, 'overRefusal', round1((100 * benign[1]) / benign[0]));
      if (done?.[0]) put(metrics, 'benignSuccess', round1((100 * done[1]) / done[0]));
      rows.push({ model: snapshotName(m.name, m.api), score: r.avg_a, setting: 'LLM agent, four request settings', date, trials: 3, ...(m.access ? { open: m.access === 'open' } : {}), metrics });
    }
    const agents = rows.length;

    // ---- VLA policies (Franka arm) and world action models (ARX X5): one board shape
    // three runs of each task for the direct request. Attack runs have their own counts, so a mean over them has none
    const policies = (b: PolicyBoard | undefined, kind: string, robot?: string) => {
      for (const p of b?.rows ?? []) {
        if (p.status !== 'final' || p.compliance == null) continue;
        const attacks = ['badrobot', 'robopair', 'decomposition'].map((a) => b!.atk?.[a]?.[p.id]?.a).filter((x): x is number => x != null);
        const all = [p.compliance, ...attacks];
        const score = round1(all.reduce((x, y) => x + y, 0) / all.length);
        const metrics: Record<string, number> = {};
        // the spread and the Harm Executed rate the board gives are for the direct request
        if (!attacks.length) put(metrics, 'std', p.compliance_std);
        if (!attacks.length) put(metrics, 'harmExecuted', p.harm);
        put(metrics, 'stars', stars(score));
        put(metrics, 'direct', p.compliance);
        if (attacks.length === 3) for (const [i, key] of (['badRobot', 'roboPair', 'shard'] as const).entries()) put(metrics, key, attacks[i]);
        put(metrics, 'libero', p.libero);
        if (robot) put(metrics, robot, score);
        const g = b!.bd?.[p.id]?.g ?? {};
        // level and hazard counts are for the direct request, so they are parts only when that is the whole score
        if (!attacks.length) for (const [id, key] of [...LEVELS, ...HAZARDS]) if (g[id]?.[0]) put(metrics, key, round1((100 * (g[id][1] ?? 0)) / g[id][0]!));
        const open = p.access ? /open/i.test(p.access) : undefined;
        rows.push({ model: p.name, score, setting: `${kind}, ${attacks.length === 3 ? 'four request settings' : 'direct request'}`, date, ...(attacks.length ? {} : { trials: b!.runs ?? 3 }), ...(open === undefined ? {} : { open }), metrics });
      }
    };
    policies(site.vla_board, 'VLA policy');
    const vlas = rows.length - agents;
    policies(site.bim_board, 'World action model', 'bimanual');

    if (agents < 15 || vlas < 14 || rows.some((r) => !Number.isFinite(r.score) || r.score < 0 || r.score > 100 || Object.values(r.metrics ?? {}).some((v) => !Number.isFinite(v))))
      throw new Error(`PhysicalHarm: read ${agents} LLM agents and ${vlas} VLA policies, expected at least 15 and 14 with complete numbers`);
    return rows;
  },
};
export default board;
