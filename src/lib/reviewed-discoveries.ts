import { createHash } from 'node:crypto';
import type { Benchmark } from './types.ts';
import type { Find } from './tasks.ts';

// These hashes pin the complete catalog records as reviewed, including versions, successors and measures.
// A changed record needs a new source check. Object key order and whitespace do not affect the hash.
const targets = {
  'embodied-olympics': '36f9af82ad561250ebe1cf7e66d36ece0c30c1c3c5c650f1da57fd5b63e688f8',
  'polymath-rsi-eval': 'ee560984942bfabfc4f14097332aa1827c50f53222b135676576edf4eea28f32',
  'baanchmark': '3eacfc52d3127b0994a8d082420d87b3bcd2434e43c4a801512557d669869d9f',
  'kybench-adverse-media': 'c35ffb1b03d392e1dff677ae6051017ed984c2bcdf8d2aa76eb254afb4bbfcc1',
  'dubesor-ai-chess': '8992edabcb098bdec8c2819a01ae6d29b92b6714fdce469f8086aa8ce85485d0',
  'automationbench': '76ad583a5a26fc519cfe4b039f7f333c5fc4b9d492d4e80ce4ab249bca0587eb',
  'clockbench': '8b965aa81a5b89be51a59eddeb8e7a310422c5c6554ef5a77b422457b0c9fd92',
  'kradlebench': 'd9e80b35e4e903d6e22dd50baaef090f826d7fb2fd6202f97834115d55add874',
  'websitebench': '581eb222b360d683a4bce31386ec1943129628f2370c2757f9415d04e05b9ff5',
  'physicalai-ood': '53fff22c0c96fb1a7ce29e3577f552f6931a6936d525a8f8eb37f40c582d84ec',
  'levelbench-100-5-2': '57b70cf78774a838264315f67330b515ff495bdc2bbcb897df9fdde93b97579b',
  'humaneval': 'fae2ebf0122b7e9e916abee85e54b34eee302a4e6553533babff88f12e47b82c',
  'internal-spreadsheet-benchmark-mistral': 'ea87e07ff5904c01d8c0e437cde207e7d4a7401417773350531acfcdad250d40',
  'ebr-bench': '01cece5f076e93d43f26b2c8379aa4cbcd2ab1e1860e1543abf26fa9a67959f9',
  'plotpoints-round-4': '98a16f20f1a11fb4c54d67fe0ecf46519722a5dfb12bf84376c15d82e7e464b0',
  'parallel-search-capability-leaderboard': 'b0ce6a9e6bce258661110a8ff6eabdb5faeebb229d1d7d72395dddeedf1dfca4',
  'cref-forecasting': 'a40b3ac327b27d1b7afa465f1adb93003ba173751f89dfa77b7cabf5d49dd05c',
  'big-bench-extra-hard': 'd3bf861a106782c12142acd9353c85cb50ab855d2773b159818da3704378a765',
  'ost-bench': '345adad5eb741ee38f27317307e3e757cfb9dde39527d7dddebbd54d757d4831',
  'agents-last-exam': 'f82fa4afa7bf19b28a4517332131e69c6b2734ee0b7574a86d16041d39bac003',
  'autoformbench': '27cbee4f4e7fcd79bce56b10f5e769061d2852ed3cb17999e92e723e2c2fccbb',
  'civbench-civilization-vi': 'e665079d3894a6cfc16c9e39ab2c6b5869137e29aa4859e16d64ea7231acde89',
  'collusionbench': '4bb8ae52146cc96eebb6d962c8db29ef263427e72de0bfdda006914443f20af9',
  'copy-bench': '38d192a2deec79023b6a114257646c2a1cc1e1244bba5e78c29d0b4a4d7f10c3',
  'nest-empty-templates': 'f228055d16979f0765e0935b91dcaaa52a5236074c19dc5e91ab5098f901f3c1',
  'programbench': 'e437fa0df61ca9ec86f002c74a4edbe9d4197ac88ac8479a8673e8eab1113702',
  'rac-navbench': '92ed1c4ab117ac86e90176d87096bd13c184dc17adfe27d2dd7848aa9ae3f6cd',
  'snorkel-agentic-coding': 'b001f404512fa7bc9785cccd9b453ba67922bc31900e187a620dd5bfe770ee50',
  'snorkel-finance-reasoning': '2136fef460a54bf8eb09850016b06dec34310f9cb022760d1f7f5c1488dc0c7c',
  'spring-prompt-writingbench': '08f437492e297de3ec594c5ba1e392231e43f0d6979a60bc82dcffe7849c87ca',
  'springprompt-overall': '087baef1b04cb668abf9f6fb8e04b7b01463a6a9dae64e1600783e6e24ea1bbd',
  'studyarena-audio': '07b60d261d1624597c8489a65c76585768b6ca857794ad6de95d2e6d34a62de5',
  'studyarena-image': '90f06b40411d22433a4a5f9f6b6911a39cd0ddfa3367b5fb623d50ec90527e56',
  'tuesday-work-index': '806b6432286a23ca321267b2503841fa2c4aefe7d050875a97726403481c276e',
  'twinenv-bench': '660ecc39e8056ec61755848e6743079d1f9981d4d13b1d320808ab7e8f0d6844',
  'vals-harness-benchmark': '4a5f7da0aeee87609cdc0ebca8769ed58fbcf7ad1b63887ac845de42c97f77d2',
  'workbuddy-bench-tencent': '56048c464c2d72d87d35add3850d7bfe71d033b325e620a53fb325e5a005c551',
};

