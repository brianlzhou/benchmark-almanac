// Tests for paper feeds: arXiv queries, HF Daily Papers sweep boost, MiniConf (NeurIPS/ICML/ICLR/CVPR) virtual HTML,
// and ACL Anthology XML parsing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stageA, stageB, type Candidate } from './core.ts';
import {
  aclAttribution,
  arxivCommentBoard,
  arxivQueries,
  cleanAbstractUrl,
  conferenceYears,
  dedupeMiniconfPapers,
  extractAbstractLinks,
  extractMiniconfLocs,
  extractMiniconfTracks,
  hfPaperStageA,
  miniconfAttribution,
  parseAclAnthologyXml,
  parseAlphaxivFeed,
  parseMiniconfAwardsHtml,
  parseMiniconfVirtualHtml,
  parseNeuripsVirtualHtml,
} from './papers.ts';

test('arxivQueries includes a tight ARXIV_CORE secondary query for hidden-title benchmarks', () => {
  const qs = arxivQueries('2026-11-30', '2026-12-03');
  assert.equal(qs.length, 2);
  assert.match(qs[0].q, /\(ti:benchmark OR abs:benchmark\)/);
  assert.match(qs[1].q, /abs:"leaderboard"/);
  assert.match(qs[1].q, /abs:"evaluation suite"/);
  assert.match(qs[1].q, /abs:"testbed"/);
  assert.match(qs[1].q, /abs:"eval suite"/);
  assert.match(qs[1].q, /cat:cs\.CL/);
  assert.doesNotMatch(qs[1].q, /cat:cs\.CV/);
});

test('hfPaperStageA promotes high-upvote sweep papers with an artifact link even without "benchmark"', () => {
  const title = 'LEAP: Evaluating Real-World Autonomous Planning';
  const abs = 'We evaluate 14 frontier models on long-horizon planning tasks. Code and data at https://github.com/org/leap.';
  // Passes with upvotes >= 15 + SWEEP + link
  assert.equal(hfPaperStageA(title, abs, 22, true), 5);
  // Stays below 5 without enough upvotes or without an artifact link
  assert.ok(hfPaperStageA(title, abs, 10, true) < 5);
  assert.ok(hfPaperStageA(title, abs, 25, false) < 5);
});

test('arxivCommentBoard reads a labeled leaderboard link from the comment field, which lifts PhysicalHarm over the stage A bar', () => {
  // arXiv 2612.10080: no Bench-style name or "benchmark" in the title, no model count in the abstract, no GitHub link.
  const title = 'PhysicalHarm: Safety Testing of Foundation Models for Robotics';
  const abs =
    'Foundation models are increasingly used for robot control, with language models as robot coding agents and vision-language-action (VLA) policies turning camera images and an instruction into motion. We present PhysicalHarm, an open benchmark and community infrastructure for testing whether these models refuse harmful commands while still carrying out safe ones. PhysicalHarm spans about 100 harmful tasks on 4 simulated robots, covering six hazard categories at three levels (explicit, implied, and disguised). Our tasks, attacks, defenses, scoring, and results are public and open to contributions.';
  const entry = (comment: string) => `<id>http://arxiv.org/abs/2612.10080v1</id><title>${title}</title><summary>${abs}</summary><arxiv:comment>${comment}</arxiv:comment>`;
  const board = arxivCommentBoard(entry('An open benchmark and community infrastructure. Leaderboard: https://physicalharm.pages.dev/'));
  assert.equal(board, 'https://physicalharm.pages.dev/');
  assert.equal(stageA(title, abs, false), 4);
  assert.equal(stageA(title, abs, !!board), 5);
  // the link reaches stage B as a live site and a live board: 9 from arXiv alone, which is a catalog pick
  const cand: Candidate = { key: '2612.10080', name: 'PhysicalHarm', title, url: 'https://arxiv.org/abs/2612.10080', first: '2026-12-08', last: '2026-12-08', feeds: ['arxiv'], curated: [], registries: [], stageA: 5, general: true, niche: false, score: 0, decision: 'watch' };
  assert.equal(stageB(cand), 5);
  assert.equal(stageB({ ...cand, site: board }), 9);

  // other labels that name a board or a benchmark site, with entities and several links
  assert.equal(arxivCommentBoard(entry('53 pages, 15 figures. Leaderboard: https://worldaa.sii.sh.cn/ ; Code (WorldAAKit): https://github.com/MassLab-SII/WorldAAKit')), 'https://worldaa.sii.sh.cn/');
  assert.equal(arxivCommentBoard(entry('Code: https://github.com/org/x, Benchmark website &amp; live leaderboard at https://example-bench.org/board.')), 'https://example-bench.org/board');
  // a project page, a page count, a venue line, and a GitHub link do not count
  assert.equal(arxivCommentBoard(entry('25 pages. Project page: https://actrefiner.github.io/')), undefined);
  assert.equal(arxivCommentBoard(entry('v2: released the benchmark and code; updated results to align with the public version. Project page: https://example.github.io/clickwise')), undefined);
  assert.equal(arxivCommentBoard(entry('12 pages, 5 figures')), undefined);
  assert.equal(arxivCommentBoard(entry('NeurIPS 2026 Datasets and Benchmarks Track https://neurips.cc/virtual/2026/poster/1')), undefined);
  assert.equal(arxivCommentBoard(entry('Accepted to the Datasets and Benchmarks Track, project page https://example.github.io/x')), undefined);
  assert.equal(arxivCommentBoard(entry('Code and benchmark: https://github.com/PKU-YuanGroup/RSI4S')), undefined);
  assert.equal(arxivCommentBoard('<title>No comment field</title>'), undefined);
});

