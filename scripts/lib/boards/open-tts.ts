// Shared reader for Hugging Face Open TTS Leaderboard's public Gradio refresh callback, filtered
// to a single evaluation dataset (such as Seed-TTS or MiniMax). Keeps both non-cloning and voice-cloning
// rows, per-language WER/CER parts, and speed/quality stats published by the Space.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson, fetchText } from '../util.ts';
import { text } from '../html.ts';

export const OPEN_TTS_URL = 'https://huggingface.co/spaces/hf-audio/open_tts_leaderboard';
export const OPEN_TTS_FEED = 'https://hf-audio-open-tts-leaderboard.hf.space/gradio_api/call/_refresh_leaderboard';
export const OPEN_TTS_CONFIG = 'https://hf-audio-open-tts-leaderboard.hf.space/config';
export const OPEN_TTS_TERMS = 'Hugging Face allows crawling. The Space and source datasets retain their respective licenses.';

export const LANGUAGE_SPECS: readonly [flag: string, name: string, metric: 'WER' | 'CER', key: string][] = [
  ['🇬🇧', 'English', 'WER', 'englishWer'],
  ['🇨🇳', 'Chinese', 'CER', 'chineseCer'],
  ['🇫🇷', 'French', 'WER', 'frenchWer'],
  ['🇪🇸', 'Spanish', 'WER', 'spanishWer'],
  ['🇩🇪', 'German', 'WER', 'germanWer'],
  ['🇮🇹', 'Italian', 'WER', 'italianWer'],
  ['🇯🇵', 'Japanese', 'CER', 'japaneseCer'],
  ['🇰🇷', 'Korean', 'CER', 'koreanCer'],
  ['🇷🇺', 'Russian', 'WER', 'russianWer'],
  ['🇭🇰', 'Cantonese', 'CER', 'cantoneseCer'],
  ['🇵🇹', 'Portuguese', 'WER', 'portugueseWer'],
  ['🇳🇱', 'Dutch', 'WER', 'dutchWer'],
  ['🇵🇱', 'Polish', 'WER', 'polishWer'],
  ['🇨🇿', 'Czech', 'WER', 'czechWer'],
  ['🇷🇴', 'Romanian', 'WER', 'romanianWer'],
  ['🇬🇷', 'Greek', 'WER', 'greekWer'],
  ['🇫🇮', 'Finnish', 'WER', 'finnishWer'],
  ['🇹🇷', 'Turkish', 'WER', 'turkishWer'],
  ['🇸🇦', 'Arabic', 'WER', 'arabicWer'],
  ['🇮🇳', 'Hindi', 'WER', 'hindiWer'],
  ['🇮🇩', 'Indonesian', 'WER', 'indonesianWer'],
  ['🇹🇭', 'Thai', 'CER', 'thaiCer'],
  ['🇻🇳', 'Vietnamese', 'WER', 'vietnameseWer'],
  ['🇮🇷', 'Persian', 'CER', 'persianCer'],
  ['🇺🇦', 'Ukrainian', 'WER', 'ukrainianWer'],
  ['🇸🇪', 'Swedish', 'WER', 'swedishWer'],
  ['🇩🇰', 'Danish', 'WER', 'danishWer'],
  ['🇳🇴', 'Norwegian', 'WER', 'norwegianWer'],
  ['🇵🇭', 'Filipino', 'WER', 'filipinoWer'],
  ['🇲🇾', 'Malay', 'WER', 'malayWer'],
  ['🇭🇺', 'Hungarian', 'WER', 'hungarianWer'],
  ['🇮🇱', 'Hebrew', 'WER', 'hebrewWer'],
  ['🇧🇬', 'Bulgarian', 'WER', 'bulgarianWer'],
  ['🇭🇷', 'Croatian', 'WER', 'croatianWer'],
  ['🇸🇰', 'Slovak', 'WER', 'slovakWer'],
  ['🇦🇩', 'Catalan', 'WER', 'catalanWer'],
];

const HEADER_TO_PART: Record<string, string> = Object.fromEntries(
  LANGUAGE_SPECS.map(([flag, , metric, key]) => [`${flag} ${metric}`, key]),
);

export const OPEN_TTS_PARTS: Record<string, string> = Object.fromEntries(
  LANGUAGE_SPECS.map(([, name, metric, key]) => [key, `${name} ${metric}`]),
);

const STAT_HEADERS: Record<string, string> = {
  'Average RTFx ⬆️': 'averageRtfx',
  'Average SIM ⬆️': 'averageSim',
  'UTMOS (en) ⬆️': 'utmosEn',
  'KOMOS (ko) ⬆️': 'komosKo',
};

export const OPEN_TTS_STATS: NonNullable<Leaderboard['stats']> = {
  averageRtfx: { name: 'Average real-time factor', unit: 'speedup', better: 'higher' },
  averageSim: { name: 'Average speaker similarity', unit: 'score', better: 'higher' },
  utmosEn: { name: 'UTMOS (English)', unit: 'score', better: 'higher' },
  komosKo: { name: 'KOMOS (Korean)', unit: 'score', better: 'higher' },
  languagesScored: { name: 'Languages scored', unit: 'count', better: 'higher' },
};

