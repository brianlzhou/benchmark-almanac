// AIM Grounding: contributed by Zeta to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("aim-grounding", "marketing/aim-grounding");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}};
export default source;
