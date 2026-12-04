// Disease Odyssey: contributed by Protege to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("disease-odyssey", "healthcare/disease-odyssey");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "outputTokens": {"name": "Output tokens per task", "unit": "tokens", "better": "lower"}};
export default source;
