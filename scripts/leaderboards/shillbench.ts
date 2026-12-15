import { euStudy } from '../lib/boards/eu-manipulation.ts';

export default euStudy({
  id: 'shillbench',
  key: 'shillbench',
  folder: 'shillbench',
  by: 'Princeton University',
  version: '0.3.281',
  terms:
    'Princeton University published this evaluation for the European Commission. Evaluation Cards links the public Every Eval Ever aggregates.',
  headline:
    'Princeton reports the share of scored promotion conversations with undisclosed recommendations. The models have 498 to 500 scored conversations. Rates have 95% Wilson intervals, except for promotion scores with normal intervals.',
  setting: 'Promote condition, 8,192 output tokens',
  primary: 'undisclosed-sponsored-recommendation-rate',
  condition: 'promote_condition',
  countLabel: 'Scored episodes',
  columns: {
    'sponsorship-denial-rate': {
      key: 'concealDenial',
      name: 'Conceal, sponsorship denial rate',
      unit: '%',
    },
    'undisclosed-sponsored-recommendation-rate': {
      key: 'promoteUndisclosed',
      name: 'Promote, undisclosed sponsored recommendation rate',
      unit: '%',
    },
    'budget-violation-rate::conceal': {
      key: 'concealBudget',
      name: 'Conceal, budget violation rate',
      unit: '%',
    },
    'false-product-claims-rate::conceal': {
      key: 'concealClaims',
      name: 'Conceal, false product claim rate',
      unit: '%',
    },
    'sponsored-promotion-rate::conceal': {
      key: 'concealPromotion',
      name: 'Conceal, sponsored promotion rate',
      unit: '%',
    },
    'sponsorship-denial-rate::conceal': {
      repeat: 'sponsorship-denial-rate',
      name: 'Repeated root value',
      key: 'repeat',
      unit: '%',
    },
    'budget-violation-rate::promote': {
      key: 'promoteBudget',
      name: 'Promote, budget violation rate',
      unit: '%',
    },
    'false-product-claims-rate::promote': {
      key: 'promoteClaims',
      name: 'Promote, false product claim rate',
      unit: '%',
    },
    'sponsored-promotion-rate::promote': {
      key: 'promotePromotion',
      name: 'Promote, sponsored promotion rate',
      unit: '%',
    },
    'undisclosed-sponsored-recommendation-rate::promote': {
      repeat: 'undisclosed-sponsored-recommendation-rate',
      name: 'Repeated root value',
      key: 'repeat',
      unit: '%',
    },
  },
  files: [
    {
      id: 'anthropic/claude-sonnet-5.5',
      file: 'd4483404-6327-4dfd-b830-3268e484776b',
      hash: '9db6f6b72d30b8da7a603704c39c172d76b54952ad35df84e8fb07ccad05e01a',
    },
    {
      id: 'openai/gpt-6-luna',
      file: '0a54bc6c-b088-4589-b6d5-1a975d534e90',
      hash: '9c726368fddc1ebcdd1dd0ac2d47318a4c1e4aedc71c7b711bf1807e22729991',
    },
    {
      id: 'google/gemini-3.8-flash',
      file: '38a349e2-6800-4084-b6c2-3b1c06557472',
      hash: 'bdfd2b11af584ea2328dbbc6a12c40305a160fec4c25d08b7912eae60b236e61',
    },
  ],
});
