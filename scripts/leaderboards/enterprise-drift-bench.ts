// Enterprise Drift Bench: contributed by 8090 to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("enterprise-drift-bench", "defensive/enterprise-drift-bench");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "inputTokens": {"name": "Input tokens", "unit": "tokens", "better": "lower"}, "recordedOutput": {"name": "Output tokens", "unit": "tokens", "better": "lower"}};
export default source;