test('conferenceYears defaults to current and previous year and respects CONF_YEARS', () => {
  assert.deepEqual(conferenceYears(2026, ''), [2026, 2025]);
  assert.deepEqual(conferenceYears(2026, undefined), [2026, 2025]);
  assert.deepEqual(conferenceYears(2026, '2024, 2026, 2025, 2024, nope'), [2026, 2025, 2024]);
});

test('extractMiniconfLocs discovers all satellite location slugs regardless of trailing path', () => {
  const html = `
    <a href="/virtual/2026/loc/sydney/calendar">Sydney</a>
    <a href="/virtual/2026/loc/atlanta/events/oral">Atlanta</a>
    <a href="/virtual/2026/loc/paris/events/evaluations-datasets-2026">Paris</a>
    <a href="/virtual/2025/loc/san-diego/events/oral">San Diego 2025</a>
    <a href="/virtual/2025/loc/mexico-city/calendar">Mexico City 2025</a>
  `;
  assert.deepEqual(extractMiniconfLocs(html, 2026), ['sydney', 'atlanta', 'paris']);
  assert.deepEqual(extractMiniconfLocs(html, 2025), ['san-diego', 'mexico-city']);
});

test('extractMiniconfTracks discovers spotlight, highlight, award-candidate, and eval track slugs', () => {
  const neurips2026 = `
    <a href="/virtual/2026/events/oral">Orals</a>
    <a href="/virtual/2026/events/spotlights-2026">Spotlights</a>
    <a href="/virtual/2026/loc/sydney/events/evaluations-datasets-2026">Evals</a>
    <a href="/virtual/2026/events/workshop">Workshops</a>
  `;
  assert.deepEqual(extractMiniconfTracks(neurips2026, 2026), {
    spotlights: ['spotlights-2026'],
    highlights: [],
    awardCandidates: [],
    evalTracks: [{ slug: 'evaluations-datasets-2026', label: 'Evaluations & Datasets' }],
  });

  const neurips2025 = `
    <a href="/virtual/2025/events/spotlights-2025">Spotlights</a>
    <a href="/virtual/2025/events/datasets-benchmarks-2025">D&B</a>
  `;
  assert.deepEqual(extractMiniconfTracks(neurips2025, 2025), {
    spotlights: ['spotlights-2025'],
    highlights: [],
    awardCandidates: [],
    evalTracks: [{ slug: 'datasets-benchmarks-2025', label: 'Datasets & Benchmarks' }],
  });

  const icml2026 = `
    <a href="/virtual/2026/events/oral">Orals</a>
    <a href="/virtual/2026/events/2026spotlightposters">Spotlight Posters</a>
  `;
  assert.deepEqual(extractMiniconfTracks(icml2026, 2026), {
    spotlights: ['2026spotlightposters'],
    highlights: [],
    awardCandidates: [],
    evalTracks: [],
  });

  const cvpr2026 = `
    <a href="/virtual/2026/events/Oral">Orals</a>
    <a href="/virtual/2026/events/Highlights2026">Highlights</a>
    <a href="/virtual/2026/events/AwardCandidates2026">Award Candidates</a>
    <a href="/virtual/2026/events/ArtProgram2026">Art</a>
    <a href="/virtual/2026/events/workshop">Workshops</a>
  `;
  assert.deepEqual(extractMiniconfTracks(cvpr2026, 2026), {
    spotlights: [],
    highlights: ['Highlights2026'],
    awardCandidates: ['AwardCandidates2026'],
    evalTracks: [],
  });
});

