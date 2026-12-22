// These are distinct tasks with different stopping rules. None supersedes the others.
export const phailBoards = {
  'phail-droid-everyday': { name: 'DROID Everyday', slug: 'droid', simulation: false, seconds: 240, unit: '% success' },
  phail: { name: 'Pick and Place', slug: 'pick-and-place-droid-v1.0', simulation: false, seconds: 120, unit: '% items placed' },
  'phail-robolab': { name: 'RoboLab-120', slug: 'robolab', simulation: true, seconds: 300, unit: '% subtask score' },
  'phail-molmospaces': { name: 'MolmoSpaces-320', slug: 'molmospaces', simulation: true, seconds: 46, unit: '% success' },
} as const;
export type PhailId = keyof typeof phailBoards;
