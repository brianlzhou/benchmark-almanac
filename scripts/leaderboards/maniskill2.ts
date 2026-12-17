import { vlaPaperBoard } from '../lib/boards/vla-reports.ts';

export default vlaPaperBoard('maniskill2',
  'Mean success rate across five standard ManiSkill2 tasks in the October 2026 release. Each row uses all five scores from one evaluation.',
  {
    pickCube: 'Pick cube', stackCube: 'Stack cube', pickSingleYcb: 'Pick single YCB',
    pickSingleEgad: 'Pick single EGAD', pickClutterYcb: 'Pick clutter YCB',
  });
