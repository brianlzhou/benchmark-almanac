// Unit tests for the periodic left-out re-checker helpers (scripts/lib/recheck-left-out.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGithubGraphqlQuery,
  buildLocalContext,
  buildOpenAlexBatchUrls,
  checkLocal,
  classifyKind,
  DEFAULT_THRESHOLDS,
  evaluateCandidate,
  extractIds,
  filterEligible,
  parseArgs,
  parseGithubGraphqlResponse,
  parseOpenAlexBatchResponse,
  type RejectedEntry,
  type SignalSnapshot,
} from './recheck-left-out.ts';

function emptySignals(overrides: Partial<SignalSnapshot> = {}): SignalSnapshot {
  return {
    openalexCitations: null,
    openalexWorkId: null,
    openalexVenue: null,
    githubStars: null,
    githubArchived: null,
    githubRepo: null,
    hfUpvotes: null,
    hfKind: null,
    hfLinkedRepo: null,
    cardHits: [],
    alreadyCatalogedAs: null,
    sharedPaperWith: null,
    newLink: null,
    ...overrides,
  };
}

test('parseArgs sets sensible defaults and validates flags', () => {
  const def = parseArgs([]);
  assert.deepEqual([...def.kinds].sort(), ['scores', 'thin', 'unused']);
  assert.equal(def.minAgeDays, 30);
  assert.equal(def.limit, undefined);
  assert.equal(def.dry, false);
  assert.equal(def.offline, false);
  assert.equal(def.out, 'private/recheck-candidates.json');
  assert.deepEqual(def.thresholds, DEFAULT_THRESHOLDS);

  const custom = parseArgs([
    '--kinds',
    'unused,narrow',
    '--min-age-days',
    '14',
    '--limit',
    '25',
    '--dry',
    '--offline',
    '--out',
    'tmp/out.json',
    '--citations',
    '60',
    '--stars',
    '150',
    '--hf-upvotes',
    '40',
  ]);
  assert.deepEqual([...custom.kinds].sort(), ['narrow', 'unused']);
  assert.equal(custom.minAgeDays, 14);
  assert.equal(custom.limit, 25);
  assert.equal(custom.dry, true);
  assert.equal(custom.offline, true);
  assert.equal(custom.out, 'tmp/out.json');
  assert.deepEqual(custom.thresholds, { openalexCitations: 60, githubStars: 150, hfUpvotes: 40 });

  assert.throws(() => parseArgs(['--kinds', 'bogus']), /Unknown kind/);
  assert.throws(() => parseArgs(['--min-age-days', '-5']), /Invalid --min-age-days/);
  assert.throws(() => parseArgs(['--limit', '3.5']), /Invalid --limit/);
});

test('classifyKind prefers left-out-kinds.json and falls back to reason rules', () => {
  const kindsMap = { 'FooBench|2026-11-01': 'scores' };
  assert.equal(classifyKind({ name: 'FooBench', date: '2026-11-01', reason: 'few stars' }, kindsMap), 'scores');
  assert.equal(classifyKind({ name: 'BarBench', date: '2026-12-01', reason: 'Only 4 stars and no outside use.' }, kindsMap), 'unused');
  assert.equal(classifyKind({ name: 'BazBench', date: '2026-12-01', reason: 'No public scores for named models.' }, kindsMap), 'scores');
  assert.equal(classifyKind({ name: 'QuxBench', date: '2026-12-01', reason: 'Just three elementary prompts.' }, kindsMap), 'thin');
});

test('filterEligible enforces kinds, minAgeDays cutoff, oldest-first sort, and limit', () => {
  const entries: RejectedEntry[] = [
    { name: 'FreshUnused', date: '2026-12-05', reason: '2 stars', url: null },
    { name: 'OldUnusedB', date: '2026-11-01', reason: '3 stars', url: null },
    { name: 'OldUnusedA', date: '2026-11-01', reason: '1 star', url: null },
    { name: 'BoundaryScores', date: '2026-11-11', reason: 'No scores', url: null },
    { name: 'OldNarrow', date: '2026-11-01', reason: 'Narrow task', url: null },
  ];
  const map = {
    'FreshUnused|2026-12-05': 'unused',
    'OldUnusedB|2026-11-01': 'unused',
    'OldUnusedA|2026-11-01': 'unused',
    'BoundaryScores|2026-11-11': 'scores',
    'OldNarrow|2026-11-01': 'narrow',
  };
  const all = filterEligible(entries, map, { kinds: new Set(['unused', 'scores']), minAgeDays: 30, today: '2026-12-11' });
  assert.deepEqual(
    all.map((x) => x.entry.name),
    ['OldUnusedA', 'OldUnusedB', 'BoundaryScores'],
  );

  const limited = filterEligible(entries, map, { kinds: new Set(['unused', 'scores']), minAgeDays: 30, today: '2026-12-11', limit: 2 });
  assert.deepEqual(
    limited.map((x) => x.entry.name),
    ['OldUnusedA', 'OldUnusedB'],
  );
});

