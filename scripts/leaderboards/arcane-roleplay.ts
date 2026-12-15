import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'DeepSeek-V4 Flash': 'DeepSeek-V4-Flash',
  'DeepSeek-V4 Pro': 'DeepSeek-V4-Pro',
  'Qwen3 8B': 'Qwen3-8B',
  'Qwen3 32B': 'Qwen3-32B',
  'ARCANE-DPO 8B': 'ArcANE-8B-DPO',
  'ARCANE-DPO 32B': 'ArcANE-32B-DPO',
};

const board: Leaderboard = {
  benchmark: 'arcane-roleplay',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1998/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1998.pdf',
  terms: 'Table 2 from the ArcANE paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall arc-aware narrative fidelity score (0-100 scale) averaged across In-Scenario, In-World, and Out-of-World probes and four metrics on the five-novel validated slice of ArcANE.',
  harnesses: 'system',
  parts: {
    inScenario: { name: 'In-Scenario', group: 'Probe category' },
    inWorld: { name: 'In-World', group: 'Probe category' },
    outOfWorld: { name: 'Out-of-World', group: 'Probe category' },
  },
  stats: {
    apf: { name: 'Action Phase-Fidelity (APF)', unit: 'score', better: 'higher' },
    rpf: { name: 'Reasoning Phase-Fidelity (RPF)', unit: 'score', better: 'higher' },
    rae: { name: 'Reasoning-Action Entailment (RAE)', unit: 'score', better: 'higher' },
    ptf: { name: 'Phase Trajectory Fidelity (PTF)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Family\s+Size\s+Mode\s+In-Scenario/, /Table\s+2:\s*Main results/, 8000);
    const rows: LeaderboardRow[] = [];
    let currentFamily = '';
    let currentSize = '';

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.*?)\b(Vanilla|Summary|RAG|LifeChoice|TimeChara|Arc)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const prefix = cleanCell(m[1]).replace(/\bA\s+RC\s+ANE-DPO\b/i, 'ARCANE-DPO');
      if (prefix) {
        const parts = prefix.split(/\s+/);
        if (parts.length >= 2) {
          currentFamily = parts.slice(0, -1).join(' ');
          currentSize = parts[parts.length - 1];
        } else {
          currentSize = parts[0];
        }
      }
      if (!currentFamily || !currentSize) continue;
      const mode = m[2];
      const nums = m.slice(3).map(Number);
      const [isApf, isRpf, isRae, isPtf, iwApf, iwRpf, iwRae, iwPtf, owApf, owRpf, owRae, owPtf, overall] = nums;
      const rawKey = `${currentFamily} ${currentSize}`;
      const model = MODEL_MAP[rawKey] ?? guardSnapshot(rawKey);
      const row: LeaderboardRow = {
        model,
        score: overall,
        metrics: {
          inScenario: round((isApf + isRpf + isRae + isPtf) / 4, 1),
          inWorld: round((iwApf + iwRpf + iwRae + iwPtf) / 4, 1),
          outOfWorld: round((owApf + owRpf + owRae + owPtf) / 4, 1),
          apf: round((isApf + iwApf + owApf) / 3, 1),
          rpf: round((isRpf + iwRpf + owRpf) / 3, 1),
          rae: round((isRae + iwRae + owRae) / 3, 1),
          ptf: round((isPtf + iwPtf + owPtf) / 3, 1),
        },
      };
      if (mode !== 'Vanilla') row.harness = mode;
      rows.push(row);
    }

    if (rows.length < 36) throw new Error(`ArcANE Table 2 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