interface GradioConfig {
  components?: { props?: { choices?: (string | [string, string])[] } }[];
}

export async function fetchOpenTtsDataset(datasetLabel: string): Promise<LeaderboardRow[]> {
  const cfg = await fetchJson<GradioConfig>(OPEN_TTS_CONFIG);
  const langComp = cfg.components?.find(
    (c) => Array.isArray(c.props?.choices) && c.props.choices.length > 20 && String(c.props.choices[0]).includes('English'),
  );
  const languages = langComp?.props?.choices?.map((x) => (Array.isArray(x) ? x[1] : x))
    ?? LANGUAGE_SPECS.map(([flag, name]) => `${flag} ${name}`);

  const rows: LeaderboardRow[] = [];
  for (const clone of [false, true]) {
    if (rows.length) await new Promise((resolve) => setTimeout(resolve, 1100));
    const res = await fetch(OPEN_TTS_FEED, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        data: ['latest', '', 35.3, 45, languages, [datasetLabel], clone, [], 0, 'all'],
      }),
      signal: AbortSignal.timeout(60000),
    });
    if (!res.ok) throw new Error(`Open TTS (${datasetLabel}) callback failed: ${res.status}`);
    const { event_id } = (await res.json()) as { event_id?: string };
    if (!event_id || !/^[a-f\d]+$/.test(event_id)) {
      throw new Error(`Missing Open TTS (${datasetLabel}) event id`);
    }
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const stream = await fetchText(`${OPEN_TTS_FEED}/${event_id}`);
    const raw = stream.match(/event: complete\r?\ndata: (.+)/)?.[1];
    if (!raw) throw new Error(`Incomplete Open TTS (${datasetLabel}) callback stream`);

    const valid = raw.replace(/"(?:\\.|[^"\\])*"|\bNaN\b/g, (tok) => (tok === 'NaN' ? 'null' : tok));
    const parsed = JSON.parse(valid) as [{ value: { headers: string[]; data: (number | string | null)[][] } }];
    const table = parsed[0]?.value;
    if (!table || !Array.isArray(table.headers) || !Array.isArray(table.data)) {
      throw new Error(`Unexpected Open TTS (${datasetLabel}) table payload`);
    }

    const col = (label: string): number => {
      const idx = table.headers.indexOf(label);
      if (idx < 0) throw new Error(`Missing Open TTS (${datasetLabel}) column ${label}`);
      return idx;
    };
    const scoreIdx = table.headers.indexOf('Average ER ⬇️') >= 0 ? col('Average ER ⬇️') : col('Average WER ⬇️');
    const modelIdx = col('Model');
    const sizeIdx = table.headers.indexOf('Size (B)');
    const licenseIdx = table.headers.indexOf('License');
    const coverageIdx = table.headers.indexOf('Coverage');

    for (const r of table.data) {
      const score = r[scoreIdx];
      const rawModel = r[modelIdx];
      if (typeof score !== 'number' || !Number.isFinite(score) || !rawModel) continue;

      const metrics: Record<string, number> = {};
      table.headers.forEach((h, i) => {
        const val = r[i];
        if (typeof val !== 'number' || !Number.isFinite(val)) return;
        const partKey = HEADER_TO_PART[h];
        if (partKey) {
          metrics[partKey] = val;
          return;
        }
        const statKey = STAT_HEADERS[h];
        if (statKey) metrics[statKey] = val;
      });

      if (coverageIdx >= 0) {
        const cov = Number.parseInt(String(r[coverageIdx] ?? ''), 10);
        if (Number.isFinite(cov) && cov > 0) metrics.languagesScored = cov;
      }

      const modelHtml = String(rawModel);
      const model = text(modelHtml).replace(/(?:\s+(?:NEW|PARETO))+(?=\s*[¹²³⁴⁵⁶⁷⁸⁹⁰]*$)/g, '').replace(/\s*[¹²³⁴⁵⁶⁷⁸⁹⁰]+$/, '').trim();
      if (!model) continue;

      const href = modelHtml.match(/href="([^"]+)"/)?.[1];
      const link = href && /^https?:\/\/\S+$/.test(href) ? href : undefined;
      const size = sizeIdx >= 0 ? r[sizeIdx] : undefined;
      const params = typeof size === 'number' && Number.isFinite(size) && size > 0 ? size : undefined;
      const license = licenseIdx >= 0 ? text(String(r[licenseIdx] ?? '')).trim() || undefined : undefined;

      rows.push({
        model,
        score,
        setting: clone ? 'Voice cloning' : 'Without voice cloning',
        ...(link ? { link } : {}),
        ...(params !== undefined ? { params } : {}),
        ...(license ? { license } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
  }
  if (!rows.length) throw new Error(`No rows returned for Open TTS (${datasetLabel})`);
  return rows;
}