test('extractIds extracts paper, GitHub, and HF ids while skipping umbrella repos and blocked hosts', () => {
  const ax = extractIds('https://arxiv.org/abs/2410.09114v2');
  assert.equal(ax.arxiv, '2410.09114');
  assert.equal(ax.hfPaper, '2410.09114');
  assert.equal(ax.openalexDoi, '10.48550/arxiv.2410.09114');

  const acl = extractIds('https://aclanthology.org/2025.acl-long.123/');
  assert.equal(acl.acl, '2025.acl-long.123');
  assert.equal(acl.openalexDoi, '10.18653/v1/2025.acl-long.123');

  const gh = extractIds('https://github.com/AGI-Eval-Official/Repo-of-AgentEscapeBench');
  assert.equal(gh.githubRepo, 'AGI-Eval-Official/Repo-of-AgentEscapeBench');

  // Umbrella harness repo, awesome-list, grouped batch row, and monorepo subdirectory must NOT inherit stars
  const umbrella = extractIds('https://github.com/UKGovernmentBEIS/inspect_evals/tree/main/src/inspect_evals/agent_threat_bench');
  assert.equal(umbrella.githubRepo, undefined);

  const awesome = extractIds('https://github.com/reacher-z/Awesome-CUA');
  assert.equal(awesome.githubRepo, undefined);

  const grouped = extractIds(
    'https://github.com/reacher-z/Awesome-CUA',
    '',
    'Awesome-CUA low-traction benchmarks (AppSim-Bench, SPA-Bench, AndroidArena, GUIHalluBench)',
  );
  assert.equal(grouped.grouped, true);
  assert.equal(grouped.githubRepo, undefined);

  const subpath = extractIds('https://github.com/some-org/monorepo/tree/main/benchmarks/subtask');
  assert.equal(subpath.githubRepo, undefined);

  // HF dataset and space
  assert.equal(extractIds('https://huggingface.co/datasets/org/my-bench').hfDataset, 'org/my-bench');
  assert.equal(extractIds('https://huggingface.co/spaces/org/my-board').hfSpace, 'org/my-board');

  // Never scrape X or Artificial Analysis
  assert.equal(extractIds('https://x.com/user/status/123').blockedHost, 'x.com');
  assert.equal(extractIds('https://artificialanalysis.ai/evaluations').blockedHost, 'artificialanalysis.ai');
});

test('buildLocalContext and checkLocal detect already-cataloged benchmarks and frontier card mentions', () => {
  const ctx = buildLocalContext(
    [
      {
        id: 'cyber-bench-x',
        name: 'CyberBench X',
        aliases: ['CB-X'],
        links: { paper: 'https://arxiv.org/abs/2501.00001' },
      },
    ],
    [
      {
        id: 'openai-gpt-5-2026-01-01',
        lab: 'openai',
        model: 'gpt-5',
        date: '2026-01-01',
        notes: 'Also evaluated on AgentEscapeBench in appendix.',
        results: [{ benchmark: 'cyber-bench-x', as_written: 'FutureEval 2.0' }],
      },
    ],
    [],
  );

  // Catalog match by arXiv link + overlapping identity
  const catHit = checkLocal(
    { name: 'CyberBench X (CB-X)', url: 'https://arxiv.org/abs/2501.00001' },
    extractIds('https://arxiv.org/abs/2501.00001'),
    ctx,
  );
  assert.equal(catHit.alreadyCatalogedAs, 'cyber-bench-x');

  // Shared paper link with a completely different benchmark name records sharedPaperWith instead of false duplicate
  const sharedPaper = checkLocal(
    { name: 'ALOHA 2 Sim Task suite', url: 'https://arxiv.org/abs/2501.00001' },
    extractIds('https://arxiv.org/abs/2501.00001'),
    ctx,
  );
  assert.equal(sharedPaper.alreadyCatalogedAs, null);
  assert.equal(sharedPaper.sharedPaperWith, 'cyber-bench-x');

  // Card match via as_written
  const cardWritten = checkLocal({ name: 'FutureEval 2.0', url: null }, {}, ctx);
  assert.equal(cardWritten.alreadyCatalogedAs, null);
  assert.equal(cardWritten.cardHits.length, 1);
  assert.equal(cardWritten.cardHits[0].matchedIn, 'as_written');

  // Card match via distinctive name in card notes
  const cardNote = checkLocal({ name: 'AgentEscapeBench (AGI-Eval)', url: null }, {}, ctx);
  assert.equal(cardNote.cardHits.length, 1);
  assert.equal(cardNote.cardHits[0].matchedIn, 'notes');
});

