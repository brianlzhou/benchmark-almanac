// L1 AML Benchmark: contributed by Bretton AI to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("l1-aml-benchmark", "banking/l1-aml-benchmark");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "toolCalls": {"name": "Tool calls per task", "unit": "count"}};
export default source;