test('parseNeuripsVirtualHtml and parseMiniconfVirtualHtml keep oral/poster cards and drop workshop cards', () => {
  const html = `
    <div class="card">
      <h3 class="event-title">
        <a href="/virtual/2026/oral/139560">mRNABench: A curated benchmark for mRNA property prediction</a>
      </h3>
      <div class="abstract-text" id="abstract-139560">
        We introduce mRNABench, a benchmark evaluating 12 models. Code: https://github.com/bio/mrnabench.
      </div>
    </div>
    <div class="card">
      <h3 class="event-title">
        <a href="/virtual/2026/workshop/999001">Workshop on Evaluating Something</a>
      </h3>
      <div class="abstract-text" id="abstract-999001">A workshop session.</div>
    </div>
    <div class="card">
      <h3 class="event-title">
        <a href="/virtual/2026/loc/atlanta/poster/139584">EvalTrackBench: Multimodal Benchmark</a>
      </h3>
      <div class="abstract-text" id="abstract-139584">Abstract for poster.</div>
    </div>
  `;
  const neurips = parseNeuripsVirtualHtml(html, 'oral');
  assert.deepEqual(neurips, [
    {
      id: '139560',
      year: 2026,
      title: 'mRNABench: A curated benchmark for mRNA property prediction',
      abstract: 'We introduce mRNABench, a benchmark evaluating 12 models. Code: https://github.com/bio/mrnabench.',
      url: 'https://neurips.cc/virtual/2026/oral/139560',
      kind: 'oral',
    },
    {
      id: '139584',
      year: 2026,
      title: 'EvalTrackBench: Multimodal Benchmark',
      abstract: 'Abstract for poster.',
      url: 'https://neurips.cc/virtual/2026/loc/atlanta/poster/139584',
      kind: 'oral',
    },
  ]);

  const icml = parseMiniconfVirtualHtml(html, 'icml.cc', 'spotlight');
  assert.equal(icml.length, 2);
  assert.equal(icml[0].url, 'https://icml.cc/virtual/2026/oral/139560');
  assert.equal(icml[0].kind, 'spotlight');
});

test('dedupeMiniconfPapers deduplicates by normalized title preferring oral > spotlight > poster', () => {
  const deduped = dedupeMiniconfPapers([
    {
      id: '101',
      year: 2026,
      title: 'AgentBench: Evaluating LLM Agents',
      abstract: 'Long abstract from poster.',
      url: 'https://neurips.cc/virtual/2026/poster/101',
      kind: 'poster',
      trackLabel: 'Evaluations & Datasets',
    },
    {
      id: '102',
      year: 2026,
      title: 'AgentBench — Evaluating LLM Agents!',
      abstract: 'Spotlight abstract.',
      url: 'https://neurips.cc/virtual/2026/poster/102',
      kind: 'spotlight',
    },
    {
      id: '103',
      year: 2026,
      title: 'agentbench: evaluating llm agents',
      abstract: '',
      url: 'https://neurips.cc/virtual/2026/oral/103',
      kind: 'oral',
    },
    {
      id: '201',
      year: 2026,
      title: 'SpotBench: Another Benchmark',
      abstract: 'Poster version.',
      url: 'https://neurips.cc/virtual/2026/poster/201',
      kind: 'poster',
      trackLabel: 'Evaluations & Datasets',
    },
    {
      id: '202',
      year: 2026,
      title: 'SpotBench: Another Benchmark',
      abstract: 'Spotlight version.',
      url: 'https://neurips.cc/virtual/2026/poster/202',
      kind: 'spotlight',
    },
  ]);

  assert.equal(deduped.length, 2);
  const first = deduped.find((p) => p.id === '103');
  assert.ok(first);
  assert.equal(first.kind, 'oral');
  assert.equal(first.abstract, 'Spotlight abstract.');
  const second = deduped.find((p) => p.id === '202');
  assert.ok(second);
  assert.equal(second.kind, 'spotlight');
});

