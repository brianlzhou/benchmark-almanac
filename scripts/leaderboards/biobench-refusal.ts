// BioBench-Refusal: contributed by LatchBio to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("biobench-refusal", "biosecurity/biobench-refusal");
delete source.chart;
source.stats = {"k": {"name": "Attempts (k)", "unit": "count"}};
export default source;
