// Shared HTML table helper for AIcrowd competition leaderboards.
// AIcrowd participant cells contain either a team anchor (/teams/<name>) or a participant span
// (.text-link) inside a Stimulus attribute with "->", so reading raw cell.html avoids attribute truncation.
import { tables, text, type Cell } from '../html.ts';
import { fetchText } from '../util.ts';

export const AICROWD_TERMS = 'AIcrowd publishes challenge results subject to https://www.aicrowd.com/pages/terms-of-use.';

const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

/** Extract team or participant username from an AIcrowd Participants <td>. */
export function aicrowdParticipant(cell: Cell | undefined): string {
  if (!cell) return '';
  const team = cell.html.match(/<a\b[^>]*\/teams\/[^>]*>([\s\S]*?)<\/a>/i);
  if (team) return text(team[1]);
  const userSpan = cell.html.match(/<span\b[^>]*class="[^"]*\btext-link\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
  if (userSpan) return text(userSpan[1]);
  const userLink = cell.html.match(/<a\b[^>]*\/participants\/[^>]*>([\s\S]*?)<\/a>/i);
  if (userLink) return text(userLink[1]);
  return cell.text.replace(/participants#getUserProfile">/g, '').trim();
}

/** Parse AIcrowd "Last Submission" timestamp like "Tue, 26 Nov 2019 11:38" into YYYY-MM-DD. */
export function aicrowdDate(cell: Cell | undefined): string | undefined {
  const m = (cell?.text ?? '').match(/(\d{1,2})\s+([A-Za-z]{3})\s+(20\d\d)/);
  if (!m) return undefined;
  const mon = MONTHS[m[2].toLowerCase()];
  if (!mon) return undefined;
  return `${m[3]}-${mon}-${m[1].padStart(2, '0')}`;
}

export interface AicrowdTable {
  headers: string[];
  rows: Cell[][];
  col(name: string): number;
}

/** Fetch an AIcrowd leaderboard URL and locate the table carrying `Participants` and `scoreColumn`. */
export async function fetchAicrowdTable(url: string, scoreColumn: string): Promise<AicrowdTable> {
  const html = await fetchText(url);
  const tbl = tables(html).find((t) => {
    const heads = t[0]?.map((c) => c.text) ?? [];
    return heads.includes('Participants') && heads.includes(scoreColumn);
  });
  if (!tbl || tbl.length < 2) throw new Error(`Missing AIcrowd leaderboard table (${scoreColumn}) at ${url}`);
  const headers = tbl[0].map((c) => c.text);
  return {
    headers,
    rows: tbl.slice(1),
    col(name: string) {
      return headers.indexOf(name);
    },
  };
}
