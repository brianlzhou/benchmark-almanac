import { incidentIndex } from '../lib/boards/sai-incident-index.ts';

const { board, saiRows, readSAI } = incidentIndex('2.0.1');
export { readSAI, saiRows };
export default board;
