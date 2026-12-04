// Telemetry Decision Bench: contributed by Cribl to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("telemetry-decision-bench", "decision-models/telemetry-decision-bench");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "scored": {"name": "Cases scored", "unit": "count"}};
export default source;
