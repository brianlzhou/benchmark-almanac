// The claims table's rows after the first FIRST_ROWS, as batches of row HTML. The page's HTML holds only the first
// rows, so it stays small, and its script adds these a batch at a time (src/scripts/more-rows.ts). The same
// component renders both, so the rows are identical.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import ClaimRows from '../../components/ClaimRows.astro';
import { claimPairs, claimNote } from '../../lib/claims.ts';
import { FIRST_ROWS } from '../../lib/claims-page.ts';

const BATCH = 250;

export async function GET() {
  const container = await AstroContainer.create();
  const hasNotes = claimPairs.some((p) => claimNote(p));
  const batches: string[] = [];
  for (let i = FIRST_ROWS; i < claimPairs.length; i += BATCH)
    batches.push(await container.renderToString(ClaimRows, { props: { pairs: claimPairs.slice(i, i + BATCH), model: true, benchmark: true, filter: true, hasNotes, later: true } }));
  return new Response(JSON.stringify(batches), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
