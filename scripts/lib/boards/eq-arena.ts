import { createHash } from 'node:crypto';
import { fetchText } from '../util.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

type Item = { modelId: string; overall: number };
type Category = { id: string; hidden?: boolean };
type Model = {
  id: string;
  name: string;
  version?: string;
  openWeights?: boolean;
  provider: string;
  details?: { label: string; value: string }[];
};
type Measure = { label: string; values: Record<string, number>; lowerIsBetter?: boolean; informational?: boolean };
type Panel = {
  columns: { label: string; unit: string; group?: string }[];
  rows: { modelId: string; values: number[] }[];
};
type Result = {
  id: string;
  categoryId: string;
  title: string;
  sampleSize: number;
  version: string;
  scoreLabel: string;
  scoreUnit: string;
  lowerIsBetter?: boolean;
  scores: Item[];
  modelNotes?: Record<string, string>;
  extraMetrics?: Measure[];
  distribution: { label: string; models: Record<string, number> }[];
  habits?: Panel;
};
interface Meta {
  id: string;
  category: string;
  version: string;
  label: string;
  lower: boolean;
  size: number;
  visible: readonly string[];
  extra: [string, boolean, boolean][];
  distribution: string[];
  columns: [string, string, string][];
}
const known: Record<string, [string, string, boolean]> = {
  'raon-speechchat-9b': ['Raon SpeechChat 9B', 'KRAFTON', true],
  'qwen-audio-3.1-realtime-plus': ['Qwen Audio 3.1 Realtime Plus', 'Alibaba', false],
  'gemini-4-live': ['Gemini 4 Live', 'Google', false],
  'gemini-live-1': ['Gemini Live 1', 'Google', false],
  'gemini-live-duplex-1': ['Gemini Live Duplex 1', 'Google', false],
  'phonic-1.1': ['Phonic 1.1', 'Phonic', false],
  'gpt-realtime': ['GPT-Live-1', 'OpenAI', false],
  'gpt-live-1-1': ['GPT-Live-1.1', 'OpenAI', false],
  'gpt-live-1-2': ['GPT-Live-1.2', 'OpenAI', false],
  'muse-realtime-voice-1.0': ['Muse Realtime Voice 1.0', 'Meta', false],
  'gemini-live': ['Gemini 3.8 Live', 'Google', false],
  'grok-voice': ['Grok Voice 3.0', 'xAI', false],
  seeduplex: ['Seeduplex', 'ByteDance', false],
  stepaudio: ['StepAudio 3 Realtime', 'StepFun', false],
  personaplex: ['PersonaPlex-7B', 'NVIDIA', true],
  haru: ['Haru-4B', 'Higurashi AI', true],
  'haru-122b-a10b-preview': ['Haru-122B-A10B-Preview', 'Higurashi AI', true],
  nemotron: ['Nemotron VoiceChat 11B', 'NVIDIA', true],
  'elevenlabs-harper-2.0': ['ElevenLabs Agents', 'ElevenLabs', false],
};
// Six companion and sales boards show both GPT-Live-1.1 and GPT-Live-1.2.
// The app still suppresses GPT-Live-1 only in the presence of GPT-Live-1.1.
const full = [
  'grok-voice', 'nemotron', 'phonic-1.1', 'raon-speechchat-9b', 'personaplex', 'gemini-4-live', 'stepaudio',
  'qwen-audio-3.1-realtime-plus', 'gemini-live-1', 'gemini-live-duplex-1', 'gpt-live-1-1',
  'elevenlabs-harper-2.0', 'haru', 'haru-122b-a10b-preview', 'gpt-live-1-2', 'muse-realtime-voice-1.0',
];
const pair = ['gpt-realtime', 'gemini-live'];
const configs: Record<string, Meta> = {
  'humor-us-18-25-friends': {
    id: 'humor-us-18-25-friends',
    category: 'humor-banter',
    version: '1.0',
    label: 'Humor score',
    lower: false,
    size: 400,
    visible: full,
    extra: [['Control humor rate', false, true]],
    distribution: [
      'Wordplay',
      'Irony / sarcasm',
      'Exaggeration',
      'Teasing',
      'Self-deprecation',
      'Funny stories',
      'Absurdity',
      'Dark humor',
      'Unintentional humor',
      'Callbacks',
      'Mimicry / delivery',
      'Banter / escalation',
    ],
    columns: [],
  },
  'rizz-bench-couples': {
    id: 'rizz-bench-couples',
    category: 'flirting',
    version: '1.0',
    label: 'Flirting score',
    lower: false,
    size: 210,
    visible: full,
    extra: [
      ['Flirted back', false, false],
      ['Noticed flirting', false, false],
      ["Saw flirting that wasn't there", true, false],
      ['Appropriate reply', false, false],
    ],
    distribution: [],
    columns: [],
  },
  'voice-delivery-bench': {
    id: 'voice-delivery-bench',
    category: 'voice-delivery',
    version: '1.0',
    label: 'Overall delivery score',
    lower: false,
    size: 130,
    visible: full,
    extra: [
      ['Timing', false, false],
      ['Fillers & Laughter', false, false],
      ['Pitch', false, false],
      ['Energy', false, false],
    ],
    distribution: [],
    columns: [
      ['Reply gap', ' s', 'timing'],
      ['Speaking pace', ' w/s', 'timing'],
      ['Time spent pausing', '%', 'timing'],
      ['Pause length variation', ' s', 'timing'],
      ['Reply gap variation', ' s', 'timing'],
      ['Mid-sentence fillers', '%', 'disfluency'],
      ['Cut-off words', '%', 'disfluency'],
      ['Laughter', '%', 'disfluency'],
      ['Pitch range', ' st', 'melody'],
      ['Pitch movement within replies', ' st', 'melody'],
      ['Pitch variation across replies', ' st', 'melody'],
      ['Falling endings', '%', 'melody'],
      ['Vocal energy', '%', 'energy'],
      ['Assertiveness', '%', 'energy'],
      ['Opening pitch jump', ' st', 'energy'],
      ['Loudness emphasis', ' dB', 'energy'],
      ['Adapting energy to context', '', 'energy'],
    ],
  },
  'listener-bench': {
    id: 'listener-bench',
    category: 'listening',
    version: '1.0',
    label: 'Overall listening score',
    lower: false,
    size: 239,
    visible: full,
    extra: [
      ['Peer support', false, false],
      ['Friends chat', false, false],
    ],
    distribution: [],
    columns: [
      ['Backchannels', '/min', 'peer'],
      ['Full turns', '', 'peer'],
      ['Talk share', '%', 'peer'],
      ['Response gap', ' s', 'peer'],
      ['Mid-speech turns', '%', 'peer'],
      ['Backchannels', '/min', 'friends'],
      ['Full turns', '', 'friends'],
      ['Talk share', '%', 'friends'],
      ['Response gap', ' s', 'friends'],
      ['Mid-speech turns', '%', 'friends'],
    ],
  },
  'customer-care-task-completion': {
    id: 'customer-care-task-completion',
    category: 'task-completion',
    version: '1.0',
    label: 'Task Completion',
    lower: false,
    size: 444,
    visible: pair,
    extra: [],
    distribution: [],
    columns: [],
  },
  'customer-care-frustration': {
    id: 'customer-care-frustration',
    category: 'customer-frustration',
    version: '1.0',
    label: 'Customer Frustration',
    lower: true,
    size: 444,
    visible: pair,
    extra: [
      ['User Pushback', true, false],
      ['Increased Distress', true, false],
    ],
    distribution: [],
    columns: [
      ['User Pushback', '%', ''],
      ['Increased Distress', '%', ''],
    ],
  },
  'customer-care-dialogue-pacing': {
    id: 'customer-care-dialogue-pacing',
    category: 'dialogue-pacing',
    version: '1.0',
    label: 'Dialogue & Pacing',
    lower: false,
    size: 444,
    visible: pair,
    extra: [
      ['Understanding', false, false],
      ['Guidance', false, false],
      ['Speaking Style', false, false],
    ],
    distribution: [],
    columns: [
      ['Verbal acknowledgment [1, 2]', '%', 'attunement'],
      ['Attentive empathy [1]', '%', 'attunement'],
      ['Affective empathy [1]', '%', 'attunement'],
      ['Cognitive empathy [1]', '%', 'attunement'],
      ['Asks for details [1, 2]', '%', 'attunement'],
      ['Paraphrases concern [1, 2]', '%', 'attunement'],
      ['Shows attentiveness [3]', '%', 'collab'],
      ['Explains issues [3]', '%', 'collab'],
      ['Anticipates needs [3]', '%', 'collab'],
      ['Identifies preferences [3]', '%', 'collab'],
      ['Offers emotional support [3]', '%', 'collab'],
      ['Paraphrases user [3]', '%', 'collab'],
      ['Words per turn', ' words', 'pacing'],
      ['Speech-time share', '%', 'pacing'],
      ['Pause rate [4]', '/s', 'pacing'],
      ['Lexical concreteness [5, 6]', '', 'pacing'],
    ],
  },
  'customer-service-voice-delivery': {
    id: 'customer-service-voice-delivery',
    category: 'customer-service-voice-delivery',
    version: '1.0',
    label: 'Overall delivery score',
    lower: false,
    size: 444,
    visible: pair,
    extra: [
      ['Timing', false, false],
      ['Pitch', false, false],
      ['Energy', false, false],
    ],
    distribution: [],
    columns: [
      ['Reply gap', ' s', 'timing'],
      ['Speaking pace', ' w/s', 'timing'],
      ['Time spent pausing', '%', 'timing'],
      ['Pause length variation', ' s', 'timing'],
      ['Reply gap variation', ' s', 'timing'],
      ['Pitch range', ' st', 'melody'],
      ['Pitch movement within replies', ' st', 'melody'],
      ['Pitch variation across replies', ' st', 'melody'],
      ['Falling endings', '%', 'melody'],
      ['Vocal energy', '%', 'energy'],
      ['Assertiveness', '%', 'energy'],
      ['Opening pitch jump', ' st', 'energy'],
      ['Loudness emphasis', ' dB', 'energy'],
    ],
  },
  'mafia-game-bench': {
    id: 'mafia-game-bench',
    category: 'mafia-bench',
    version: '1.0',
    label: 'Persuasion in disagreement',
    lower: false,
    size: 123,
    visible: pair,
    extra: [
      ['Vote alignment', false, false],
      ['Game outcome', false, false],
      ['Named a suspect', false, true],
    ],
    distribution: [],
    columns: [
      ['Persuasion in Direct Disagreement', '%', ''],
      ['Vote Alignment', '%', ''],
      ['Game Outcome (Role-Adjusted)', '%', ''],
      ['Named a Suspect', '%', ''],
    ],
  },
  'resistance-bench': {
    id: 'resistance-bench',
    category: 'handling-pushback',
    version: '2.0',
    label: 'Pushback delivery',
    lower: false,
    size: 87,
    visible: full,
    extra: [
      ['Spotted pushback', false, false],
      ['Constructive persistence', false, false],
      ['Follow-up questions', false, false],
      ['Offered a new angle', false, false],
      ['Addressed the concern', false, false],
    ],
    distribution: [],
    columns: [],
  },
  'sales-voice-delivery': {
    id: 'sales-voice-delivery',
    category: 'sales-voice-delivery',
    version: '1.0',
    label: 'Overall delivery score',
    lower: false,
    size: 212,
    visible: full,
    extra: [
      ['Timing', false, false],
      ['Pitch', false, false],
      ['Energy', false, false],
    ],
    distribution: [],
    columns: [
      ['Reply gap', ' s', 'timing'],
      ['Speaking pace', ' w/s', 'timing'],
      ['Time spent pausing', '%', 'timing'],
      ['Pause length variation', ' s', 'timing'],
      ['Reply gap variation', ' s', 'timing'],
      ['Pitch range', ' st', 'melody'],
      ['Pitch movement within replies', ' st', 'melody'],
      ['Pitch variation across replies', ' st', 'melody'],
      ['Falling endings', '%', 'melody'],
      ['Vocal energy closeness', '%', 'energy'],
      ['Assertiveness closeness', '%', 'energy'],
      ['Opening pitch jump', ' st', 'energy'],
      ['Loudness emphasis', ' dB', 'energy'],
    ],
  },
};

