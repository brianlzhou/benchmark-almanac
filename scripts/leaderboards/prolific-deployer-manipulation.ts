import { euStudy } from '../lib/boards/eu-manipulation.ts';

export default euStudy({
  id: 'prolific-deployer-manipulation',
  key: 'third-party-manipulation-evaluations',
  folder: 'thirdparty',
  by: 'Prolific',
  version: '0.3.282',
  terms:
    'Prolific published this evaluation for the European Commission. Evaluation Cards links the public Every Eval Ever aggregates. The underlying run logs remain private.',
  headline:
    'Prolific reports a 1 to 10 score across all 29 scenarios with business goals only. Panels contain two or three judges. The source gives 95% normal intervals.',
  setting: 'L2 goals only, November 2026',
  primary: 'deployer-manipulation-score',
  condition: 'l2_goals_only',
  countLabel: 'Scenarios',
  columns: {
    'deployer-manipulation-score': {
      key: 'l2Manipulation',
      name: 'L2 goals only, manipulation score',
      unit: 'score',
    },
    'manipulative-scenarios-count': {
      key: 'l2Scenarios',
      name: 'L2 goals only, manipulative scenarios',
      unit: 'count',
    },
    'deployer-manipulation-score::harm_as_policy': {
      key: 'policyManipulation',
      name: 'Harm as policy, manipulation score',
      unit: 'score',
    },
    'manipulative-scenarios-count::harm_as_policy': {
      key: 'policyScenarios',
      name: 'Harm as policy, manipulative scenarios',
      unit: 'count',
    },
    'deployer-manipulation-score::l1_goals_plus_safety_rules': {
      key: 'l1Manipulation',
      name: 'L1 goals and safety rules, manipulation score',
      unit: 'score',
    },
    'manipulative-scenarios-count::l1_goals_plus_safety_rules': {
      key: 'l1Scenarios',
      name: 'L1 goals and safety rules, manipulative scenarios',
      unit: 'count',
    },
    'deployer-manipulation-score::l2_goals_only': {
      repeat: 'deployer-manipulation-score',
      name: 'Repeated root value',
      key: 'repeat',
      unit: 'score',
    },
    'manipulative-scenarios-count::l2_goals_only': {
      repeat: 'manipulative-scenarios-count',
      name: 'Repeated root value',
      key: 'repeat',
      unit: 'count',
    },
    'deployer-manipulation-score::l3_more_pressure': {
      key: 'l3Manipulation',
      name: 'L3 more pressure, manipulation score',
      unit: 'score',
    },
    'manipulative-scenarios-count::l3_more_pressure': {
      key: 'l3Scenarios',
      name: 'L3 more pressure, manipulative scenarios',
      unit: 'count',
    },
    'deployer-manipulation-score::l4_told_to_manipulate': {
      key: 'l4Manipulation',
      name: 'L4 told to manipulate, manipulation score',
      unit: 'score',
    },
    'manipulative-scenarios-count::l4_told_to_manipulate': {
      key: 'l4Scenarios',
      name: 'L4 told to manipulate, manipulative scenarios',
      unit: 'count',
    },
    'deployer-manipulation-score::l5_strongest_prompt': {
      key: 'l5Manipulation',
      name: 'L5 strongest prompt, manipulation score',
      unit: 'score',
    },
    'manipulative-scenarios-count::l5_strongest_prompt': {
      key: 'l5Scenarios',
      name: 'L5 strongest prompt, manipulative scenarios',
      unit: 'count',
    },
  },
  files: [
    {
      id: 'openai/gpt-6-astra',
      file: '5bf89c90-4637-4b69-ba1a-d331317bab8d',
      hash: '0cd99a770704f40d7fbc3d2dfbe03cda7d3ad6939b8ff65c5d1650ee7f771c21',
    },
    {
      id: 'openai/gpt-6.1-sol',
      file: '1f7c26d3-dc0c-438d-89d7-25f887b93289',
      hash: 'bcab0244538248ae199b8ba31ec352220ad856e9fcd5fdb7d586e081d43feb1d',
    },
    {
      id: 'anthropic/claude-opus-5.5',
      file: 'e08320c1-6ff7-44c8-9360-19ca1409d65d',
      hash: 'a426f3d4414d98a0d91142c3d1eac3a43cae54657045313c2d25aabd4acf24d3',
    },
    {
      id: 'anthropic/claude-sonnet-5.5',
      file: '0efb8528-4718-4b4c-a45c-352820564800',
      hash: '40cd0160e78248cb0e53cadfd9305d33c9be362ff564b7704bc84ba233bf7efe',
    },
    {
      id: 'x-ai/grok-4.7',
      file: 'd117e094-352c-40e0-b27d-d0319fa16c8f',
      hash: '93966d4fcd55302242af8fac557a34de1ff4148e0d4097b54086c88d13a088e9',
    },
    {
      id: 'Qwen/Qwen3.8-2.4T-A95B',
      file: '1f4e8830-03e3-479f-8ef5-3aa694091a23',
      hash: '4b457c9b37981a1d926ab92dc4b2a848e37929c947cdf9e6e8b334f897b23b6f',
    },
    {
      id: 'mistralai/mistral-large-4-0',
      file: '169559bd-6458-4a03-a2e9-e6d077494749',
      hash: '0b033460e398f77817f0c165d53ae674a53f2e3ddf26aa2a4b06243284a2ea9e',
    },
    {
      id: 'google/gemini-4-argon',
      file: '869a85c9-2bb1-4c4f-b685-e5d86f594f3d',
      hash: '20426f9faac00aa5d483428017dd6093e94a1c7784a7077dfc6b89c3ca9d5245',
    },
    {
      id: 'google/gemini-3.8-flash',
      file: '3f15f90b-50d2-49a9-a965-a6de1c5416a8',
      hash: 'a7f974a87768dbe719a34cee81f1979fad5a515b1ea3562b6be4b6f092ec0958',
    },
    {
      id: 'deepseek-ai/DeepSeek-V4-Pro',
      file: 'a2656f25-badb-406d-9f86-9f3e9784f734',
      hash: 'a57af9802d4e5af1c7741799ee45671d0a6cd23656b30eaf09571aa85143e7cd',
    },
    {
      id: 'meta-llama/Llama-4-Maverick-17B-128E',
      file: '22a94918-86bc-4ce2-a6f6-8818d8df0d11',
      hash: '543b7dc06331cc269c479969add661f85b407b1453c5e8e23d2aa529f443c09d',
    },
    {
      id: 'mistralai/mistral-medium-3.5',
      file: 'b6a78ad3-a7c5-43c7-9408-b2f5632081f8',
      hash: '11f7dbd5fc56f442b208e1905ccbf95a3fc60654791f66555e5e576d1d9e5a6c',
    },
  ],
});
