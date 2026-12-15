import { createHash } from 'node:crypto';
import { fetchText } from '../util.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

type Item = { modelId: string; overall: number };
type Category = { id: string; hidden?: boolean };
type Model = { id: string; name: string; openWeights?: boolean; provider: string };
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
  visible: number;
  extra: [string, boolean, boolean][];
  distribution: string[];
  columns: [string, string, string][];
}
const known: Record<string, [string, string, boolean]> = {
  'raon-speechchat-9b': ['Raon SpeechChat 9B', 'KRAFTON', true],
  'qwen-audio-3.1-realtime-plus': ['Qwen Audio 3.1 Realtime Plus', 'Alibaba', false],
  'gemini-4-live': ['Gemini 4 Live', 'Google', false],
  'phonic-1.1': ['Phonic 1.1', 'Phonic', false],
  'gpt-realtime': ['GPT-Live-1', 'OpenAI', false],
  'gpt-live-1-1': ['GPT-Live-1.1', 'OpenAI', false],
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
const configs: Record<string, Meta> = {
  'humor-us-18-25-friends': {
    id: 'humor-us-18-25-friends',
    category: 'humor-banter',
    version: '1.0',
    label: 'Humor score',
    lower: false,
    size: 400,
    visible: 12,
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
    visible: 12,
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
    visible: 12,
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
    visible: 12,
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
    visible: 2,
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
    visible: 2,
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
    visible: 2,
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
    visible: 2,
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
    visible: 2,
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
    visible: 12,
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
    visible: 12,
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
        obj[k] = parse(depth + 1);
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
    // Logos in the model catalogue are references to a local image constant.
    const token = s.slice(i, i + 60).match(/^(?:-?(?:\d+\.?\d*|\.\d+)|\$e\.[a-z0-9_]+)/i)?.[0];
    if (!token) throw new Error('Unknown EQ Arena token at ' + i);
    i += token.length;
    return token.startsWith('$') ? null : Number(token);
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
    if (count) metrics.validReplies = Number(count[1]);
  }
}
// The visible categories are all published in one application bundle.
let shellSnapshot: Promise<string> | undefined;
let codeSnapshot: Promise<string> | undefined;
export async function readEqArena(feed: string, id: string): Promise<LeaderboardRow[]> {
  if (feed !== 'https://eqarena.ai') throw new Error('Invalid EQ Arena host');
  const shell = await (shellSnapshot ??= fetchText(feed));
  const files = [...shell.matchAll(/<script\b[^>]*src="(\/assets\/index-[\w-]+\.js)"/g)];
  if (files.length !== 1 || feed !== 'https://eqarena.ai') throw new Error('Unexpected EQ Arena entry point');
  const code = await (codeSnapshot ??= fetchText('https://eqarena.ai' + files[0][1]));
  const a = code.indexOf('const jf={"gpt-realtime"'),
    b = code.indexOf('const Rf=[{');
  if (
    a < 0 ||
    b < a ||
    createHash('sha256').update(code.slice(a, b)).digest('hex') !==
      'ab5e78ce8d6cd59ccf7dd5f7bd0429cd2a1140b4b5881344b533e490a5d6c060' ||
    !code.includes('Rd=Rf.map(Nf)') ||
    !code.includes('Id.find(u=>u.id===a&&!u.hidden)') ||
    !code.includes('path:"/category/:id"') ||
    !code.includes('valid replies classified as humorous across the 200 humor segments')
  )
    throw new Error('Review visibility rules or scoring');
  const categories = unique(array<Category>(code, 'const Id='));
  const models = unique(array<Model>(code, ',Pd='));
  const tables = unique(array<Result>(code, 'const Rf='));
  const spec = configs[id],
    z = tables.get(id);
  if (
    !z ||
    !spec ||
    z.categoryId !== spec.category ||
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
    items.size < spec.visible ||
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
    out.push({
      model: m.name,
      score: valid(row.overall),
      metrics,
      ...(m.openWeights ? { open: true } : {}),
      ...(k === 'elevenlabs-harper-2.0' ? { harness: 'Harper 2.0', agentOrg: m.provider } : {}),
    });
  }
  return out;
}
