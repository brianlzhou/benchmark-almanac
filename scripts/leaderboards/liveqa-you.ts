// LiveQA: contributed by You.com to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("liveqa-you", "web-search/liveqa");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "se": {"name": "Standard error", "unit": "%", "better": "lower"}, "stderr": {"name": "Standard error", "unit": "%", "better": "lower"}};
export default source;