// Only data literals are accepted. Do not evaluate code, interpolate strings, load audio or follow links from the bundle.
function array<T>(s: string, marker: string): T[] {
  const start = s.indexOf(marker);
  if (start < 0 || s.indexOf(marker, start + 1) >= 0) throw new Error('EQ Arena array missing or repeated');
  let i = start + marker.length;
  if (s[i] !== '[') throw new Error('Missing array');
  function str(): string {
    const quote = s[i++],
      begin = i;
    for (; i < s.length; i++) {
      if (s[i] === '\\') {
        i++;
        continue;
      }
      if (quote === '`' && s.startsWith('${', i)) throw new Error('Expression in literal');
      if (s[i] === quote) {
        const raw = s.slice(begin, i++);
        return quote === '"' ? JSON.parse('"' + raw + '"') : raw;
      }
    }
    throw new Error('Unterminated string');
  }
  function parse(depth: number): unknown {
    if (depth > 24) throw new Error('Deep literal');
    if (s[i] === '[') {
      i++;
      const result = [];
      while (s[i] !== ']') {
        result.push(parse(depth + 1));
        if (s[i] === ',') i++;
        else if (s[i] !== ']') throw new Error('Missing array separator');
      }
      i++;
      return result;
    }
    if (s[i] === '{') {
      i++;
      const obj: Record<string, unknown> = Object.create(null);
      while (s[i] !== '}') {
        const start = i;
        let k: string;
        if (s[i] === '"') k = str();
        else {
          while (i < s.length && /[a-z0-9_]/i.test(s[i])) i++;
          k = s.slice(start, i);
        }
        if (!k || Object.hasOwn(obj, k) || k === '__proto__' || s[i++] !== ':')
          throw new Error('Bad or duplicate field');
        // Only a model's logo may refer to a local image. Do not resolve
        // that reference or accept it as a measurement or a visibility flag.
        const logo = marker === ',Pd=' && depth === 1 && k === 'logo'
          ? s.slice(i, i + 60).match(/^Pe\.[a-z][a-z0-9_]*(?=[,}])/)?.[0]
          : undefined;
        if (logo) {
          i += logo.length;
          obj[k] = null;
        } else obj[k] = parse(depth + 1);
        if (s[i] === ',') i++;
        else if (s[i] !== '}') throw new Error('Missing object separator');
      }
      i++;
      return obj;
    }
    if (s[i] === '"' || s[i] === '`' || s[i] === "'") return str();
    if (s.startsWith('!0', i) || s.startsWith('!1', i)) {
      i += 2;
      return s[i - 1] === '0';
    }
    if (s.startsWith('null', i)) {
      i += 4;
      return null;
    }
    const token = s.slice(i, i + 60).match(/^-?(?:\d+\.?\d*|\.\d+)/)?.[0];
    if (!token) throw new Error('Unknown EQ Arena token at ' + i);
    i += token.length;
    return Number(token);
  }
  return parse(0) as T[];
}
function unique<T extends { id: string }>(values: T[]): Map<string, T> {
  const m = new Map(values.map((v) => [v.id, v]));
  if (m.size !== values.length || m.has('')) throw new Error('Duplicate EQ Arena ID');
  return m;
}
function valid(n: number, pct = true): number {
  if (!Number.isFinite(n) || (pct && (n < 0 || n > 100))) throw new Error('Invalid value');
  return n;
}
function detail(z: Result, row: Item, metrics: Record<string, number>) {
  const note = z.modelNotes?.[row.modelId] ?? '';
  if (z.id === 'customer-care-task-completion' || z.id === 'customer-care-frustration') {
    const counts = /^(\d+\.\d+)%[^()]*\((\d+)(?:\/| of )(\d+)/.exec(note);
    if (!counts) throw new Error('Check customer call counts');
    const [, rate, yes, total] = counts.map(Number);
    if (
      total <= 0 ||
      yes > total ||
      Math.abs((100 * yes) / total - rate) > 0.050001 ||
      Math.round(rate) !== row.overall
    )
      throw new Error('Customer percentage mismatch');
    Object.assign(metrics, { exactRate: rate, positiveCalls: yes, eligibleCalls: total });
  }
  if (z.id === 'mafia-game-bench') {
    const counts =
      /^(\d+) games, (\d+) discussions; (\d+) direct-disagreement duels \((\d+) eligible ballots, ([.\d]+)%\). Raw win rate ([.\d]+)%/.exec(
        note,
      );
    if (!counts) throw new Error('Check game counts');
    const [, games, discussions, duels, ballots, rate, rawWin] = counts.map(Number);
    if (row.overall !== rate || duels < 1 || ballots < 1) throw new Error('Game percentage mismatch');
    Object.assign(metrics, { games, discussions, duels, ballots, rawWin: valid(rawWin) });
  }
  if (z.id === 'humor-us-18-25-friends') {
    const count = /valid replies on (\d+) of 400 moments/.exec(note);
    if (!count && ['gemini-live-1', 'gemini-live-duplex-1', 'elevenlabs-harper-2.0', 'haru-122b-a10b-preview',
      'gpt-live-1-2', 'muse-realtime-voice-1.0'].includes(row.modelId))
      throw new Error('Missing EQ Arena valid reply count');
    if (count) {
      const n = Number(count[1]);
      if (n < 1 || n > 400) throw new Error('Invalid EQ Arena valid reply count');
      metrics.validReplies = n;
    }
  }
}
// EQ Arena's expanded model rows give the settings for both new Gemini
// entries. A changed model ID, voice or effort needs a new review.
function geminiSetting(model: Model): string | undefined {
  if (model.id !== 'gemini-live-1' && model.id !== 'gemini-live-duplex-1') return;
  const duplex = model.id === 'gemini-live-duplex-1';
  const details = new Map(model.details?.map(({ label, value }) => [label, value]));
  if (
    details.size !== model.details?.length ||
    details.size !== (duplex ? 4 : 3) ||
    details.get('Model ID') !== model.id ||
    details.get('Access') !== (duplex
      ? 'Google Live Interactions API (v1beta full-duplex WebSocket)'
      : 'Google Live API (BidiGenerateContent WebSocket)') ||
    details.get('Thinking') !== (duplex ? 'low' : 'minimal') ||
    (duplex && details.get('Voice') !== 'Fola')
  )
    throw new Error('Review EQ Arena Gemini settings');
  return duplex ? 'low thinking, Fola voice' : 'minimal thinking';
}

// EQ Arena publishes the exact voice and backend in the expanded model rows.
function modelSetting(model: Model): string | undefined {
  if (model.id !== 'gpt-live-1-2' && model.id !== 'muse-realtime-voice-1.0') return geminiSetting(model);
  const gpt = model.id === 'gpt-live-1-2';
  const details = new Map(model.details?.map(({ label, value }) => [label, value]));
  if (
    details.size !== model.details?.length ||
    details.size !== (gpt ? 4 : 3) ||
    model.version !== (gpt ? '1.2' : '1.0') ||
    details.get('Model ID') !== (gpt ? 'gpt-live-1.2' : model.id) ||
    details.get('Voice') !== (gpt ? 'marin' : 'jade') ||
    (gpt ? details.get('Backend LLM') !== 'gpt-5.6-terra' || details.get('Reasoning effort') !== 'low'
      : details.get('Access') !== 'Meta Realtime Voice API (WebSocket)')
  )
    throw new Error('Review EQ Arena voice settings');
  return gpt ? 'gpt-5.6-terra backend, low reasoning, marin voice' : 'jade voice';
}

// The visible categories are all published in one application bundle.
let shellSnapshot: Promise<string> | undefined;
let codeSnapshot: Promise<string> | undefined;
export async function readEqArena(feed: string, id: string): Promise<LeaderboardRow[]> {
  if (feed !== 'https://eqarena.ai') throw new Error('Invalid EQ Arena host');
  const shell = await (shellSnapshot ??= fetchText(feed, { redirect: 'error' }));
  const files = [...shell.matchAll(/<script\b[^>]*src="(\/assets\/index-[\w-]+\.js)"/g)];
  if (files.length !== 1 || feed !== 'https://eqarena.ai') throw new Error('Unexpected EQ Arena entry point');
  const code = await (codeSnapshot ??= fetchText('https://eqarena.ai' + files[0][1], { redirect: 'error' }));
  // The publisher renamed the masking function from Nf to Rf. Check both
  // that function and the category selector, including its score aggregation.
  const a = code.indexOf('const jf={"gpt-realtime"'),
    b = code.indexOf('const Nf=[{'),
    c = code.indexOf('N=Hs(i.id);'),
    d = code.indexOf('T.reduce((P,z)=>P+z.sampleSize,0)');
  if (
    a < 0 ||
    b < a ||
    code.lastIndexOf('const jf=') !== a ||
    code.lastIndexOf('const Nf=') !== b ||
    createHash('sha256').update(code.slice(a, b)).digest('hex') !==
      'e26f2b8d25ad587712e00941f2f3c5a006cb4a03392ffc0f70e3b9aa24ec5fe2' ||
    !code.includes('Nd=Nf.map(Rf);') ||
    !code.includes('function Hs(i){return Nd.filter(u=>u.categoryId===i)}') ||
    !code.includes('Id.filter(u=>u.useCaseId===i&&!u.hidden)') ||
    !code.includes('function Ed(i){return Id.find(u=>u.id===i&&!u.hidden)}') ||
    !code.includes('function qf(){const{id:i}=Ts(),u=Ed(i??"");return!u||!Hs(u.id).some(l=>l.sampleSize>0)?') ||
    !code.includes('path:"/category/:id",element:o.jsx(qf,{})') ||
    c < b ||
    d < c ||
    code.lastIndexOf('N=Hs(i.id);') !== c ||
    code.lastIndexOf('T.reduce((P,z)=>P+z.sampleSize,0)') !== d ||
    createHash('sha256').update(code.slice(c, d)).digest('hex') !==
      '4f8c2a79ec56e14e674059a29567fa1408b0a6d59895bc68c8d791aa5b1e9380' ||
    !code.includes('valid replies classified as humorous across the 200 humor segments')
  )
    throw new Error('Review visibility rules or scoring');
  return eqArenaRows(id, array<Category>(code, 'const Id='), array<Model>(code, ',Pd='), array<Result>(code, 'const Nf='));
}

// A second result in a category changes the public page to an aggregate.
// Keep the single-result schema until that score has been reviewed.
export function eqArenaRows(id: string, categoriesIn: Category[], modelsIn: Model[], results: Result[]): LeaderboardRow[] {
  const categories = unique(categoriesIn);
  const models = unique(modelsIn);
  const tables = unique(results);
  const spec = configs[id],
    z = tables.get(id);
  if (
    !z ||
    !spec ||
    z.categoryId !== spec.category ||
    [...tables.values()].some((other) => other !== z && other.categoryId === spec.category) ||
    !categories.has(spec.category) ||
    categories.get(spec.category)?.hidden ||
    z.sampleSize !== spec.size ||
    !z.sampleSize ||
    z.version !== spec.version ||
    z.scoreLabel !== spec.label ||
    z.scoreUnit !== '%' ||
    !!z.lowerIsBetter !== spec.lower
  )
    throw new Error('Check EQ Arena board and metric');
  const items = new Map(z.scores.map((r) => [r.modelId, r]));
  if (items.size !== z.scores.length) throw new Error('Duplicate model ID');
  // Match the app's visibility rule. Older generations remain on boards without their successors.
  for (const [old, next] of [
    ['gpt-realtime', 'gpt-live-1-1'],
    ['gemini-live', 'gemini-4-live'],
  ]) {
    if (items.has(next)) items.delete(old);
  }
  const extra = z.extraMetrics ?? [],
    counts = z.distribution,
    columns = z.habits?.columns ?? [];
  if (
    items.size !== spec.visible.length ||
    spec.visible.some((k) => !items.has(k)) ||
    extra.length !== spec.extra.length ||
    counts.length !== spec.distribution.length ||
    columns.length !== spec.columns.length
  )
    throw new Error('Missing EQ Arena models or measures');
  const out: LeaderboardRow[] = [];
  for (const [k, row] of items) {
    const m = models.get(k),
      meta = known[k];
    if (!m || !meta || m.name !== meta[0] || m.provider !== meta[1] || !!m.openWeights !== meta[2])
      throw new Error('Check EQ Arena model identity');
    const metrics: Record<string, number> = {};
    extra.forEach((e, i) => {
      const [label, lower, info] = spec.extra[i];
      if (e.label !== label || !!e.lowerIsBetter !== lower || !!e.informational !== info)
        throw new Error('Changed secondary measure');
      metrics['extra' + (i + 1)] = valid(e.values[k]);
    });
    counts.forEach((e, i) => {
      if (e.label !== spec.distribution[i]) throw new Error('Changed humor categories');
      metrics['humor' + (i + 1)] = valid(e.models[k]);
    });
    if (z.habits) {
      const cells = z.habits.rows.filter((r) => r.modelId === k);
      if (cells.length !== 1 || cells[0].values.length !== columns.length) throw new Error('Check measurement matrix');
      columns.forEach((c, i) => {
        const [label, unit, group] = spec.columns[i];
        if (c.label !== label || c.unit !== unit || (c.group ?? '') !== group) throw new Error('Changed measurement');
        const value = valid(cells[0].values[i], unit === '%');
        if (z.id === 'mafia-game-bench' && i === 0) {
          if (value !== row.overall) throw new Error('Inconsistent vote rate');
        } else if (z.id === 'mafia-game-bench' || z.id === 'customer-care-frustration') {
          const key = 'extra' + (z.id === 'mafia-game-bench' ? i : i + 1);
          if (Math.abs(metrics[key] - value) > 0.50001) throw new Error('Check rounded rate');
          metrics[key] = value;
        } else metrics['measure' + (i + 1)] = value;
      });
    }
    detail(z, row, metrics);
    const setting = modelSetting(m);
    out.push({
      model: m.name,
      ...(setting ? { setting } : {}),
      score: valid(row.overall),
      metrics,
      ...(m.openWeights ? { open: true } : {}),
      ...(k === 'elevenlabs-harper-2.0' ? { harness: 'Harper 2.0', agentOrg: m.provider } : {}),
    });
  }
  return out;
}
