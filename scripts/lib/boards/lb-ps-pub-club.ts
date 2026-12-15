// Shared parser for Table 4 of the CLUB Catalan benchmark paper (Armengol-Estapé et al., arXiv:2107.07903),
// which reports F1 / Exact Match (%) for both ViquiQuAD and XQuAD-ca across five Catalan/multilingual encoders.
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { pdfText } from './pdf-text.ts';
import { checked } from './arxiv-span-tables.ts';

export const CLUB_URL = 'https://arxiv.org/abs/2107.07903';
export const CLUB_PDF = 'https://arxiv.org/pdf/2107.07903';

export async function fetchClubQa(task: 'viquiquad' | 'xquad-ca'): Promise<LeaderboardRow[]> {
  const txt = await pdfText(CLUB_PDF);
  const t4End = txt.indexOf('Table 4:');
  if (t4End < 0) throw new Error('CLUB Table 4 caption not found in PDF');
  const headerIdx = txt.lastIndexOf('QA (ViquiQuAD)', t4End);
  if (headerIdx < 0) throw new Error('CLUB Table 4 header not found in PDF');
  const block = txt.slice(headerIdx, t4End);
  const lines = block.split('\n').slice(1);

  const rows: LeaderboardRow[] = [];
  let prevModel = '';
  for (const line of lines) {
    // Each row ends with two "F1/EM (epoch)" pairs: QA (ViquiQuAD) followed by QA (XQuAD).
    const m = line.match(
      /^\s*(.+?)\s+\d+\.\d+\s*\(\d+\)\s+\d+\.\d+\s*\(\d+\)\s+\d+\.\d+\s*\(\d+\)\s+\d+\.\d+\s*\(\d+\)\s+(\d+\.\d+)\/(\d+\.\d+)\s*\(\d+\)\s+(\d+\.\d+)\/(\d+\.\d+)\s*\(\d+\)/,
    );
    if (!m) continue;
    const rawLabel = m[1].trim();
    const isDecontam = /^\+\s*decontaminate/i.test(rawLabel);
    const model = isDecontam ? prevModel : rawLabel;
    if (!isDecontam) prevModel = model;
    const f1 = Number(task === 'viquiquad' ? m[2] : m[4]);
    const em = Number(task === 'viquiquad' ? m[3] : m[5]);
    rows.push({
      model,
      score: f1,
      setting: isDecontam ? 'decontaminated' : undefined,
      date: '2021-07-16',
      metrics: { em },
    });
  }
  return checked(rows, 5);
}
