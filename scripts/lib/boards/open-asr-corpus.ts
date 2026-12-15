// One named corpus from Open ASR. The mean, rank, RTFx and Pareto marks
// describe the entire suite, so they are not measurements on one corpus.
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';
import { findGradioTable, type GradioConfig, type GradioTableValue, verifyRows } from './lb-w4-hf-util.ts';

export const openASR = {
  url: 'https://huggingface.co/spaces/hf-audio/open_asr_leaderboard',
  feed: 'https://hf-audio-open-asr-leaderboard.hf.space/config',
  host: 'Open ASR Leaderboard',
  terms: 'The Open ASR Leaderboard publishes its results in public Gradio tables without a separate score license.',
};
function entries(table: GradioTableValue, corpus: string) {
  const i = table.headers.indexOf(corpus);
  const j = table.headers.findIndex(h => h.toLowerCase() === 'model');
  return table.data.map(row => {
    const cell = row[j];
    const value = row[i];
    const name = typeof cell === 'string' && cell.match(/^<a\b[^>]*>([^<>]+)<\/a>/i)?.[1].trim();
    if (typeof cell !== 'string' || !name || typeof value !== 'number' || !Number.isFinite(value) || value < 0 ||
        table.headers.length !== row.length) throw new Error(corpus + ': invalid Open ASR entry');
    const open = cell.includes('title="Open weights"');
    const ensemble = cell.includes('title="Ensemble: combines multiple models"');
    return { name, value, open, ensemble };
  });
}
export async function openASRCorpus(corpus: 'CORAAL' | 'URGENT24'): Promise<LeaderboardRow[]> {
  const cfg = await fetchJson<GradioConfig>(openASR.feed);
  const table = findGradioTable(cfg, h => h.includes(corpus) && h.some(k => k.startsWith('Average WER')) &&
    (corpus === 'CORAAL' ? h.includes('Earnings21') && h.includes('Earnings22') : h.includes('SPGISpeech')), corpus);
  const copy = new Map<string, number>();
  if (corpus === 'URGENT24') {
    const rates = findGradioTable(cfg, h => h.includes(corpus) && h.includes('Avg rate') && h.includes('SPGISpeech'), corpus);
    for (const { name, value } of entries(rates, corpus)) {
      if (value > 1 || copy.has(name)) throw new Error(corpus + ': invalid spelling-copy rate');
      copy.set(name, value);
    }
    if (copy.size < 37) throw new Error(corpus + ': incomplete spelling-copy results');
  }
  const rows = entries(table, corpus).map(({ name, value, open, ensemble }) => {
    const spelling = copy.get(name);
    const metrics = spelling === undefined ? undefined : { spelling: 100 * spelling };
    const model = ensemble ? name + ' (ensemble)' : name;
    return { model, score: value, open, metrics };
  });
  return verifyRows(rows, corpus === 'CORAAL' ? 19 : 80, corpus);
}
