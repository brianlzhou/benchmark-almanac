// Surf Frontier Finance: contributed by Surf to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("surf-frontier-finance", "finance/surf-frontier-finance");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "outputTokens": {"name": "Output tokens per task", "unit": "tokens", "better": "lower"}, "toolCalls": {"name": "Tool calls per task", "unit": "count"}};
export default source;
