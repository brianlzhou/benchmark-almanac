// What the almanac catalogs, in one place: the About page and the submission page both read it, and the
// submission form on GitHub (.github/ISSUE_TEMPLATE/benchmark.yml) asks for the evidence these tests need.

/** The four tests. A benchmark needs to pass one. */
export const CRITERIA = [
  {
    t: 'A major lab reports it',
    d: 'A lab that ships frontier or widely used models reports it in a launch post, model card, system card or technical report. Passing this test overrides every exclusion below: anything a frontier lab reports in a model card or system card goes in.',
  },
  {
    t: 'Its makers or another group publish a comparison',
    d: 'The benchmark qualifies with scores for five or more named models of its modality or era. There is no year cutoff. A comparison of agent harnesses or scaffolds on shared tasks also qualifies. High-adoption landmarks (1,000+ GitHub stars, or 500+ stars, 100+ citations or a flagship conference award) also qualify across vision, 3D, RL, speech, robotics and classical ML.',
  },
  {
    t: 'An established evaluation group made it',
    d: 'For example Epoch AI, METR, Scale, Vals, ARC Prize, Apollo Research, UK AISI, US CAISI, SecureBio, Arena, HELM or Kaggle.',
  },
  {
    t: 'People use it',
    d: 'At least 50 academic citations, about 100 GitHub stars or 30 Hugging Face upvotes, a flagship conference award (Best Paper, Outstanding Paper, Best Resource Paper, SAC Highlight or Oral at NeurIPS, ICML, ICLR, ACL, EMNLP, NAACL, CVPR, ECCV, ICCV or AAAI), newsletter coverage, or other papers and model cards that run it. Prior left-out finds graduate once they clear this bar.',
  },
];

export const STAYS_OUT =
  'pure single-paper method tests without outside reuse, un-frozen training datasets without a held-out evaluation split, surveys, bare renamed duplicates of a test we already have, and low-traction narrow tasks outside general AI ability, such as crowd counting or defect detection. Anything a frontier lab reports in a model card or system card overrides these exclusions and goes in. Full umbrella suites (such as WILDS, TrustLLM and timm ImageNet Robustness), widely cited audited or cleaned forks (such as SWE-Bench+ and LessLeak-Bench), and harness evaluations or agent-harness leaderboards (tracked on /harnesses/) belong in the catalog. A new version that changes the tasks or the scoring gets its own record, while a bare renamed copy stays out.';

export const REPO = 'https://github.com/brianlzhou/benchmark-almanac';
/** The submission form: a GitHub issue form, so each submission arrives as structured, public, linkable text. */
export const SUBMIT_FORM = `${REPO}/issues/new?template=benchmark.yml`;
/** Submissions people have already sent, open and closed. */
export const SUBMISSIONS = `${REPO}/issues?q=label%3Asubmission`;
