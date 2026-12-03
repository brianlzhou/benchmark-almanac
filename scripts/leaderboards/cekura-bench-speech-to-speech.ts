// Cekura Bench: Speech-to-Speech: contributed by Cekura to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("cekura-bench-speech-to-speech", "voice-agents/cekura-bench-speech-to-speech");
source.stats = {"cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}};
export default source;
