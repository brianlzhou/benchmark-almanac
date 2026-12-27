// SWE-Arena publishes independent Elo pools. The patch-review site swebencharena.com
// has a different author, different participants and a different rating formula.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';
import { checkedRows, guardFrontierSnapshot } from './lb-w4-webb-snapshot.ts';

const dataset = 'https://huggingface.co/datasets/SWE-Arena/leaderboard_data';
const pools = {
  model: { id: 'swe-arena', size: 23, witness: 'MiMo-V2-Flash' },
  chatbot: { id: 'swe-chatbot-arena', size: 37, witness: 'Voxtral Small 24B 2507' },
  agent: { id: 'swe-agent-arena', size: 8, witness: 'Claude Code' },
};
type Pool = keyof typeof pools;
type Entry = Record<string, unknown>;

function value(row: Entry, key: string, min = -Infinity, max = Infinity): number {
  const v = row[key];
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max)
    throw new Error('SWE-Arena: invalid ' + key);
  return v;
}

function label(row: Entry, key: string): string {
  const s = row[key];
  if (typeof s !== 'string' || !s.trim()) throw new Error('SWE-Arena: missing ' + key);
  return s.trim();
}

// These are complete systems. In particular the published Grok CLI is Superagent's
// independent client. MiniMax's platform CLI is distinct from MiniMax Code.
function agentName(r: Entry) {
  const name = label(r, 'Agent');
  const provider = label(r, 'Provider');
  const website = label(r, 'Website');
  if (!website.startsWith('https://')) throw new Error('SWE-Arena: invalid agent URL');
  if (name === 'Grok CLI') {
    if (provider !== 'Superagent' || website !== 'https://github.com/superagent-ai/grok-cli')
      throw new Error('SWE-Arena: review Grok CLI identity');
    return 'Superagent Grok CLI';
  }
  if (name === 'MiniMax CLI' && (provider !== 'MiniMax AI' || website !== 'https://github.com/MiniMax-AI/cli'))
    throw new Error('SWE-Arena: review MiniMax CLI identity');
  return name;
}

export function readSweArena(data: unknown, pool: Pool): LeaderboardRow[] {
  const { id, size, witness } = pools[pool];
  if (!Array.isArray(data)) throw new Error(id + ': standings missing');
  const rows = data.map((item): LeaderboardRow => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(id + ': invalid row');
    const r: Entry = item;
    const system = pool === 'agent';
    if (system ? 'Model' in r : 'Agent' in r) throw new Error(id + ': wrong pool');
    const model = system ? agentName(r) : guardFrontierSnapshot(label(r, 'Model'));
    if (model === 'Nemotron Nano 9B V2' && r.Organization !== 'NVIDIA')
      throw new Error(id + ': review Nemotron identity');
    const metrics: Record<string, number> = {
      winRate: value(r, 'Win Rate', 0, 1) * 100,
      pageRank: value(r, 'PageRank Score', 0, 1),
      rank: value(r, 'Rank', 1, data.length),
      bradleyTerry: value(r, 'Bradley-Terry Coefficient'),
      eigenvector: value(r, 'Eigenvector Centrality Value'),
      modularity: value(r, 'Newman Modularity Score'),
    };
    if (!Number.isInteger(metrics.rank)) throw new Error(id + ': noninteger rank');
    if (r['Conversation Efficiency Index'] !== null || pool !== 'chatbot')
      metrics.cei = value(r, 'Conversation Efficiency Index', -1, 1);
    if (r['Conversation Consistency Index'] !== null)
      metrics.consistency = value(r, 'Conversation Consistency Index', 0, 1);
    const high = !system && model === 'o3 Mini High';
    return {
      model: high ? 'o3-mini' : model, score: value(r, 'Elo Score'), metrics,
      ...(high && { setting: 'high' }),
      ...(system && { harness: model, agentOrg: label(r, 'Provider') }),
    };
  });
  // The two model files have the same schema. Catch swapped files even on a first import.
  if (!rows.some(r => r.model === witness)) throw new Error(id + ': unexpected pool');
  return checkedRows(rows, size, id);
}

export function sweArena(pool: Pool): Leaderboard {
  const file = pool + '_arena.json';
  const feed = dataset + '/resolve/main/' + file;
  return {
    benchmark: pools[pool].id,
    url: dataset + '/blob/main/' + file,
    feed,
    terms: 'SWE-Arena publishes these aggregate standings in its public Hugging Face dataset.',
    retainParticipants: true,
    ...(pool === 'model' && { reference: ['OpenCode'] }),
    ...(pool === 'agent' && { aliasesOnly: true, harnesses: 'system' as const }),
    ...(pool !== 'agent' && { aliases: {
      'Nemotron Nano 9B V2': 'nvidia-nemotron-nano-9b-v2',
      ...(pool === 'model' && { 'Mixtral 8x22B Instruct': 'mixtral-8x22b' }),
    } }),
    stats: {
      winRate: { name: 'Win rate', unit: '%', better: 'higher' },
      cei: { name: 'Conversation Efficiency Index', unit: 'score', better: 'higher' },
      pageRank: { name: 'PageRank Score', unit: 'score', better: 'higher' },
      rank: { name: 'Published rank', unit: 'count', better: 'lower' },
      consistency: { name: 'Conversation Consistency Index', unit: 'score' },
      bradleyTerry: { name: 'Bradley-Terry coefficient', unit: 'score' },
      eigenvector: { name: 'Eigenvector centrality', unit: 'score' },
      modularity: { name: 'Newman modularity', unit: 'score' },
    },
    async fetch() {
      return readSweArena(await fetchJson<unknown>(feed), pool);
    },
  };
}
