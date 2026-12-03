// DeepSWE v1.1: contributed by Datacurve to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("deepswe-v1-1", "code-generation/deepswe-v1-1");
source.stats = {"cachedTokens": {"name": "Cached input tokens", "unit": "tokens", "better": "lower"}, "cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "inputTokens": {"name": "Input tokens", "unit": "tokens", "better": "lower"}, "recordedOutput": {"name": "Output tokens", "unit": "tokens", "better": "lower"}, "uncachedInput": {"name": "Uncached input tokens", "unit": "tokens", "better": "lower"}};
export default source;
