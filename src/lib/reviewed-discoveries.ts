import { createHash } from 'node:crypto';
import type { Benchmark } from './types.ts';
import type { Find } from './tasks.ts';

// These hashes pin the complete catalog records as reviewed, including versions, successors and measures.
// A changed record needs a new source check. Object key order and whitespace do not affect the hash.
const targets = {
  'air-bench-foundation': '9c959892f585395c58f376247fd2c115d03e5dad643181dbd4174047edad4191',
  'contextasr-bench': '57e92a19bfa97e3e28fde1162b23e1080a14cd5687ff5f3a46b03f97668d7782',
  'coraal': 'bfe83ab9db8d1712292dc8ec4425e289a312099e81e6baa289de8590c31acf21',
  'ifeval': '76bac70390c9acfbbaa63b7343dfb13a8c78a5a16ab10ab5cf252f725efa6617',
  'open-asr-leaderboard': '7f4f8b8e2ab6eefb5703a5a0c1e0d7e40fa52bda63b0c7ec0c2670b1f47ecd55',
  'sd-qa': 'e10e12b8eefc7f1a23a75ae3bc358f7381e556a0692d97133a8fadd29620255f',
  'voicebench': '3f2f16251e3a286538e32db71befedc39f029eefc02d65ec2cf8c2194658d382',
  'voicecodebench': 'f955bae5cc2339a1117240a1f94e02b09a8c328851439decad2e595c12cbe5c1',
  'telemetry-decision-bench-2': '1d88f5186a6b39d3610ea847ffc29a8c78f78ef6c5858dcca14f53d0b6c5bf98',
  'seizure-semiology-bench': '59e9b30928fa4aafe26c0a2226998141f2a7f3d61d16ceccfc7e8568749b933f',
  'cekura-real': '32f459d12b529c2c55ef173f29f1ca3c9d29728c93e26c3f7e0f7bc0f4f94e37',
  'voicearena-stt-medical': 'd0ff5d779579a1914c632e7117bb94b7f78306d6d06406015c5fda38ed1713c4',
  'cekura-turn': 'ec35a2343b56adf90a69be784601df86d434ca4d7077c6bb3cf2fe8d3a36950a',
  'adsbench-v1-3': 'df4fed9c01e4aba46264fab7ee69ab876d2f67985060c0acb234b6410314b364',
  'fertilitybench': '0b8a6f75229e8c9914b423974a8de5f76b855c9f8345b791fea93d85ff64bdc4',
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
  'spring-prompt-writingbench': '2f0ccb20b45efb764cb6dcdeec97289d0aea5b69a79d4327e95b94dd874a92ad',
  'springprompt-overall': '087baef1b04cb668abf9f6fb8e04b7b01463a6a9dae64e1600783e6e24ea1bbd',
  'studyarena-audio': '07b60d261d1624597c8489a65c76585768b6ca857794ad6de95d2e6d34a62de5',
  'studyarena-image': '90f06b40411d22433a4a5f9f6b6911a39cd0ddfa3367b5fb623d50ec90527e56',
  'swe-bench-arena': '2423bbf67ca2f28ea9045e9745027c478884b21774b8c5dafdc42a0fc650e71e',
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
  observed?: string | [first: string, last: string];
  decision?: 'watch';
  related?: string[];
  owners?: string;
} & ({ feeds: string[] } | { curated: string } | { registry: string; from?: string });