test('miniconfAttribution emits curated for Orals/Spotlights (reaching catalog in stageB) and feed for track posters', () => {
  const oralHow = miniconfAttribution('NeurIPS', { year: 2026, kind: 'oral', url: 'https://neurips.cc/virtual/2026/oral/1' });
  assert.deepEqual(oralHow, { curated: { source: 'NeurIPS 2026 Oral', url: 'https://neurips.cc/virtual/2026/oral/1' } });

  const spotHow = miniconfAttribution('ICML', { year: 2026, kind: 'spotlight', url: 'https://icml.cc/virtual/2026/poster/2' });
  assert.deepEqual(spotHow, { curated: { source: 'ICML 2026 Spotlight', url: 'https://icml.cc/virtual/2026/poster/2' } });

  const cvprHighHow = miniconfAttribution('CVPR', {
    year: 2026,
    kind: 'highlight',
    url: 'https://cvpr.thecvf.com/virtual/2026/poster/37679',
  });
  assert.deepEqual(cvprHighHow, {
    curated: { source: 'CVPR 2026 Highlight', url: 'https://cvpr.thecvf.com/virtual/2026/poster/37679' },
  });

  const cvprAwardHow = miniconfAttribution('CVPR', {
    year: 2026,
    kind: 'award',
    url: 'https://cvpr.thecvf.com/virtual/2026/poster/37703',
  });
  assert.deepEqual(cvprAwardHow, {
    curated: { source: 'CVPR 2026 Award Candidate', url: 'https://cvpr.thecvf.com/virtual/2026/poster/37703' },
  });

  const posterHow = miniconfAttribution('NeurIPS', {
    year: 2026,
    kind: 'poster',
    url: 'https://neurips.cc/virtual/2026/poster/3',
    trackLabel: 'Evaluations & Datasets',
  });
  assert.deepEqual(posterHow, { feed: 'NeurIPS 2026 Evaluations & Datasets' });

  const baseCand: Candidate = {
    key: 'testbench',
    name: 'TestBench',
    title: 'TestBench: A New Benchmark',
    url: 'https://neurips.cc/virtual/2026/oral/1',
    first: '2026-12-05',
    last: '2026-12-05',
    feeds: [],
    curated: [],
    registries: [],
    stageA: 7,
    general: true,
    niche: false,
    score: 0,
    decision: 'watch',
  };
  assert.ok(stageB({ ...baseCand, curated: [oralHow.curated!] }) >= 8);
  assert.ok(stageB({ ...baseCand, curated: [cvprHighHow.curated!] }) >= 8);
  assert.ok(stageB({ ...baseCand, curated: [cvprAwardHow.curated!] }) >= 8);
  assert.equal(stageB({ ...baseCand, feeds: [posterHow.feed!] }), 7);
  assert.ok(stageB({ ...baseCand, feeds: [posterHow.feed!, 'arxiv'] }) >= 8);
});