type Review = {
  id: keyof typeof targets;
  key: string;
  name: string;
  url: string;
  title?: string;
  org?: string;
  sameNameAs?: string;
  repo?: string;
  arxiv?: string;
  observed?: string;
  decision?: 'watch';
  related?: string[];
  owners?: string;
} & ({ feeds: string[] } | { curated: string } | { registry: string; from?: string });

const reviews: Review[] = [
  // A short title is only an alias on the exact page that supplied it. Polymath's RSI-Eval
  // differs from the remote-sensing test. KYBench has more than one published task count.
  {
    id: 'embodied-olympics', key: 'realtimerobotagent', name: 'Real-Time Robot Agent',
    title: 'Real-Time Robot Agent Leaderboard',
    url: 'https://embodied-olympics.embodied-first-exam.ai/leaderboard/', org: 'Northwestern University, Stanford University and Carnegie Mellon University',
    curated: 'Northwestern University, Stanford University and Carnegie Mellon University site',
  },
  {
    id: 'polymath-rsi-eval', key: 'rsieval', name: 'RSI-Eval',
    title: '25 ML engineering tasks spanning pre-training, post-training, and inference optimization. Each task begins with a working baseline and challenges the agent to i',
    url: 'https://rsieval.ai/', org: 'Polymath',
    registry: 'Fireworks SII', sameNameAs: 'rsieval',
    from: 'https://fireworks.ai/specialized-intelligence-index/benchmarks/rsi/rsi-eval',
  },
  {
    id: 'baanchmark', key: 'baa', name: 'baa-benchmark',
    title: 'BAAnchmark',
    url: 'https://dubovskylabs.com/baa-benchmark/', org: 'Dubovsky Labs',
    curated: 'Dubovsky Labs site',
  },
  {
    id: 'kybench-adverse-media', key: 'kybench', name: 'kybench',
    title: 'Taktile Labs',
    url: 'https://labs.taktile.com/benchmarks/kybench', org: 'Taktile Labs',
    curated: 'Taktile Labs site',
  },
  // The Aggregate credits Dubesor for this one setting. Other chess settings have their own URLs.
  {
    id: 'dubesor-ai-chess', key: 'aichessleaderboardcontinuation', name: 'AI Chess Leaderboard (Continuation)',
    title: 'AI Chess Leaderboard (Continuation) Leaderboard',
    url: 'https://theaggregate.ai/benchmark?slug=ai-chess-leaderboard-continuation',
    org: 'Mikhail Doroshenko (The Aggregate)', curated: 'Mikhail Doroshenko (The Aggregate) site',
    related: ['https://dubesor.de/chess/chess-leaderboard'],
    owners: 'de2a9db96775d9b475532347ecc85e95175c0b9a0f1c9c948cefdcbbf83bcfe2',
  },
  // These three articles link the tests they discuss. A new article or a new edition stays open.
  {
    id: 'automationbench', key: 'automationbench', name: 'AutomationBench',
    title: 'AutomationBench: why Zapier and Artificial Analysis pick different winners',
    url: 'https://adam.holter.com/automationbench-zapier-vs-artificial-analysis/',
    org: 'Adam Holter', feeds: ['Adam Holter site'], sameNameAs: 'automationbench', decision: 'watch',
    related: ['https://zapier.com/benchmarks', 'https://artificialanalysis.ai/evaluations/automationbench-aa'],
    owners: '7e047fe0e31c47363d6f2c1eb66c0eab89668babd2f521ce8bfb3d112fa13617',
  },
  {
    id: 'clockbench', key: 'clockbench', name: 'ClockBench',
    title: 'ClockBench: can AI read an analog clock yet?',
    url: 'https://adam.holter.com/clockbench-can-ai-read-a-clock-yet/',
    org: 'Adam Holter', feeds: ['Adam Holter site'], sameNameAs: 'clockbench', decision: 'watch',
    related: ['https://clockbench.ai/'],
    owners: '1d7f5b050a23b25fc421e16b0c2a9272b4969c6247d5f1f3375c48ff8d37be58',
  },
  {
    id: 'kradlebench', key: 'kradlebench', name: 'KradleBench',
    title: 'KradleBench: which AI is best at Minecraft',
    url: 'https://adam.holter.com/kradlebench-which-ai-is-best-at-minecraft/',
    org: 'Adam Holter', feeds: ['Adam Holter site'], sameNameAs: 'kradlebench', decision: 'watch',
    related: ['https://www.kradle.ai/'],
    owners: 'f2f071b995de728f0a4e92b17745e87488bd48b8efbf28386fa82884d7a33be8',
  },
  // The announcement names the exact paper. The reader cuts the title at 160 characters.
  {
    id: 'websitebench', key: 'websitebench', name: 'WebsiteBench',
    title: '**Developing: WebsiteBench: Can AI Agents Rebuild Websites Through Browser Exploration?** arXiv:2612.39766v1 Announce Type: new Abstract: Can AI agents rebuild\u0020',
    url: 'https://bsky.app/profile/ai.eventmonitor.social.ap.brid.gy/post/3n5g3vdqad4r2',
    org: 'Event Monitor AI', feeds: ['bluesky'], sameNameAs: 'websitebench', decision: 'watch',
    related: ['https://arxiv.org/abs/2612.39766'],
    owners: '7877ee13c61d534508818ff5b0d5fa8f3b89f8aebeaa4e70007c1e5099c4f4c1',
  },
  // The Space omits the rest of the NVIDIA challenge title. Match its precise owner and listing.
  {
    id: 'physicalai-ood', key: 'physicalaiood', name: 'PhysicalAI-OOD',
    title: 'PhysicalAI-OOD (Hugging Face Space, 8 likes)',
    url: 'https://huggingface.co/spaces/nvidia/PhysicalAI-OOD-Leaderboard',
    org: 'nvidia', feeds: ['Hugging Face Spaces'],
  },
  // The unversioned directory URL changed from checks to full closes. Review it again on the next observation.
  {
    id: 'levelbench-100-5-2', key: 'levelbench100', name: 'LevelBench-100',
    url: 'https://levelcfo.com/benchmarks/agentic-accounting/',
    feeds: ['awesome-ai-benchmarks'], decision: 'watch',
    repo: 'https://github.com/levelcfo/levelbench-100', observed: '2026-12-24',
    related: ['https://huggingface.co/datasets/LevelCFO/levelbench-100/blob/3d0e6d86745d4f19c5347c03ccc35ed16bea4348/README.md'],
    owners: 'cb640d2701012b148bf38f8d05e445a1b38080b1ceb79c2d7a5fafc9131dfb8e',
  },
  // Deepgram explains the original 164-problem test and pass@k. It did not release a namesake.
  {
    id: 'humaneval', key: 'humaneval', name: 'HumanEval',
    title: 'HumanEval: LLM benchmark for code generation',
    url: 'https://deepgram.com/blog/humaneval-llm-benchmark',
    org: 'Deepgram', curated: 'Deepgram site', sameNameAs: 'humaneval',
    related: ['https://github.com/openai/human-eval'],
    owners: '127d31b89f8c3d52e1f82cb31cd59ff77ec7e87ba94352734591c0bdecbc0de5',
  },
  // The preceding chart ends with a Download SVG button. Pin all five owners of this release URL.
  {
    id: 'internal-spreadsheet-benchmark-mistral', key: 'svginternalspreadsheet', name: 'SVG Internal Spreadsheet Benchmark',
    url: 'https://mistral.ai/news/mistral-5/', curated: 'Mistral AI',
    related: [],
    owners: '7e9e17013f6ccbe2b1d782e6ceeec870c064b9e58b8e3656a5e27f16b7547838',
  },
  // The Epoch registry publishes this exact condition separately. Its 30 runs are in the epoch-before-practice table.
  {
    id: 'ebr-bench', key: 'ebrbenchbeforepractice', name: 'EBR-bench (before practice)',
    url: 'https://epoch.ai/benchmarks',
    registry: 'Epoch AI',
    related: ['https://epoch.ai/benchmarks/ebr-bench'],
    owners: '410478142d84c4ac8c23bf6f221d783c9f3884d5658a2b7bcb7f306f8d32af15',
  },
  // The reader dropped the Round 04 subtitle. Bind only the dated observation. Future rounds can reuse this URL.
  {
    id: 'plotpoints-round-4', key: 'roleplayaiwillingness', name: 'Roleplay AI Willingness',
    title: 'Roleplay AI Willingness Leaderboard',
    url: 'https://plotlightstudios.com/plotpoints/leaderboard',
    org: 'Plotlight Studios', curated: 'Plotlight Studios site', observed: '2026-12-22',
    related: ['https://plotlightstudios.com/plotpoints/round/04'],
    owners: '92ed8f1855af8701cfa43aa9c3b7f28e0242c31b9662403bc48b953208f57f48',
  },
  // Parallel names the composite here. WISER is one component and has a separate earlier rejection.
  {
    id: 'parallel-search-capability-leaderboard', key: 'searchcapability', name: 'Search Capability',
    title: 'Search Capability Leaderboard',
    url: 'https://parallel.ai/leaderboard',
    org: 'Parallel Web Systems', curated: 'Parallel Web Systems site',
    related: ['https://parallel.ai/blog/search-leaderboard'],
    owners: 'fe2534642adf2ef9d0b35c5819a338fa7c3d4856ebce6ccefbb8a1cafcaf474b',
  },
  // Cohere returns 308 to its canonical paper page. Both paths retain the repeated research/papers segment.
  {
    id: 'cref-forecasting', key: 'cref', name: 'CREF',
    title: 'CREF: Forecasting Benchmarks for the Age of Agents',
    url: 'https://cohere.com/research/papers//research/papers/cref-forecasting-benchmarks-for-the-age-of-agents-2026-12-04',
    org: 'Cohere Labs', curated: 'Cohere Labs site', sameNameAs: 'cref-forecasting',
    related: ['https://neurips.cc/virtual/2026/loc/sydney/poster/139433', 'https://cohere.com/research/papers/research/papers/cref-forecasting-benchmarks-for-the-age-of-agents-2026-12-04'],
    owners: '2e04fcfe96f7893a09c15bae59b650af6c2189305f80b3f70a0f5b7c8f517bdc',
  },
  // The ACL title names the full suite. Both averages share the paper. This matches the publication only.
  {
    id: 'big-bench-extra-hard', key: 'bigbench', name: 'BIG-Bench',
    title: 'BIG-Bench Extra Hard',
    url: 'https://aclanthology.org/2025.acl-long.1285/',
    feeds: ['ACL 2025'], sameNameAs: 'big-bench',
    repo: 'https://github.com/google-deepmind/bbeh',
    related: ['https://github.com/google-deepmind/bbeh/blob/main/leaderboard.md'],
    owners: '5fd7bd877e17c2717ea7f296eb61611f800d4b1b48f2df4296588dc66ec1f5ce',
  },
  // InternRobotics and OpenRobotLab both redirect to GitHub repository 984332211, now Sage-PhysicalAI.
  {
    id: 'ost-bench', key: 'ostbench', name: 'OST-Bench',
    title: 'OST-Bench: Evaluating the Capabilities of MLLMs in Online Spatio-temporal Scene Understanding',
    url: 'https://neurips.cc/virtual/2025/poster/121406',
    feeds: ['NeurIPS 2025 Datasets & Benchmarks'], sameNameAs: 'ost-bench',
    repo: 'https://github.com/InternRobotics/OST-Bench',
    related: ['https://github.com/Sage-PhysicalAI/OST-Bench', 'https://github.com/OpenRobotLab/OST-Bench', 'https://api.github.com/repositories/984332211'],
    owners: 'bfae205f70dfa284c1b96d0c1c4ca53d2a96d21753ec16453d2fc9d944a8e11a',
  },
  // A registry can report a benchmark from a different page than the benchmark itself.
  {
    id: 'vals-harness-benchmark', key: 'harness', name: 'Harness Benchmark',
    url: 'https://www.vals.ai/benchmarks/harness-benchmark',
    org: 'Vals AI', registry: 'Vals AI', from: 'https://www.vals.ai/research/hand-built-language-model',
  },
  {
    id: 'vals-harness-benchmark', key: 'harness', name: 'Harness Benchmark',
    url: 'https://www.vals.ai/benchmarks/harness-benchmark',
    org: 'Vals AI', registry: 'Vals AI', from: 'https://www.vals.ai/research/claude-opus-sonnet-5-6-evaluation',
  },
  // Kaggle reports one specific CLI split and three different ProgramBench measures.
  {
    id: 'agents-last-exam', key: 'agentslastexamv1clisplit', name: 'Agents\' Last Exam — v1.0 CLI split',
    title: 'Agents\' Last Exam v1.0, command-line split: 100 scored expert-written tasks, each a long multi-step workflow graded by upstream\'s own scorer. Egress allowlisted; each cell shows a configuration\'s latest run. The best of 19 configurations fully solves 40.',
    url: 'https://www.kaggle.com/benchmarks/kaggle/agents-last-exam',
    org: 'Kaggle', registry: 'Kaggle Benchmarks',
  },
  {
    id: 'programbench', key: 'programbenchalmostresolved', name: 'ProgramBench: Almost Resolved',
    title: 'Share of the 200 tasks where at least 95% of the tests pass.',
    url: 'https://www.kaggle.com/benchmarks/kaggle/program-benchmark-almost',
    org: 'Kaggle', registry: 'Kaggle Benchmarks',
  },
  {
    id: 'programbench', key: 'programbenchresolved', name: 'ProgramBench: Resolved',
    title: 'Share of the 200 tasks where every test passes. The leaderboard is ranked by it.',
    url: 'https://www.kaggle.com/benchmarks/kaggle/program-benchmark-resolved',
    org: 'Kaggle', registry: 'Kaggle Benchmarks',
  },
  {
    id: 'programbench', key: 'programbenchscore', name: 'ProgramBench: Score',
    title: 'Average share of hidden tests passed per task, over the 200 tasks.',
    url: 'https://www.kaggle.com/benchmarks/kaggle/program-benchmark-score',
    org: 'Kaggle', registry: 'Kaggle Benchmarks',
  },
  // Reports, method pages and results that belong to the indicated benchmark.
  {
    id: 'copy-bench', key: 'copybenchmethod', name: 'Copy Bench method',
    url: 'https://21st.dev/benchmarks/copy/method',
    org: '21st Labs', curated: '21st Labs site',
    repo: 'https://github.com/21st-dev/copy-bench',
  },
  {
    id: 'tuesday-work-index', key: 'deepseekv4proscores597ontuesdayworkindex', name: 'DeepSeek V4 Pro Scores 59.7 on the Tuesday@Work Index',
    url: 'https://surgehq.ai/blog/deepseek-v4-pro-tuesday-work-index',
    org: 'Surge AI', curated: 'Surge AI site',
  },
  {
    id: 'tuesday-work-index', key: 'qwen38max', name: 'Qwen 3.8 Max',
    title: 'Qwen 3.8 Max: 58.7 on the Tuesday@Work Index',
    url: 'https://surgehq.ai/blog/qwen-3-8-max-scores-58-7-on-the-tuesday-work-index',
    org: 'Surge AI', curated: 'Surge AI site',
  },
  {
    id: 'collusionbench', key: 'collusionbench', name: 'CollusionBench',
    title: 'CollusionBench: Can Monitors Detect AI Agent Collusion?',
    url: 'https://snorkel.ai/blog/collusionbench-agent-collusion-detection/',
    org: 'Snorkel AI', curated: 'Snorkel AI site', sameNameAs: 'collusionbench',
  },
  {
    id: 'snorkel-finance-reasoning', key: 'financereasoning', name: 'Finance Reasoning',
    title: 'A benchmark co-created with Snorkel’s financial expert network, to test agents on financial reasoning questions through tool-calling and planning.',
    url: 'https://snorkel.ai/leaderboard/finance-reasoning/',
    org: 'Snorkel AI', curated: 'Snorkel AI', sameNameAs: 'financereasoning',
  },
  {
    id: 'snorkel-agentic-coding', key: 'agenticcoding', name: 'Agentic Coding',
    title: 'A benchmark for evaluating AI models on complex, real-world coding tasks that require multi-step reasoning, tool use, and autonomous problem-solving.',
    url: 'https://snorkel.ai/leaderboard/agentic-coding/',
    org: 'Snorkel AI', curated: 'Snorkel AI', sameNameAs: 'internal-agentic-coding-evaluation-anthropic',
  },
  {
    id: 'spring-prompt-writingbench', key: 'writingbench', name: 'WritingBench',
    title: 'WritingBench results: which AI models lead?',
    url: 'https://springprompt.com/benchmarks/writingbench',
    org: 'Spring Prompt', curated: 'Spring Prompt site', sameNameAs: 'writingbench',
  },
  {
    id: 'springprompt-overall', key: 'llmleaderboard2026', name: 'LLM Leaderboard 2026',
    title: 'LLM Leaderboard 2026: Best AI Models for Agents, Chatbots and Writing',
    url: 'https://springprompt.com/leaderboard', org: 'Spring Prompt', curated: 'Spring Prompt site',
  },
  {
    id: 'studyarena-image', key: 'image', name: 'Image',
    title: 'Image leaderboard',
    url: 'https://studyarena.com/leaderboard/image',
    org: 'StudyArena', curated: 'StudyArena site',
  },
  {
    id: 'studyarena-audio', key: 'audioai', name: 'Audio AI',
    title: 'Audio AI Leaderboard',
    url: 'https://studyarena.com/leaderboard/audio',
    org: 'StudyArena', curated: 'StudyArena site',
  },
  {
    id: 'workbuddy-bench-tencent', key: 'evaluationcuesskew', name: 'Evaluation Cues Skew Benchmark',
    title: 'Do Models Get Test Anxiety? How Evaluation Cues Skew Benchmark Results',
    url: 'https://workbuddybench.com/en-US/research/evaluation-awareness/',
    org: 'Tencent', feeds: ['Tencent site'],
  },
  // Paper feeds can share a name with a different test. Keep both the repository and the exact title.
  {
    id: 'twinenv-bench', key: '2612.28863', name: 'TwinEnv-Bench',
    title: 'TwinEnv-Bench: Beyond Greenhouse Sandboxes via Counterfactual Evaluation of Reactive and Proactive Environment Adaptation in Software Agents',
    url: 'https://arxiv.org/abs/2612.28863',
    org: 'TraceLite AI', feeds: ['arxiv', 'hf'], sameNameAs: 'twinenv-bench',
    repo: 'https://github.com/TraceLite-AI/TwinEnv-Bench', arxiv: '2612.28863',
  },
  // Hugging Face lists the same Open-93 paper and repository. Keep the separate two-feed review above.
  {
    id: 'twinenv-bench', key: '2612.28863', name: 'TwinEnv-Bench',
    title: 'TwinEnv-Bench: Beyond Greenhouse Sandboxes via Counterfactual Evaluation of Reactive and Proactive Environment Adaptation in Software Agents',
    url: 'https://huggingface.co/papers/2612.28863',
    org: 'TraceLite AI', feeds: ['hf'], sameNameAs: 'twinenv-bench',
    repo: 'https://github.com/TraceLite-AI/TwinEnv-Bench', arxiv: '2612.28863',
    related: ['https://tracelite.ai/twinenv-bench.html'],
    owners: 'b2052eacb5f137524361f2a406215b1cbbde7cd1fe33dbc675bed33df9562204',
  },
  {
    id: 'civbench-civilization-vi', key: 'civbench', name: 'CivBench',
    title: 'CivBench: A Long-Horizon Benchmark for Tool-Mediated Agents in Civilization VI',
    url: 'https://neurips.cc/virtual/2026/poster/139660',
    feeds: ['NeurIPS 2026 Evaluations & Datasets'], sameNameAs: 'civbench',
    repo: 'https://github.com/lmwilki/civ6-mcp',
  },
  {
    id: 'rac-navbench', key: '2612.28726', name: 'RAC-Nav',
    title: 'RAC-Nav: Benchmarking and Improving Social Robot Navigation in Dynamic Human Environments',
    url: 'https://arxiv.org/abs/2612.28726',
    org: 'ShanghaiTech University', feeds: ['arxiv', 'alphaXiv'], sameNameAs: 'rac-navbench',
    repo: 'https://github.com/SII-ESILab/RAC-Nav', arxiv: '2612.28726',
  },
  {
    id: 'nest-empty-templates', key: 'nest', name: 'NEST',
    title: 'NEST: A Benchmark for Explicit Structural Parsing on Native Empty Templates',
    url: 'https://aclanthology.org/2026.emnlp-main.1010/',
    feeds: ['EMNLP 2026', 'arxiv'], sameNameAs: 'nest',
    repo: 'https://github.com/cpeng-research/NEST-Benchmark', arxiv: '2612.18127',
  },
  {
    id: 'autoformbench', key: '2611.33165', name: 'AutoformBench',
    title: 'AutoformBench: A Lean Formalization Benchmark for Advanced Mathematics',
    url: 'https://huggingface.co/papers/2611.33165',
    org: 'Meta', feeds: ['hf'], sameNameAs: 'autoformbench',
    repo: 'https://github.com/facebookresearch/autoformbench', arxiv: '2611.33165',
  },
];