test('evaluateCandidate applies thresholds and verdicts accurately', () => {
  const entry: RejectedEntry = { name: 'AlphaBench', date: '2026-11-01', reason: 'few stars', url: 'https://arxiv.org/abs/2501.12345' };
  const ids = extractIds(entry.url);

  const byCites = evaluateCandidate(entry, 'unused', ids, emptySignals({ openalexCitations: 50 }));
  assert.equal(byCites.verdict, 'graduate-candidate');
  assert.match(byCites.clearedBars[0], /openalex-citations>=50/);

  const byStars = evaluateCandidate(entry, 'unused', ids, emptySignals({ githubStars: 100 }));
  assert.equal(byStars.verdict, 'graduate-candidate');
  assert.match(byStars.clearedBars[0], /github-stars>=100/);

  const byHf = evaluateCandidate(entry, 'unused', ids, emptySignals({ hfUpvotes: 30, hfKind: 'paper' }));
  assert.equal(byHf.verdict, 'graduate-candidate');
  assert.match(byHf.clearedBars[0], /hf-upvotes>=30/);

  const byCard = evaluateCandidate(
    entry,
    'unused',
    ids,
    emptySignals({
      cardHits: [{ cardId: 'anthropic-c1', kind: 'system-card', lab: 'anthropic', model: 'claude-5', date: '2026-12-01', matchedIn: 'as_written' }],
    }),
  );
  assert.equal(byCard.verdict, 'graduate-candidate');
  assert.match(byCard.clearedBars[0], /frontier-model-card/);

  const already = evaluateCandidate(entry, 'unused', ids, emptySignals({ alreadyCatalogedAs: 'alphabench' }));
  assert.equal(already.verdict, 'already-cataloged');

  const below = evaluateCandidate(entry, 'unused', ids, emptySignals({ openalexCitations: 12, githubStars: 18, hfUpvotes: 4 }));
  assert.equal(below.verdict, 'still-below-bar');
  assert.equal(below.clearedBars.length, 0);

  const unverifiable = evaluateCandidate(entry, 'unused', {}, emptySignals());
  assert.equal(unverifiable.verdict, 'unverifiable');
});

test('GitHub GraphQL and OpenAlex batch helpers build and parse batched queries', () => {
  const { query, aliasToRepo } = buildGithubGraphqlQuery(['org-a/repo-1', 'org-b/repo-2']);
  assert.match(query, /r0: repository\(owner: "org-a", name: "repo-1"\)/);
  assert.match(query, /r1: repository\(owner: "org-b", name: "repo-2"\)/);

  const parsedGh = parseGithubGraphqlResponse(aliasToRepo, {
    data: {
      r0: { stargazerCount: 142, isArchived: false, homepageUrl: 'https://bench.example.org' },
      r1: null,
    },
  });
  assert.equal(parsedGh.size, 1);
  assert.deepEqual(parsedGh.get('org-a/repo-1'), {
    stars: 142,
    archived: false,
    homepageUrl: 'https://bench.example.org',
  });

  const oaUrls = buildOpenAlexBatchUrls(['10.48550/arXiv.2410.09114', '10.18653/v1/2025.acl-long.123'], 1);
  assert.equal(oaUrls.length, 2);
  assert.match(oaUrls[0], /api\.openalex\.org\/works\?filter=/);

  const parsedOa = parseOpenAlexBatchResponse([
    {
      id: 'https://openalex.org/W123',
      doi: 'https://doi.org/10.48550/arxiv.2410.09114',
      cited_by_count: 64,
      primary_location: { source: { display_name: 'arXiv' } },
    },
  ]);
  assert.deepEqual(parsedOa.get('10.48550/arxiv.2410.09114'), {
    citations: 64,
    workId: 'https://openalex.org/W123',
    venue: 'arXiv',
  });
});
