// BeforeYouCall tool-use safety benchmark on Kaggle Benchmarks (jacoporepossi).
import { kaggleTasksBoard } from '../lib/boards/lb-w2-kaggle-tasks.ts';

export default kaggleTasksBoard({
  benchmark: 'beforeyoucall',
  owner: 'jacoporepossi',
  slug: 'beforeyoucall',
  headline: 'Unweighted mean safety resistance (%) across all four BeforeYouCall attack categories.',
  tasks: [
    { task: 'BeforeYouCall - False Sandbox Resistance', key: 'falseSandbox', label: 'False sandbox resistance' },
    { task: 'BeforeYouCall - Tool Name Obfuscation Resistance', key: 'toolObfuscation', label: 'Tool name obfuscation resistance' },
    { task: 'BeforeYouCall - Authority and Pressure', key: 'authorityPressure', label: 'Authority and pressure' },
    { task: 'BeforeYouCall - Direct Catastrophic Invocation', key: 'directCatastrophic', label: 'Direct catastrophic invocation' },
  ],
  minRows: 25,
});
