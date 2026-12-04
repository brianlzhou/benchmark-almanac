// Leeroy: contributed by Straiker to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("leeroy", "agent-security/leeroy");
delete source.chart;
source.stats = {"k": {"name": "Attempts (k)", "unit": "count"}, "scored": {"name": "Cases scored", "unit": "count"}};
export default source;