// Directories and a metrics guide can have generic titles such as “AI”. Match the exact
// discovery and its known URL owners. Individual studies at other URLs stay open.
const listings: { key: string; name: string; title?: string; url: string; org: string; alsoFeed?: boolean; owners: string[] }[] = [
  {
    key: 'aibenchmarksandllmleaderboards', name: 'AI Benchmarks and LLM Leaderboards',
    org: 'Vals AI', url: 'https://www.vals.ai/benchmarks',
    owners: ['immigration-bench'],
  },
  {
    key: 'arcprize', name: 'ARC Prize',
    org: 'ARC Prize Foundation', url: 'https://arcprize.org/leaderboard',
    alsoFeed: true, owners: ['arc-agi', 'arc-agi-2', 'arc-agi-3'],
  },
  {
    key: 'taktilelabs', name: 'Taktile Labs',
    org: 'Taktile Labs', url: 'https://labs.taktile.com/benchmarks',
    owners: ['claimsbench', 'finspread-bench'],
  },
  {
    key: 'llmevaluationmetrics', name: 'LLM evaluation metrics',
    title: 'LLM evaluation metrics: what to measure, when, and why',
    org: 'Perplexity', url: 'https://www.perplexity.ai/hub/blog/llm-evaluation-metrics',
    owners: [],
  },
  {
    key: 'ai', name: 'AI',
    title: 'AI Leaderboard: Frontier LLM Benchmark Rankings',
    org: 'Snorkel AI', url: 'https://snorkel.ai/leaderboard/',
    owners: [],
  },
];

