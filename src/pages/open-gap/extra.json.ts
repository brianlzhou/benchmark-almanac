// The open and closed page's extra data (src/lib/gap-data.ts): which models have open weights, their ECI scores for
// the scale, and the preset sets of benchmarks. The /open-gap/ page loads it beside /build/matrix.json.
import { gapExtra } from '../../lib/gap-data.ts';

export function GET() {
  return new Response(JSON.stringify(gapExtra()), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