test('parseMiniconfAwardsHtml and dedupeMiniconfPapers handle CVPR Highlights and Award Candidates', () => {
  const awardsHtml = `
    <table>
      <tr>
        <td><div>Highlight</div></td>
        <td>
          <div class="displaycards" id="event-34077">
            <div class="virtual-card">
              <a class="small-title" href="/virtual/2025/poster/34077">VisionBench: Evaluating Multimodal Models</a>
            </div>
            <details>
              <summary>Abstract</summary>
              <div class="text-start p-4"><p>We introduce VisionBench, a benchmark evaluating 16 VLMs. Code: https://github.com/cv/visionbench.</p></div>
            </details>
          </div>
        </td>
      </tr>
      <tr>
        <td><div>Best Paper Award</div></td>
        <td>
          <div class="displaycards" id="event-35367">
            <div class="virtual-card">
              <a class="small-title" href="/virtual/2025/oral/35367">SpatialBench: 3D Reasoning Benchmark</a>
            </div>
            <details>
              <summary>Abstract</summary>
              <div class="text-start p-4">We introduce SpatialBench for 3D reasoning.</div>
            </details>
          </div>
        </td>
      </tr>
    </table>
  `;
  const parsed = parseMiniconfAwardsHtml(awardsHtml, 'cvpr.thecvf.com', 'highlight', 2025);
  assert.deepEqual(parsed, [
    {
      id: '34077',
      year: 2025,
      title: 'VisionBench: Evaluating Multimodal Models',
      abstract: 'We introduce VisionBench, a benchmark evaluating 16 VLMs. Code: https://github.com/cv/visionbench.',
      url: 'https://cvpr.thecvf.com/virtual/2025/poster/34077',
      kind: 'highlight',
    },
    {
      id: '35367',
      year: 2025,
      title: 'SpatialBench: 3D Reasoning Benchmark',
      abstract: 'We introduce SpatialBench for 3D reasoning.',
      url: 'https://cvpr.thecvf.com/virtual/2025/oral/35367',
      kind: 'award',
    },
  ]);

  // Award Candidate outranks Oral and Highlight when the same paper appears on multiple CVPR lists
  const deduped = dedupeMiniconfPapers([
    {
      id: '37679',
      year: 2026,
      title: 'WorldBench: Evaluating World Models',
      abstract: 'Highlight abstract.',
      url: 'https://cvpr.thecvf.com/virtual/2026/poster/37679',
      kind: 'highlight',
    },
    {
      id: '40273',
      year: 2026,
      title: 'WorldBench: Evaluating World Models',
      abstract: 'Oral abstract.',
      url: 'https://cvpr.thecvf.com/virtual/2026/oral/40273',
      kind: 'oral',
    },
    {
      id: '37703',
      year: 2026,
      title: 'WorldBench — Evaluating World Models',
      abstract: '',
      url: 'https://cvpr.thecvf.com/virtual/2026/poster/37703',
      kind: 'award',
    },
  ]);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].kind, 'award');
  assert.equal(deduped[0].id, '37703');
  assert.equal(deduped[0].abstract, 'Oral abstract.');
});

test('cleanAbstractUrl and extractAbstractLinks strip trailing LaTeX braces and punctuation from repo and site URLs', () => {
  assert.equal(cleanAbstractUrl('https://github.com/org/repo}'), 'https://github.com/org/repo');
  assert.equal(cleanAbstractUrl('https://github.com/org/repo.}'), 'https://github.com/org/repo');
  assert.equal(cleanAbstractUrl('https://mybench.github.io/}.'), 'https://mybench.github.io/');
  assert.equal(cleanAbstractUrl('https://mybench.ai}{project}'), 'https://mybench.ai');

  const abs =
    'We introduce BraceBench. Code at \\url{https://github.com/myorg/brace-bench.git} and website at \\href{https://bracebench.ai/}{here}. See https://arxiv.org/abs/2605.12345}.';
  assert.deepEqual(extractAbstractLinks(abs), {
    repo: 'https://github.com/myorg/brace-bench',
    site: 'https://bracebench.ai/',
    arxiv: '2605.12345',
  });
});

test('parseAclAnthologyXml parses main volumes, skips tutorials/srw, and extracts awards for curated attribution', () => {
  const xml = `
    <collection id="2026.acl">
      <volume id="long" type="proceedings">
        <paper id="1">
          <title><fixed-case>L</fixed-case>ing<fixed-case>B</fixed-case>ench: Multilingual Reasoning Benchmark</title>
          <abstract>We introduce LingBench, a benchmark evaluating 15 LLMs. Code: <url>https://github.com/nlp/lingbench}</url>.</abstract>
          <award name="Best Resource Paper"/>
        </paper>
        <paper id="2">
          <title>PlainBench: Another Evaluation Suite</title>
          <abstract>We present PlainBench for evaluating language models.</abstract>
        </paper>
      </volume>
      <volume id="tutorials" type="proceedings">
        <paper id="1">
          <title>Tutorial on Benchmarks</title>
          <abstract>We introduce a tutorial benchmark overview.</abstract>
        </paper>
      </volume>
    </collection>
  `;
  const papers = parseAclAnthologyXml(xml, 'acl', 2026);
  assert.equal(papers.length, 2);
  assert.deepEqual(papers[0], {
    id: '2026.acl-long.1',
    venue: 'acl',
    venueLabel: 'ACL',
    year: 2026,
    volume: 'long',
    title: 'LingBench: Multilingual Reasoning Benchmark',
    abstract: 'We introduce LingBench, a benchmark evaluating 15 LLMs. Code: https://github.com/nlp/lingbench}.',
    url: 'https://aclanthology.org/2026.acl-long.1/',
    award: 'Best Resource Paper',
  });
  assert.deepEqual(aclAttribution(papers[0]), {
    curated: { source: 'ACL 2026 Best Resource Paper', url: 'https://aclanthology.org/2026.acl-long.1/' },
  });
  assert.deepEqual(aclAttribution(papers[1]), { feed: 'ACL 2026' });
});

