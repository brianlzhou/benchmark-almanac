// TomoBench: contributed by Tomo to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("tomobench", "personal-agents/tomobench");
delete source.chart;
source.stats = {"k": {"name": "Attempts (k)", "unit": "count"}};
export default source;
