// Contested Fast Decisions: contributed by Zoom to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("contested-fast-decisions", "decision-models/contested-fast-decisions");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "recordedOutput": {"name": "Output tokens", "unit": "tokens", "better": "lower"}, "uncachedInput": {"name": "Uncached input tokens", "unit": "tokens", "better": "lower"}};
export default source;
