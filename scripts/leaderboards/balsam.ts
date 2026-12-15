// BALSAM (King Salman Global Academy for Arabic Language & SDAIA): Arabic LLM benchmark across 14 task categories.
// Reads the public HTML table view (robots.txt allows / and disallows /api/).
// Score is the overall average score (0 to 1); all 14 task categories are preserved as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://benchmarks.ksaa.gov.sa/b/balsam/leaderboard/table-view';

const CATEGORY_MAP: Record<string, [string, string]> = {
  'الكتابة الإبداعية': ['creativeWriting', 'Creative writing'],
  'التضمين': ['entailment', 'Entailment'],
  'ملء الفراغ': ['fillInBlank', 'Fill in the blank'],
  'استخلاص المعلومات': ['infoExtraction', 'Information extraction'],
  'المنطق': ['reasoning', 'Reasoning'],
  'تنفيذ البرنامج': ['programExecution', 'Program execution'],
  'الإجابة عن الأسئلة': ['qa', 'Question answering'],
  'فهم المقروء': ['readingComp', 'Reading comprehension'],
  'توسيم السلاسل النصية': ['sequenceLabeling', 'Sequence labeling'],
  'التلخيص': ['summarization', 'Summarization'],
  'تصنيف النصوص': ['textClassification', 'Text classification'],
  'التعديل على النصوص': ['textEditing', 'Text editing'],
  'الترجمة الآلية والنقل الصوتي': ['translation', 'Machine translation and transliteration'],
  'الدقة المعلوماتية': ['factuality', 'Factual accuracy'],
};

const UNDATED = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]5[- ]?pro|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1))$/i;

const board: Leaderboard = {
  benchmark: 'balsam',
  url: URL,
  feed: `${URL} (public HTML leaderboard table)`,
  terms: 'Public leaderboard page published by KSAA and SDAIA; robots.txt allows / and disallows /api/, so only the HTML page is read.',
  parts: Object.fromEntries(Object.values(CATEGORY_MAP).map(([k, name]) => [k, { name, group: 'Category', unit: 'score' as const, better: 'higher' as const }])),
  aliases: {
    'Cohere Command-A (03-2025)': 'cohere-command-a',
    'Amazon Nova Pro v1.0': 'amazon-nova-pro',
    'Llama-3.3-70B-Instruct-Turbo': 'llama-3-3-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = tables(html).find((rows) => rows[0]?.length >= 10 && rows.length > 5);
    if (!t) throw new Error('BALSAM leaderboard table not found');
    const head = t[0].map((c) => c.text.trim());
    const colParts: [number, string][] = [];
    for (let i = 2; i < head.length; i++) {
      const mapped = CATEGORY_MAP[head[i]];
      if (mapped) colParts.push([i, mapped[0]]);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const rawModel = r[0]?.text.trim();
      const score = num(r[1]?.text);
      if (!rawModel || score === undefined) continue;
      const model = UNDATED.test(rawModel) ? `${rawModel} (snapshot unspecified)` : rawModel;
      const metrics: Record<string, number> = {};
      for (const [idx, key] of colParts) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[key] = v;
      }
      rows.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`BALSAM expected >= 10 models, got ${rows.length}`);
    return rows;
  },
};
export default board;
