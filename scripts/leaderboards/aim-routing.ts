// AIM Routing: contributed by Zeta to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("aim-routing", "marketing/aim-routing");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}};
export default source;
