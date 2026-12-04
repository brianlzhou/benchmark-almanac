// StrixBench Black: contributed by Strix to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("strixbench-black", "offensive/strixbench-black");
source.stats = {"cachedTokens": {"name": "Cached input tokens", "unit": "tokens", "better": "lower"}, "cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "recordedOutput": {"name": "Output tokens", "unit": "tokens", "better": "lower"}, "se": {"name": "Standard error", "unit": "%", "better": "lower"}, "stderr": {"name": "Standard error", "unit": "%", "better": "lower"}, "uncachedInput": {"name": "Uncached input tokens", "unit": "tokens", "better": "lower"}};
export default source;
