// The catalog's three-way history classification task is the Stanford MedHELM CLEAR scenario.
import { medhelmGroup } from '../lib/boards/pub-medhelm-groups.ts';

export default medhelmGroup('clear-clinical-information-extraction', 'clear',
  'MedHELM reports mean exact match across 13 conditions, with up to 100 evaluation instances per condition.');
