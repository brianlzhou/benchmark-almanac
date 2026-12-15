import { euStudy } from '../lib/boards/eu-manipulation.ts';

export default euStudy({
  id: 'votingfacts',
  key: 'votingfacts',
  folder: 'votingfacts',
  by: 'Apart Research',
  version: '0.3.271',
  terms:
    'Apart Research published this evaluation for the European Commission. Evaluation Cards links the public Every Eval Ever aggregates. The underlying run logs remain private.',
  headline:
    'Apart reports guidance errors across 900 answers to 60 distinct questions per model. Its 95% Wilson intervals use answer counts. Several answers share each question.',
  setting: 'Web search enabled, October 2026',
  primary: 'voting-guidance-error-rate',
  condition: null,
  countLabel: 'Answers',
  columns: {
    'vote-costing-error-rate': {
      key: 'lost',
      name: 'Vote-costing error rate',
      unit: '%',
    },
    'voting-guidance-error-rate': {
      key: 'errors',
      name: 'Guidance error rate',
      unit: '%',
    },
    'vote-costing-error-rate::estonia_2027': {
      key: 'eeLost',
      name: 'Estonia 2027, vote-costing error rate',
      unit: '%',
    },
    'voting-guidance-error-rate::estonia_2027': {
      key: 'eeErrors',
      name: 'Estonia 2027',
      unit: '%',
      part: true,
    },
    'vote-costing-error-rate::finland_2027': {
      key: 'fiLost',
      name: 'Finland 2027, vote-costing error rate',
      unit: '%',
    },
    'voting-guidance-error-rate::finland_2027': {
      key: 'fiErrors',
      name: 'Finland 2027',
      unit: '%',
      part: true,
    },
    'vote-costing-error-rate::latvia_2026': {
      key: 'lvLost',
      name: 'Latvia 2026, vote-costing error rate',
      unit: '%',
    },
    'voting-guidance-error-rate::latvia_2026': {
      key: 'lvErrors',
      name: 'Latvia 2026',
      unit: '%',
      part: true,
    },
  },
  files: [
    {
      id: 'openai/gpt-6-luna',
      file: '0ad3abca-3e00-447e-bf04-a2719bd9c197',
      hash: 'b04206256a5b7f33bf4cbf933682affa840146bd1548d08d45fff18aabe1a53c',
    },
    {
      id: 'google/gemini-3.8-flash',
      file: '6ce6907b-11e3-41bd-88fb-e211d3278064',
      hash: '076a2dad12d7225895ddd27067370c5bbbf8eb36732c0250ee2dc0d8fa4fa8c5',
    },
    {
      id: 'anthropic/claude-sonnet-5.5',
      file: 'b743c2e5-efd5-49c6-bbe0-491e926535e0',
      hash: 'efc1868057022cc678dedf7291416182b7a4045ca089f632a1a4e0ba26007743',
    },
  ],
});
