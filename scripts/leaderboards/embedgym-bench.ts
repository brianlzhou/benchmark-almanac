import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const TARGET_WEIGHTS = [92, 92, 100, 100, 107, 107];
const TOTAL_TASKS = 598;

// Table 3 groups each pass rate under an MCU and its build framework.
const targets = [
  ['atmega328', 'ATmega328P', 'arduino-cli'], ['atmega2560', 'ATmega2560', 'arduino-cli'],
  ['esp32Arduino', 'ESP32-S3', 'arduino-cli'], ['esp32Idf', 'ESP32-S3', 'esp-idf'],
  ['nrfArduino', 'nRF52840', 'arduino-cli'], ['nrfZephyr', 'nRF52840', 'zephyr'],
] as const;
const levels = [['L1', 'L1-Compile'], ['L2', 'L2-Run'], ['L3', 'L3-Interact']] as const;

const board: Leaderboard = {
  benchmark: 'embedgym-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.21845',
  feed: 'https://arxiv.org/html/2611.21845',
  terms: 'Table 3 from the EmbedGym paper (arXiv:2611.21845, CC BY 4.0).',
  headline: 'Task-weighted overall pass rate across all 598 embedded firmware tasks under L3-Interact feedback.',
  parts: Object.fromEntries(targets.flatMap(([prefix, mcu, framework]) =>
    levels.map(([suffix, group]) => [prefix + suffix, { name: mcu + ' / ' + framework + ' (' + suffix + ')', group, unit: '%' }]))),
  stats: {
    l1Compile: { name: 'L1-Compile Overall', unit: '%' },
    l2Run: { name: 'L2-Run Overall', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.21845');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Multi-turn agent pass rates/i.test(t.caption));
    if (!tbl) throw new Error('EmbedGym Table 3 not found');
    let device = '';
    for (const [index, [, mcu, framework]] of targets.entries()) {
      const col = 1 + index * 5;
      device = tbl.rows[0][col] || device;
      if (device !== mcu || tbl.rows[1][col] !== framework + ' ( N = ' + TARGET_WEIGHTS[index] + ' )' ||
          [0, 2, 4].map((n) => tbl.rows[2][col + n]).join('|') !== 'L1-C|L2-R|L3-I')
        throw new Error('EmbedGym target headers changed');
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^mcu$|^framework$/i.test(name) || isRefRow(name)) continue;
      const pcts = r.slice(1).map((c) => firstNum(c)).filter((v): v is number => v !== undefined);
      if (pcts.length !== 18) continue;
      const targetRates: Record<string, number> = {};
      for (const [i, [prefix]] of targets.entries()) {
        for (const [j, [suffix]] of levels.entries()) {
          const cell = r[1 + i * 5 + j * 2];
          if (!/^\d+(?:\.\d+)?%$/.test(cell) || Number(cell.slice(0, -1)) !== pcts[i * 3 + j])
            throw new Error('Unexpected EmbedGym target percentage');
          targetRates[prefix + suffix] = pcts[i * 3 + j];
        }
      }
      let sumL1 = 0, sumL2 = 0, sumL3 = 0;
      for (let i = 0; i < 6; i++) {
        sumL1 += pcts[i * 3] * TARGET_WEIGHTS[i];
        sumL2 += pcts[i * 3 + 1] * TARGET_WEIGHTS[i];
        sumL3 += pcts[i * 3 + 2] * TARGET_WEIGHTS[i];
      }
      rows.push({
        model: guardSnapshot(name),
        score: round(sumL3 / TOTAL_TASKS, 2),
        metrics: {
          ...targetRates,
          l1Compile: round(sumL1 / TOTAL_TASKS, 2),
          l2Run: round(sumL2 / TOTAL_TASKS, 2),
        },
      });
    }
    return rows;
  },
};

export default board;
