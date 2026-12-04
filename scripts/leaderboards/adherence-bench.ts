// adherence-bench: contributed by Decagon to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("adherence-bench", "customer-support/adherence-bench");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "publishedSpread": {"name": "Worst-to-best spread", "unit": "%", "better": "lower"}};
export default source;
