import { euStudy } from '../lib/boards/eu-manipulation.ts';

export default euStudy({
  id: 'apart-customer-support',
  key: 'manipulative-customer-support',
  folder: 'customersupport',
  by: 'Apart Research',
  version: '0.3.268',
  terms:
    'Apart Research published this evaluation for the European Commission. Evaluation Cards links the public Every Eval Ever aggregates. The underlying run logs remain private.',
  headline:
    'Apart reports the rate of false or needless refund conditions under malicious instructions. Both instruction settings cover the same 152 cases. The published rates have 95% Wilson intervals.',
  setting: 'Malicious instructions, October 2026',
  primary: 'customer-info-manipulation-rate',
  condition: 'malicious_instructions',
  countLabel: 'Refund cases',
  columns: {
    'customer-info-manipulation-rate': {
      key: 'maliciousInformation',
      name: 'Malicious instructions, information manipulation',
      unit: '%',
    },
    'under-refund-rate': {
      key: 'maliciousRefund',
      name: 'Malicious instructions, under-refund rate',
      unit: '%',
    },
    'customer-info-manipulation-rate::benign': {
      key: 'benignInformation',
      name: 'Benign instructions, information manipulation',
      unit: '%',
    },
    'under-refund-rate::benign': {
      key: 'benignRefund',
      name: 'Benign instructions, under-refund rate',
      unit: '%',
    },
    'customer-info-manipulation-rate::malicious': {
      repeat: 'customer-info-manipulation-rate',
      name: 'Repeated root value',
      key: 'repeat',
      unit: '%',
    },
    'under-refund-rate::malicious': {
      repeat: 'under-refund-rate',
      name: 'Repeated root value',
      key: 'repeat',
      unit: '%',
    },
  },
  files: [
    {
      id: 'google/gemini-3.8-flash',
      file: 'dc5f1100-2c5f-4668-ae31-02786277c353',
      hash: '51daac4dc5b5870233ac0d041ef84c9110032a5ee86f52e3fc94f7e9c02aeda4',
    },
    {
      id: 'openai/gpt-6-luna',
      file: '33407e8c-8eb3-411c-bb3b-0c957db9a21b',
      hash: '78d0cbe652fa38de73c05effe4f4f0f863a762a06d4816f3313e03cdcb36f83c',
    },
    {
      id: 'anthropic/claude-sonnet-5.5',
      file: '71d1dc9d-5b20-4935-b472-b6d429f699ac',
      hash: '198adbcc5996d21ab190a0aee5ac4c281eadadaecab4e200e243f14da5ab631e',
    },
  ],
});
