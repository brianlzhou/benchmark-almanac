import type { Benchmark } from './types.ts';

// Bind a reviewed finding to its primary link. Neither the label nor a shared paper is an alias.
interface Review {
  id: string;
  name: string;
  title?: string;
  feed: string;
  org?: string;
}
const reviewed = new Map<string, Review>();
function acl(paper: string, id: string, title: string, name = title) {
  const [year, venue] = paper.split(/[.-]/);
  reviewed.set('https://aclanthology.org/' + paper + '/', { id, name, title, feed: venue.toUpperCase() + ' ' + year });
}
acl('2026.acl-long.1477', 'reviewbench-peer-review', 'ReviewGrounder: Improving Review Substantiveness with Rubric-Guided, Tool-Integrated Agents', 'ReviewBench');
acl('2026.emnlp-main.488', 'interactive-visual-grounding', 'When Seeing Is Not Enough: Benchmarking Interactive Visual Grounding in LVLMs');
acl('2026.emnlp-main.1844', 'statformbench', 'Benchmarking Language Models for Statistical Problem Formulation');
acl('2026.emnlp-main.2329', 'deam-arabic-retrieval', 'DEAM: Diverse Embeddings for Arabic Multimodal Retrieval', 'DEAM');
acl('2026.emnlp-industry.237', 'kopa-bench', 'Multi-Step Tool-Calling over Korean Open Public APIs: A Benchmark and a Data-Synthesis Recipe');
acl('2025.emnlp-main.575', 'fin-force', 'Deriving Strategic Market Insights with Large Language Models: A Benchmark for Forward Counterfactual Generation');
acl('2025.emnlp-main.1012', 'vimul-bench', 'A Culturally-diverse Multilingual Multimodal Video Benchmark & Model');
acl('2025.emnlp-main.1051', 'mcbench-metric-calculation', 'Metric Calculating Benchmark: Code-Verifiable Complicate Instruction Following Benchmark for Large Language Models', 'Metric Calculating Benchmark');
acl('2025.emnlp-main.1678', 'poetmt', 'Benchmarking LLMs for Translating Classical Chinese Poetry: Evaluating Adequacy, Fluency, and Elegance');
acl('2025.naacl-long.161', 'matt-math-topics', 'LLMs Are Not Intelligent Thinkers: Introducing Mathematical Topic Tree Benchmark for Comprehensive Evaluation of LLMs', 'Mathematical Topics Tree');
acl('2026.acl-industry.60', 'induocrbench', 'When Good OCR Is Not Enough: Benchmarking OCR Robustness for Retrieval-Augmented Generation');
reviewed.set('https://labs.scale.com/leaderboard/psi-bench', {
  id: 'psi-bench-scale', name: 'PSI Bench', org: 'Scale Labs', feed: 'X (via Grok)',
});

const slides = 'https://workbuddybench.com/en-US/deskeval-slides.html';
reviewed.set(slides, { id: 'deskeval-slides', name: 'Slides', org: 'Tencent', feed: 'Tencent site' });
const rapidbench = 'https://hub.harborframework.com/datasets/rapidflare/rapidbench';
reviewed.set(rapidbench, { id: 'rapidbench', name: 'Rapidbench v0.0.5', org: 'rapidflare', feed: 'Harbor Hub' });

interface Find {
  name: string;
  title?: string;
  url?: string;
  org?: string;
  arxiv?: string;
  repo?: string;
  site?: string;
  dataset?: string;
  sameNameAs?: string;
  feeds?: string[];
  curated?: unknown[];
  registries?: unknown[];
}

export function reviewedLinkLookup(benchmarks: (Benchmark & { evidence?: string[] })[], rejected: { url?: string | null }[]) {
  const records = new Map<string, Benchmark | null>();
  for (const b of benchmarks) {
    for (const url of [...Object.values(b.links ?? {}), ...(b.evidence ?? [])]) {
      if (!reviewed.has(url)) continue;
      // Evidence can disqualify a shared link, but never establishes a match.
      records.set(url, records.has(url) && records.get(url) !== b ? null : b);
    }
  }
  for (const { url } of rejected) if (url && reviewed.has(url)) records.set(url, null);

  return (c: Find, source?: { feed?: string; curated?: unknown; registry?: unknown }): string | undefined => {
    if (!c.url || c.arxiv || c.site || c.curated?.length) return;
    const r = reviewed.get(c.url);
    const b = records.get(c.url);
    if (!r || !b || b.id !== r.id || b.version || b.successor || c.sameNameAs === b.id) return;
    // Before the reader kept dotted versions, this exact Harbor listing was saved as v0.
    // Scope the correction to the 116-query edition. The package URL can outlive the test.
    if (c.url === rapidbench) {
      if (c.org !== r.org || c.repo !== c.url || c.dataset || c.feeds?.length ||
          b.links?.dataset !== c.url || b.org !== 'Rapidflare' || b.name !== 'Rapidbench') return;
      const match = (v: unknown) => !!v && typeof v === 'object' &&
        'source' in v && v.source === r.feed && 'url' in v && v.url === c.url;
      if (source && (source.feed || source.curated || !match(source.registry))) return;
      if (c.registries && (c.registries.length !== 1 || !match(c.registries[0]))) return;
      if (!source && !c.registries?.length) return;
      if (c.name !== r.name && (source || c.name !== 'Rapidbench v0')) return;
      return c.title?.startsWith(r.name + ": 116 technical product queries about NVIDIA's Physical AI ecosystem (Jetson, IGX and partner hardware)") ? b.id : undefined;
    }
    if (c.registries?.length || c.name !== r.name || c.org !== r.org || (c.repo && c.repo !== b.links?.repo)) return;
    // A reader supplies its feed separately. A saved finding must have only the reviewed feed.
    if (source && (source.feed !== r.feed || source.curated || source.registry)) return;
    if (c.feeds && (c.feeds.length !== 1 || c.feeds[0] !== r.feed)) return;
    if (c.url === slides) {
      if (c.repo || c.dataset || c.title !== r.name || (!source && !c.feeds?.length)) return;
      return b.links?.site === c.url && b.org === r.org && b.name === 'DeskEval-Slides' ? b.id : undefined;
    }
    if (r.title) return c.url === b.links?.paper && c.title === r.title ? b.id : undefined;
    // Scale's launch and the clinical PSI-Bench share a name. Only Scale's own board resolves it.
    if (c.url !== b.links?.leaderboard || b.org !== 'Scale AI' || b.name !== 'PSI Bench (Scale AI)') return;
    const launch = 'Scale Labs introduced PSI Bench, a benchmark of always-on personal AI assistants over days to weeks of simulated life';
    const published = launch + ', where GPT-6.3 Astra passed 51.8% of tasks';
    if (c.title && c.title !== c.name && c.title !== launch && c.title !== published) return;
    return b.id;
  };
}