const reviews: Review[] = [
  // An old catalog link attributed this article to Queen's University. These two
  // titles describe the same patch comparison. Neither is an alias for the project.
  {
    id: 'swe-bench-arena', key: 'swebencharenamovingbeyondnumbers', name: 'SWE-Bench Arena? Moving Beyond Benchmark Numbers',
    title: 'Why SWE-Bench Arena? Moving Beyond Benchmark Numbers', url: 'https://swebencharena.com/why-arena',
    org: "Queen's University", feeds: ["Queen's University site"], decision: 'watch', observed: '2026-12-24',
  },
  {
    id: 'swe-bench-arena', key: 'weneedswebencharena', name: 'We Need SWE-Bench Arena',
    title: 'Why We Need SWE-Bench Arena', url: 'https://swebencharena.com/why-arena',
    org: "Queen's University", feeds: ["Queen's University site"], decision: 'watch', observed: '2026-12-27',
  },
  // Only these saved observations identify the reviewed listings. Later sightings, even at the
  // same address, need review. Matching a citation does not authorize access to its publisher.
  {
    id: 'telemetry-decision-bench-2', key: 'telemetrydecision', name: 'Telemetry Decision Benchmark',
    title: 'Telemetry Decision Benchmark 2.0: Advancing AI decision-making research for IT and security',
    org: 'Cribl AI Research Lab',
    url: 'https://cribl.io/blog/telemetry-decision-benchmark-2-0-advancing-ai-decision-making-research-for-it-and-security/',
    curated: 'Cribl AI Research Lab site', observed: '2026-12-16',
    related: [
      'https://cribl.io/ai-research-lab/telemetry-decision/',
      'https://huggingface.co/spaces/cribl-ai/TDB-V2',
      'https://huggingface.co/spaces/cribl-ai/TDB-V2/raw/main/data/runs.json',
    ],
    owners: '9c255c1ee58005c84ad7bfd0b35ba71bf2cf8169f8424201b02af3ff49679562',
  },
  {
    id: 'seizure-semiology-bench', key: 'seizuresemiologysuites3', name: 'Seizure-Semiology-Suite($S^3$)',
    title: 'Seizure-Semiology-Suite($S^3$): A Clinically Multimodal Dataset, Benchmark, and Models for Seizure Semiology Understanding',
    url: 'https://icml.cc/virtual/2026/poster/64497',
    curated: 'ICML 2026 Spotlight', observed: '2026-12-05',
    related: [
      'https://proceedings.mlr.press/v306/zhang26el.html',
      'https://github.com/LinaZhangUCLA/SeizureSemiologySuite',
      'https://raw.githubusercontent.com/mlresearch/v306/main/assets/zhang26el/zhang26el.pdf',
    ],
    owners: '21a9ec784fa94574c8dd836977bec83b4ad05c5e9116bcb38f8e727a0794b49e',
  },
  {
    id: 'cekura-real', key: 'speechtospeech', name: 'Speech-to-Speech Benchmark',
    title: 'Speech-to-Speech Benchmark: Real Human Calls 2026',
    org: 'Cekura',
    url: 'https://benchmarks.cekura.ai/speech-to-speech/real-calls',
    curated: 'Cekura site', observed: '2026-12-05',
    related: [
      'https://benchmarks.cekura.ai/speech-to-speech/real-calls/methodology',
      'https://github.com/cekura-ai/cekura-bench/tree/main/s2s-human-bench',
      'https://github.com/cekura-ai/cekura-bench/blob/e03fc42b3cdba6b1ff3cbd4cc03cc9f127004cf3/s2s-human-bench/README.md',
      'https://benchmarks.cekura.ai/about',
    ],
    // Pinned again on 2027-01-02, when Cekura Bench, which also cites the About page, got its arXiv paper (2612.12131).
    owners: '707eae9f7ce511864acdf274b5d63e09f4a291567dacbf2f2b7c0b81ccdc7a29',
  },
  {
    id: 'voicearena-stt-medical', key: 'voicearenatm', name: 'Voice Arena™',
    org: 'Voice Arena',
    url: 'https://voicearena.com/stt-leaderboard/medical',
    curated: 'Voice Arena site', observed: '2026-12-13',
    related: [
      'https://x.com/shobhitbanga/status/2131804153622212749',
      'https://i10x.ai/news/voice-arena-medical-asr-leaderboard-clinical-fact-error-rate-zoom-scribe-50-models',
    ],
    owners: '68ce16000a6a9e482e8c78cfe3f8d23ecad0ea2705bbc66174be40ae4e575482',
  },
  {
    id: 'cekura-turn', key: 'turndetection', name: 'Turn Detection Benchmark',
    title: 'Turn Detection Benchmark: 14 Realtime Voice Models Tested',
    org: 'Cekura',
    url: 'https://benchmarks.cekura.ai/speech-to-speech/turn-bench',
    curated: 'Cekura site', observed: ['2026-12-10', '2026-12-12'],
    related: [
      'https://www.cekura.ai/blogs/benchmarking-language-models-for-real-world-voice-agent-performance-with-cekura#turn-taking-results',
      'https://github.com/cekura-ai/cekura-bench/tree/HEAD/turn-taking-bench',
    ],
    owners: '0cf2589f650ea931b4c8557829fa81f9326027fbde2b9af6a5121f478c47d5d6',
  },
  {
    id: 'adsbench-v1-3', key: 'adsbench', name: 'AdsBench',
    // The discovery feed uses the environment listing itself in both URL fields.
    title: 'AdsBench (v1.3.0) — Blind Held-Out Open Benchmark for Google Ads AI Agents by Parallel AI: 25 unseen test tasks (T01-T25: 20 Core + 5 Recent Change...',
    org: 'parallel-ai',
    url: 'https://app.primeintellect.ai/dashboard/environments/parallel-ai/adsbench',
    repo: 'https://app.primeintellect.ai/dashboard/environments/parallel-ai/adsbench',
    feeds: ['Prime Intellect hub'], observed: ['2026-12-02', '2026-12-04'],
    related: [
      'https://www.withparallel.ai/research/google-ads-ai-agent-benchmark-2027',
      'https://github.com/parallel-ai-inc/google-ads-ai-agent-benchmark',
      'https://raw.githubusercontent.com/parallel-ai-inc/google-ads-ai-agent-benchmark/HEAD/README.md',
      'https://api.github.com/repos/parallel-ai-inc/google-ads-ai-agent-benchmark/commits?path=tasks-v1.3/benchmark-v1.3.json&per_page=20',
    ],
    owners: 'cd5f8a4550ad32b0814ce5b2818287e145540042cd93c96626602cb7a1bf81f2',
  },
  {
    id: 'fertilitybench', key: 'fertilitybenchsamplecases', name: 'FertilityBench sample cases',
    // This sample listing already documents the public examples, not scores on the private cases.
    title: 'HoldsTrue/FertilityBench-samples',
    org: 'HoldsTrue',
    url: 'https://huggingface.co/datasets/HoldsTrue/FertilityBench-samples',
    feeds: ['Hugging Face datasets with results'], observed: '2026-12-04',
    related: [
      'https://holdstrue.in',
    ],
    owners: '728ed87e9a0161925f9ef625329bcf1e89506bb5246acf0ef9c65379fa536f68',
  },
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

// The same model card labels several subtests and metrics. They only identify the saved
// December observations. A new card, condition or listing still goes through discovery.
const transcribeCard = 'https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B';
type Target = keyof typeof targets;
const transcribeTasks: [key: string, name: string, primary: Target, secondary?: Target][] = [
  ['openasrleaderboardlongform', 'Open ASR Leaderboard, long-form', 'open-asr-leaderboard', 'coraal'],
  ['multilingualopenasrleaderboard', 'Multilingual Open ASR Leaderboard', 'open-asr-leaderboard'],
  ['voicecodebenchmeasure', 'VoiceCodeBench measure', 'voicecodebench'],
  ['contextasrbenchcontext', 'ContextASR-Bench context', 'contextasr-bench'],
  ['airbenchspeechtask', 'AIR-Bench speech task', 'air-bench-foundation'],
  ['voicebenchtask', 'VoiceBench task', 'voicebench', 'sd-qa'],
  ['voicebenchopenendedtask', 'VoiceBench open-ended task', 'voicebench'],
  ['alpacaevalfull', 'AlpacaEval — full', 'voicebench'],
  ['alpacaevalspeakervariation', 'AlpacaEval — speaker variation', 'voicebench'],
  ['commoneval', 'CommonEval', 'voicebench'],
  ['voicebenchifevalmeasure', 'VoiceBench IFEval measure', 'voicebench'],
  ['voicebenchsdqaregion', 'VoiceBench SD-QA region', 'sd-qa'],
  ['ifevalmeasure', 'IFEval measure', 'ifeval'],
];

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
  related.set(conflictKey(transcribeCard), new Set());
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

  // A page can change its title. Keep each reviewed discovery key and registry
  // separate so a later observation cannot replace an earlier match.
  const matchKey = (url: string, key?: string, registry?: string) => JSON.stringify([url, key, registry]);
  const matches = new Map<string, { id: string; twin?: string; identity: string; observed?: Review['observed']; decision?: Review['decision'] }>();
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
    matches.set(matchKey(url, key, registries[0]?.url), { id, twin: sameNameAs, observed: r.observed, decision: r.decision, identity: canonical({ key, name, title, url, org, repo, arxiv, feeds, curated, registries }) });
  }
  for (const { key, name, title = name, org, url, alsoFeed, owners } of listings) {
    const claims = [...related.get(conflictKey(url))!];
    const ids = claims.map(r => 'id' in r ? r.id : null).sort();
    if (canonical(ids) !== canonical(owners)) continue;
    const source = org + ' site';
    const identity = canonical({ key, name, title, url, org, feeds: alsoFeed ? [source] : [], curated: [{ source, url }], registries: [] });
    const match = matchKey(url, key);
    if (!matches.has(match)) matches.set(match, { id: 'left-out:' + url, identity });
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
    matches.set(matchKey(url, key), { id: 'left-out:' + url, identity: canonical({ key, name, title: name, url, org: 'Vals AI', curated, feeds: [], registries: [] }) });
  }

  // The card is cited by multiple benchmarks and rejections. Reopen these matches if
  // that set changes. Also check every target, including the second board of a split.
  const cardMatches = new Map<string, string>();
  const citations = [...related.get(conflictKey(transcribeCard))!].map(fingerprint).sort();
  if (fingerprint(citations) === '163ff39745e9f6d96caebb1443ef3a557640d523e833dbbe4173d735bc8d93c1') {
    const matchesTarget = (id: Target) => records.get(id) && fingerprint(records.get(id)) === targets[id];
    for (const [key, name, primary, secondary] of transcribeTasks) {
      if (!matchesTarget(primary) || (secondary && !matchesTarget(secondary))) continue;
      const observation: Incoming = {
        key, name, title: name, url: transcribeCard, first: '2026-12-03', last: '2026-12-04',
        feeds: [], registries: [], curated: [{ source: 'NVIDIA-Nemotron-3.5-Transcribe-30B-A4B model card', url: transcribeCard }],
        stageA: 5, general: true, niche: false, score: 11, decision: 'catalog',
      };
      cardMatches.set(canonical(observation), primary);
    }
  }

  return (c: Incoming, source?: Attribution): string | undefined => {
    if (c.url === transcribeCard && source === undefined) return cardMatches.get(canonical(c));
    const match = c.url && matches.get(matchKey(c.url, c.key, source?.registry?.url ?? c.registries?.[0]?.url));
    if (!match) return;
    if (match.observed) {
      const [first, last] = typeof match.observed === 'string' ? [match.observed, match.observed] : match.observed;
      if (source || c.first !== first || c.last !== last) return;
    }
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