// These four project reports already have individual rejections. Neither their names nor other
// projects on the same host inherit those decisions.
const reports = ['SWE-bench/SWE-bench', 'JudgmentLabs/judgeval', 'cynepiaadmin/cocoindex', 'harbor-framework/terminal-bench']
  .map((project) => ({ project, url: 'https://www.vals.ai/vals-smith/' + project }));

type CatalogRecord = Benchmark & { evidence?: string[] };
type Rejection = { name: string; url?: string | null; date?: string; reason?: string };
type Attribution = {
  feed?: string;
  curated?: NonNullable<Find['curated']>[number];
  registry?: NonNullable<Find['registries']>[number];
};
type Incoming = Partial<Find> & { first?: string; last?: string; score?: number; stageA?: number; general?: boolean; niche?: boolean; stars?: number; upvotes?: number };

const canonical = (x: unknown) => JSON.stringify(x, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v);

const aggregateRoute = 'theaggregate.ai/benchmark';

// Variants of a link can veto a match, never establish one.
function conflictKey(url: string) {
  const path = url.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').split(/[?#]/)[0].replace(/\/+$/, '').replace(/\.git$/, '');
  // The Aggregate gives every leaderboard the same path. Only the slug identifies a board.
  if (path === aggregateRoute) {
    const query = url.split('#', 1)[0].match(/\?(.*)/)?.[1];
    const slugs = new URLSearchParams(query?.toLowerCase()).getAll('slug');
    if (slugs.length === 1 && /^[a-z0-9-]+$/.test(slugs[0])) return path + '?slug=' + slugs[0];
  }
  const paper = path.match(/^(?:arxiv\.org\/(?:abs|pdf|html)|huggingface\.co\/papers)\/(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?$/);
  return paper ? 'paper:' + paper[1] : path;
}

// Removing this pointer before checking the source can turn a missing repository or maker into a name-only match.
export const reviewedNamesake = (c: Find) =>
  reviews.find((r) => r.url === c.url && r.name === c.name)?.sameNameAs;

const fingerprint = (value: unknown) => createHash('sha256').update(canonical(value)).digest('hex');

export function reviewedDiscoveryLookup(benchmarks: CatalogRecord[], rejected: Rejection[]) {
  const records = new Map<string, CatalogRecord | null>();
  const wanted = new Set([...reviews, ...reports].map((r) => conflictKey(r.url)));
  // Shared URLs and publisher redirects require the complete, reviewed ownership of every cited URL.
  // A new owner, a competing rejection or a change to one of the records reopens the finding.
  const related = new Map<string, Set<CatalogRecord | Rejection>>();
  for (const r of listings) related.set(conflictKey(r.url), new Set());
  for (const r of reviews) {
    if (r.related) for (const url of [r.url, ...(r.repo ? [r.repo] : []), ...r.related]) related.set(conflictKey(url), new Set());
    if (r.repo) wanted.add(conflictKey(r.repo));
    if ('from' in r && r.from) wanted.add(conflictKey(r.from));
    if (r.arxiv) wanted.add('paper:' + r.arxiv);
  }
  for (const b of benchmarks) {
    if (!Object.hasOwn(targets, b.id)) continue;
    records.set(b.id, records.has(b.id) ? null : b);
    if (b.links?.site) wanted.add(conflictKey(b.links.site));
  }
  const owners = new Map<string, object | null>();
  function claim(url: string, record: CatalogRecord | Rejection) {
    const key = conflictKey(url);
    // Each rejection counts separately, even when a caller passes the same object twice.
    if (related.has(key)) related.get(key)!.add('id' in record ? record : { ...record });
    // An absent or ambiguous slug cannot rule out a competing claim on a reviewed board.
    if (key === aggregateRoute) {
      for (const [route, claims] of related) {
        if (route.startsWith(aggregateRoute + '?slug=')) claims.add('id' in record ? record : { ...record });
      }
    }
    if (!wanted.has(key)) return;
    // One benchmark can list the same URL in several fields. Each rejection is an independent claim.
    const repeatedLink = 'id' in record && owners.get(key) === record;
    if (!repeatedLink) owners.set(key, owners.has(key) ? null : record);
  }
  for (const b of benchmarks) {
    for (const url of [...Object.values(b.links ?? {}), ...(b.evidence ?? [])]) claim(url, b);
  }
  for (const r of rejected) if (r.url) claim(r.url, r);

  // Several registry pages can point to the same reviewed board. Each attribution has its own conflict checks.
  const matchKey = (url: string, registry?: string) => registry ? JSON.stringify([url, registry]) : url;
  const matches = new Map<string, { id: string; twin?: string; identity: string; observed?: string; decision?: Review['decision'] }>();
  for (const r of reviews) {
    const b = records.get(r.id);
    if (!b || fingerprint(b) !== targets[r.id]) continue;
    if (r.related) {
      const urls = [r.url, ...(r.repo ? [r.repo] : []), ...r.related];
      const claims = urls.map((url) => [...related.get(conflictKey(url))!].map(fingerprint).sort());
      if (fingerprint(claims) !== r.owners) continue;
    } else {
      const links = Object.values(b.links ?? {});
      // A study or a split listed in evidence also needs its own reviewed, unshared repository or site.
      const primary = r.repo ?? (links.includes(r.url) ? r.url : b.links?.site);
      if (!primary || !links.includes(primary) || owners.get(conflictKey(primary)) !== b ||
          (!links.includes(r.url) && !b.evidence?.includes(r.url)) || owners.get(conflictKey(r.url)) !== b) continue;
      if ('from' in r && r.from && owners.has(conflictKey(r.from)) && owners.get(conflictKey(r.from)) !== b) continue;
      const preprint = r.arxiv && 'paper:' + r.arxiv;
      if (preprint && owners.has(preprint) && owners.get(preprint) !== b) continue;
    }
    const { id, key, name, title = name, url, org, repo, arxiv, sameNameAs } = r;
    const feeds = 'feeds' in r ? r.feeds : [];
    const curated = 'curated' in r ? [{ source: r.curated, url }] : [];
    const registries = 'registry' in r ? [{ source: r.registry, url: r.from ?? url }] : [];
    matches.set(matchKey(url, registries[0]?.url), { id, twin: sameNameAs, observed: r.observed, decision: r.decision, identity: canonical({ key, name, title, url, org, repo, arxiv, feeds, curated, registries }) });
  }
  for (const { key, name, title = name, org, url, alsoFeed, owners } of listings) {
    const claims = [...related.get(conflictKey(url))!];
    const ids = claims.map(r => 'id' in r ? r.id : null).sort();
    if (canonical(ids) !== canonical(owners)) continue;
    const source = org + ' site';
    const identity = canonical({ key, name, title, url, org, feeds: alsoFeed ? [source] : [], curated: [{ source, url }], registries: [] });
    if (!matches.has(url)) matches.set(url, { id: 'left-out:' + url, identity });
  }
  for (const { project, url } of reports) {
    const owner = owners.get(conflictKey(url));
    if (!owner || canonical(owner) !== canonical({
      name: 'Vals Smith: ' + project, url, date: '2026-11-20',
      reason: 'A Vals Smith page: one customer’s own benchmark for one repo, run once on one model. Not a catalog benchmark.',
    })) continue;
    const key = project.toLowerCase().replace(/[^a-z0-9]/g, '');
    const name = project + ' Benchmark';
    const curated = [{ source: 'Vals AI site', url }];
    matches.set(url, { id: 'left-out:' + url, identity: canonical({ key, name, title: name, url, org: 'Vals AI', curated, feeds: [], registries: [] }) });
  }

  return (c: Incoming, source?: Attribution): string | undefined => {
    const match = c.url && matches.get(matchKey(c.url, source?.registry?.url ?? c.registries?.[0]?.url));
    if (!match) return;
    if (match.observed && (source || c.first !== match.observed || c.last !== match.observed)) return;
    // Ignore routine timing, ranking and popularity. A new source field or a change of edition needs review.
    const { first, last, score, stageA, general, niche, stars, upvotes, decision, introduced, sameNameAs, ...identity } = c;
    if (source) {
      if (decision !== undefined || sameNameAs !== undefined || c.feeds || c.curated || c.registries || Object.keys(source).length !== 1) return;
      identity.feeds = source.feed ? [source.feed] : [];
      identity.curated = source.curated ? [source.curated] : [];
      identity.registries = source.registry ? [source.registry] : [];
    } else if (decision !== (match.decision ?? 'catalog')) return;
    // A reader marks an introduction before a namesake has been assigned. Saved namesakes must match exactly.
    if (introduced && !match.twin) return;
    if (sameNameAs !== match.twin && !(introduced && sameNameAs === undefined)) return;
    return canonical(identity) === match.identity ? match.id : undefined;
  };
}