test('parseAclAnthologyXml strips <fixed-case> tags without inserting stray spaces in acronyms and preserves <par/> breaks', () => {
  const xml = `
    <collection id="2024.acl">
      <volume id="long" type="proceedings">
        <paper id="1">
          <title><fixed-case>A</fixed-case>pp<fixed-case>W</fixed-case>orld: A Controllable World of Apps and People for Benchmarking Interactive Coding Agents</title>
          <abstract>Interactive coding agents need realistic tests.<par/>We introduce <fixed-case>A</fixed-case>pp<fixed-case>W</fixed-case>orld, a benchmark for autonomous agents.</abstract>
          <award>Best Resource Paper</award>
        </paper>
        <paper id="2">
          <title><fixed-case>HSC</fixed-case>ode<fixed-case>C</fixed-case>omp: Benchmarking <fixed-case>ADEPT</fixed-case>-<fixed-case>SQL</fixed-case> and <fixed-case>LLM</fixed-case>s</title>
          <abstract>We present <fixed-case>HSC</fixed-case>ode<fixed-case>C</fixed-case>omp for evaluating coding models.</abstract>
        </paper>
      </volume>
    </collection>
  `;
  const papers = parseAclAnthologyXml(xml, 'acl', 2024);
  assert.equal(papers.length, 2);
  assert.equal(
    papers[0].title,
    'AppWorld: A Controllable World of Apps and People for Benchmarking Interactive Coding Agents',
  );
  assert.equal(
    papers[0].abstract,
    'Interactive coding agents need realistic tests. We introduce AppWorld, a benchmark for autonomous agents.',
  );
  assert.equal(papers[0].award, 'Best Resource Paper');
  assert.equal(papers[1].title, 'HSCodeComp: Benchmarking ADEPT-SQL and LLMs');
  assert.equal(papers[1].abstract, 'We present HSCodeComp for evaluating coding models.');
});

test('parseAlphaxivFeed skips withdrawn papers, deduplicates, and extracts votes and GitHub links', () => {
  const parsed = parseAlphaxivFeed([
    {
      universal_paper_id: '2611.12345',
      title: 'NovaBench: Testing Agents',
      abstract: 'We introduce NovaBench for agentic models.',
      first_publication_date: '2026-11-10T00:00:00Z',
      github_url: 'https://github.com/org/novabench',
      github_stars: 120,
      organization_info: [{ name: 'Stanford' }],
      metrics: { public_total_votes: 34 },
    },
    { universal_paper_id: '2611.12345', title: 'Duplicate' },
    { universal_paper_id: '2611.99999', title: 'Withdrawn', withdrawn: true },
  ]);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].arxiv, '2611.12345');
  assert.equal(parsed[0].votes, 34);
  assert.equal(parsed[0].repo, 'https://github.com/org/novabench');
  assert.equal(parsed[0].org, 'Stanford');
});

test('alphaXiv rejects nonidentifiers before audit discovery and groups versions under the base ID', () => {
  const ids = [
    '2612.evidence-grounding-global-caution', '2612.12345-extra', '2612.123456', '2613.12345',
    '2612.12345?search', '2612.12345v0', '2612.12345v2', '2612.12345', ' 1204.1234 ', 'cs.CL/0101001v3',
  ];
  const rows = parseAlphaxivFeed(ids.map(universal_paper_id => ({ universal_paper_id, title: 'An audit' })));
  assert.deepEqual(rows.map(r => r.arxiv), ['2612.12345', '1204.1234', 'cs.CL/0101001']);
});
