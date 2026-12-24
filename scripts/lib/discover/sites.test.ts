// Tests for reading the sites of cataloged makers: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseRobots,
  allowed,
  parseSitemap,
  pageRank,
  pageFinds,
  SKIP_HOSTS,
  SEED_SITES,
  rootDomain,
  monthsAgoYYYYMM,
  buildCatalogSites,
  extractHubLinks,
  selectFreshEntries,
  pagesToCheck,
  siteAttribution,
  siteForPage,
  readingOrder,
  openedKey,
} from './sites.ts';
import { WIDE_GENERAL } from './papers.ts';

test('PhAIL checks uncataloged protocols even when an undated sitemap was already seen', () => {
  const root = 'https://phail.ai';
  const board = (slug: string) => ({ url: root + '/benchmark/' + slug });
  const catalog = ['droid', 'pick-and-place-droid-v1.0/'].map(slug => ({
    org: 'Positronic Robotics', links: { leaderboard: board(slug).url, site: root + '/about' },
  }));
  const [site] = buildCatalogSites(catalog, 2, { seeds: [] });
  const maps = [board('droid'), board('pick-and-place-droid-v1.0'), board('robolab'), board('robolab'),
    board('molmospaces'), board('robolab?thinking=free'), board('private'), board('x/results'),
    { url: 'https://other.phail.ai/benchmark/not-ours' }, { url: root + '/holidays' }, { url: root + '/model/Robot-Bench' }];
  const robots = parseRobots('User-agent: *\nDisallow: /benchmark/private');
  const first = selectFreshEntries(maps, site.host, robots, '2026-12-22');
  const again = selectFreshEntries(maps, site.host, robots, '2026-12-22', first.ids);
  assert.deepEqual(again.fresh, []);
  assert.deepEqual(pagesToCheck(site, first), [board('robolab'), board('molmospaces')]);
  assert.deepEqual(pagesToCheck(site, again), pagesToCheck(site, first));
  site.protocols!.add('/benchmark/robolab');
  site.protocols!.add('/benchmark/molmospaces');
  assert.deepEqual(pagesToCheck(site, again), []);
  const news = { url: root + '/blog/new-tasks' };
  assert.deepEqual(pagesToCheck(site, { entries: again.entries, fresh: [maps[0], news] }), [news]);
  assert.equal(pageRank(root + '/model/Robot-Bench'), 0);
  assert.equal(pageRank(root + '/holidays'), 0);
});

test('PhAIL reads each task label and checks the replay identity before proposing it', () => {
  const url = 'https://phail.ai/benchmark/robolab';
  const html = '<title>PhAIL – Best in-sim policy (NVIDIA RoboLab)</title>' +
    '<p class="bench-details">RoboLab-120 · Simulated Franka Panda</p><positronic-replay data-benchmark="robolab">';
  assert.deepEqual(pageFinds(html, url).names, ['PhAIL RoboLab-120']);
  assert.deepEqual(pageFinds(html, url.replace('robolab', 'molmospaces')).names, []);
  assert.deepEqual(pageFinds(html.replace('RoboLab-120', 'For fun, not a benchmark'), url).names, []);
  assert.deepEqual(pageFinds(html.replace('bench-details', 'missing'), url).names, []);
  assert.deepEqual(pageFinds(html, url.replace('phail.ai', 'example.org')).names, []);
});

test('robots.txt: this reader follows its own group when there is one, else the group for every agent', () => {
  const txt = ['User-agent: *', 'Disallow: /private/', 'Allow: /private/press/', '', 'User-agent: GPTBot', 'Disallow: /', '', 'Sitemap: https://example.org/sitemap.xml'].join('\n');
  const r = parseRobots(txt);
  assert.deepEqual(r.sitemaps, ['https://example.org/sitemap.xml']);
  assert.equal(allowed(r, '/blog/new-bench'), true);
  assert.equal(allowed(r, '/private/notes'), false);
  // the longer rule wins
  assert.equal(allowed(r, '/private/press/launch'), true);
  const own = parseRobots('User-agent: *\nAllow: /\n\nUser-agent: benchmark-almanac\nDisallow: /');
  assert.equal(allowed(own, '/anything'), false);
});

test('robots.txt wildcards and end anchors', () => {
  const r = parseRobots('User-agent: *\nDisallow: /*.pdf$\nDisallow: /search*');
  assert.equal(allowed(r, '/paper.pdf'), false);
  assert.equal(allowed(r, '/paper.pdf.html'), true);
  assert.equal(allowed(r, '/search?q=bench'), false);
});

test('a sitemap index lists child sitemaps, and a url set lists pages with their dates', () => {
  const index = parseSitemap('<sitemapindex><sitemap><loc>https://a.org/post-sitemap.xml</loc><lastmod>2026-11-20T10:00:00Z</lastmod></sitemap></sitemapindex>');
  assert.equal(index.index, true);
  assert.deepEqual(index.entries, [{ url: 'https://a.org/post-sitemap.xml', date: '2026-11-20' }]);
  const set = parseSitemap('<urlset><url><loc><![CDATA[https://a.org/blog/new?x=1&amp;y=2]]></loc></url></urlset>');
  assert.deepEqual(set.entries, [{ url: 'https://a.org/blog/new?x=1&y=2', date: undefined }]);
});

test('benchmark pages rank above posts, and tag pages and files are skipped', () => {
  assert.equal(pageRank('https://cursor.com/cursorbench'), 2);
  assert.equal(pageRank('https://metr.org/blog/2026-11-20-q4-2026-capability-update/'), 1);
  assert.equal(pageRank('https://a.org/tags/benchmarks'), 0);
  assert.equal(pageRank('https://a.org/report.pdf'), 0);
  assert.equal(pageRank('https://a.org/'), 0);
});

test('a page that launches a benchmark gives its name', () => {
  const html =
    '<html><head><title>FrontierBreach | PromptArmor</title></head><body><main><p>Today we are releasing FrontierBreach, a benchmark of prompt injection in enterprise agent tasks. We evaluate 22 models.</p></main></body></html>';
  const f = pageFinds(html, 'https://www.promptarmor.com/frontier-breach');
  assert.deepEqual(f.names, ['FrontierBreach']);
  assert.equal(f.introduced, true);
});

test('a page that names no benchmark gives nothing', () => {
  const html = '<html><head><title>We raised our Series B</title></head><body><main><p>We are hiring engineers.</p></main></body></html>';
  assert.deepEqual(pageFinds(html, 'https://a.org/blog/series-b').names, []);
});

test('a leaderboard page is named by its title without the page words, or by its address', () => {
  const page = (title: string) => `<html><head><title>${title}</title></head><body><main><p>Scores for 20 models.</p></main></body></html>`;
  assert.deepEqual(pageFinds(page('Financial Coaching Bench Leaderboard and Methodology'), 'https://www.vals.ai/benchmarks/financial-coaching-bench').names, ['Financial Coaching Bench']);
  assert.deepEqual(pageFinds(page('Ramp SWE-Bench v2'), 'https://labs.ramp.com/swebench').names, ['Ramp SWE-Bench v2']);
  assert.deepEqual(pageFinds(page('Cursor'), 'https://cursor.com/cursorbench').names, ['cursorbench']);
});

test('explainers and one model\'s results page are not launches', () => {
  const page = (title: string) => `<html><head><title>${title}</title></head><body><main><p>Today we introduce nothing new.</p></main></body></html>`;
  assert.deepEqual(pageFinds(page('Inverted Index Explained'), 'https://parallel.ai/learn/inverted-index').names, []);
  assert.deepEqual(pageFinds(page('Grok Voice 3.0 on Speech-to-Speech Benchmark'), 'https://benchmarks.cekura.ai/speech-to-speech/real-calls/grok-realtime-3').names, []);
});

test('code, paper and social hosts, and sites whose terms forbid reading, are skipped', () => {
  for (const h of ['github.com', 'arxiv.org', 'huggingface.co', 'openai.com', 'www.anthropic.com'.replace(/^www\./, ''), 'kaggle.com', 'foo.substack.com']) assert.equal(SKIP_HOSTS.test(h), true, h);
  for (const h of ['metr.org', 'cursor.com', 'vals.ai']) assert.equal(SKIP_HOSTS.test(h), false, h);
});

test('a robotics or vision paper counts when it tests the models the almanac covers', () => {
  assert.equal(WIDE_GENERAL.test('We benchmark 12 vision-language-action policies on long-horizon tasks'), true);
  assert.equal(WIDE_GENERAL.test('A benchmark for crowd counting in dense scenes'), false);
});

test('extractHubLinks keeps same-site ranked links and drops off-site, locale, docs, and skipped paths', () => {
  const html = `
    <a href="/benchmarks/alpha-bench">Alpha</a>
    <a href="/benchmarks/alpha-bench/#scores">Alpha dup</a>
    <a href="https://valenlabs.com/research/new-eval">Research post</a>
    <a href="/ja/benchmarks/alpha-bench">Japanese</a>
    <a href="/docs/getting-started">Docs</a>
    <a href="/pricing">Pricing</a>
    <a href="https://other.com/benchmarks/other-bench">Offsite</a>
    <a href="mailto:hi@valenlabs.com">Email</a>
  `;
  const entries = extractHubLinks(html, 'https://valenlabs.com/research', 'valenlabs.com');
  assert.deepEqual(
    entries.map((e) => e.url),
    ['https://valenlabs.com/benchmarks/alpha-bench', 'https://valenlabs.com/research/new-eval'],
  );
});

test('rootDomain extracts registrable domains including multi-part public suffixes', () => {
  assert.equal(rootDomain('labs.turing.com'), 'turing.com');
  assert.equal(rootDomain('advances.edisonscientific.com'), 'edisonscientific.com');
  assert.equal(rootDomain('index.openrsi.foundation'), 'openrsi.foundation');
  assert.equal(rootDomain('www.blog.latch.bio'), 'latch.bio');
  assert.equal(rootDomain('research.lab.co.uk'), 'lab.co.uk');
});

test('buildCatalogSites includes recent non-academic singletons, promotes root domains, aggregates rootRecords, and merges SEED_SITES', () => {
  assert.equal(monthsAgoYYYYMM(24, '2026-12-03'), '2024-12');
  const registry = [
    // Subdomain with 3 records -> promotes root domain latch.bio with rootRecords = 3
    { org: 'LatchBio', released: '2026-10', links: { blog: 'https://blog.latch.bio/p/a' } },
    { org: 'LatchBio', released: '2026-11', links: { blog: 'https://blog.latch.bio/p/b' } },
    { org: 'LatchBio', released: '2026-12', links: { blog: 'https://blog.latch.bio/p/c' } },
    // Recent non-academic singleton -> included
    { org: 'Andon Labs', released: '2026-08', links: { site: 'https://andonlabs.com/vending' } },
    // Old non-academic singleton -> excluded
    { org: 'OldCo', released: '2022-05', links: { site: 'https://oldco.ai/bench' } },
    // Recent academic singleton -> excluded
    { org: 'MIT', released: '2026-09', links: { site: 'https://lab.mit.edu/bench' } },
    { org: 'Oxford', released: '2026-09', links: { site: 'https://nlp.ox.ac.uk/bench' } },
    // Seed site already in catalog -> keeps higher record count and catalog org
    { org: 'Snorkel AI', released: '2026-11', links: { leaderboard: 'https://snorkel.ai/leaderboard/a' } },
    { org: 'Snorkel AI', released: '2026-12', links: { leaderboard: 'https://snorkel.ai/leaderboard/b' } },
  ];
  const sites = buildCatalogSites(registry, 2, {
    today: '2026-12-03',
    seeds: [
      { host: 'snorkel.ai', org: 'Snorkel Seed' },
      { host: 'valenlabs.com', org: 'Valen Labs' },
    ],
  });
  const byHost = new Map(sites.map((s) => [s.host, s]));
  assert.equal(byHost.get('blog.latch.bio')?.records, 3);
  assert.equal(byHost.get('blog.latch.bio')?.rootRecords, 3);
  assert.equal(byHost.get('latch.bio')?.records, 0);
  assert.equal(byHost.get('latch.bio')?.rootRecords, 3);
  assert.equal(byHost.get('latch.bio')?.org, 'LatchBio');
  assert.equal(byHost.has('andonlabs.com'), true);
  assert.equal(byHost.has('oldco.ai'), false);
  assert.equal(byHost.has('lab.mit.edu'), false);
  assert.equal(byHost.has('nlp.ox.ac.uk'), false);
  assert.equal(byHost.get('snorkel.ai')?.records, 2);
  assert.equal(byHost.get('snorkel.ai')?.org, 'Snorkel AI');
  assert.equal(byHost.get('valenlabs.com')?.records, 0);
  assert.ok(SEED_SITES.some((s) => s.host === 'pareto.ai'));
  assert.ok(SEED_SITES.some((s) => s.host === 'blog.redwoodresearch.org'));
});

test('siteAttribution promotes pageRank === 2 pages on trusted orgs using rootRecords', () => {
  const promotedRoot = { host: 'latch.bio', org: 'LatchBio', records: 0, rootRecords: 3 };
  assert.deepEqual(siteAttribution(promotedRoot, 'https://latch.bio/benchmarks/cellbench', false, 2), {
    curated: { source: 'LatchBio site', url: 'https://latch.bio/benchmarks/cellbench' },
  });
  // Blog post (rank 1) without explicit launch wording stays a feed
  assert.deepEqual(siteAttribution(promotedRoot, 'https://latch.bio/blog/update', false, 1), {
    feed: 'LatchBio site',
  });
  // Small org (< 3 rootRecords) stays a feed even on rank 2
  const smallOrg = { host: 'newlab.ai', org: 'NewLab', records: 2, rootRecords: 2 };
  assert.deepEqual(siteAttribution(smallOrg, 'https://newlab.ai/benchmarks/foo', false, 2), {
    feed: 'NewLab site',
  });
});

test('siteAttribution trusts a maker with two records for a named launch on a benchmark page', () => {
  // Markov had AutoCAD Bench and SolidWorks Bench when it published "Introducing Clash Royale Bench"
  const markov = { host: 'markovstudios.com', org: 'Markov', records: 2, rootRecords: 2 };
  const url = 'https://www.markovstudios.com/research/clash-royale-bench';
  assert.deepEqual(siteAttribution(markov, url, true, 2), { curated: { source: 'Markov site', url } });
  // a launch in a plain post, or a maker with one record, still waits for a second source
  assert.deepEqual(siteAttribution(markov, 'https://www.markovstudios.com/blog/new-work', true, 1), { feed: 'Markov site' });
  assert.deepEqual(siteAttribution({ ...markov, records: 1, rootRecords: 1 }, url, true, 2), { feed: 'Markov site' });
});

test('a title drops the site name after a single angle quote', () => {
  const html = '<html><head><meta property="og:title" content="Introducing Enterprise Bench › NeoSigma"></head><body><main><p>Today we are introducing Enterprise Bench, a benchmark of 80 agent tasks.</p></main></body></html>';
  const f = pageFinds(html, 'https://neosigma.ai/blog/enterprise-bench');
  assert.equal(f.title, 'Introducing Enterprise Bench');
  assert.ok(f.names.every((n) => !/NeoSigma/.test(n)));
});

test('a heading that runs into the next paragraph does not add its first word to the name', () => {
  const html = '<html><head><title>AutoCAD Bench: a benchmark for CAD agents</title></head><body><main><h1>Introducing AutoCAD Bench</h1><p>A 50-task benchmark for evaluating whether AI models can complete precise AutoCAD work.</p></main></body></html>';
  assert.deepEqual(pageFinds(html, 'https://www.markovstudios.com/research/autocad-bench').names, ['AutoCAD Bench']);
});

test('readingOrder keeps makers with three records first and starts the rest at a new place each run', () => {
  const site = (host: string, rootRecords: number) => ({ host, org: host, records: rootRecords, rootRecords });
  const list = [site('a', 9), site('b', 3), ...Array.from({ length: 8 }, (_, i) => site(`t${i}`, i < 4 ? 2 : 1))];
  const hosts = (run: number) => readingOrder(list, run).map((s) => s.host);
  assert.deepEqual(hosts(0), ['a', 'b', 't0', 't1', 't2', 't3', 't4', 't5', 't6', 't7']);
  assert.deepEqual(hosts(1), ['a', 'b', 't2', 't3', 't4', 't5', 't6', 't7', 't0', 't1']);
  assert.deepEqual(hosts(3), ['a', 'b', 't6', 't7', 't0', 't1', 't2', 't3', 't4', 't5']);
  assert.deepEqual(hosts(4), hosts(0));
  // every site is in every order, and each of the rest comes first in the tail on some run
  for (const run of [0, 1, 2, 3]) assert.equal(new Set(hosts(run)).size, list.length);
  assert.equal(new Set([0, 1, 2, 3].map((run) => hosts(run)[2])).size, 4);
});

test('openedKey changes when a page gets a new date', () => {
  const url = 'https://neosigma.ai/blog/auditing-coworkerbench';
  assert.equal(openedKey({ url, date: '2026-12-10' }), openedKey({ url, date: '2026-12-10' }));
  assert.notEqual(openedKey({ url, date: '2026-12-10' }), openedKey({ url, date: '2026-12-11' }));
  assert.notEqual(openedKey({ url }), openedKey({ url: `${url}/` }));
});

test('selectFreshEntries filters non-English locales and /docs/ before MAX_PAGES and rejects fake build dates on large sitemaps', () => {
  const robots = parseRobots('User-agent: *\nAllow: /');
  // 21,000 localized + docs pages plus 50 real English pages all stamped with today's build date
  const raw = [
    ...Array.from({ length: 15_000 }, (_, i) => ({ url: `https://cursor.com/ja/blog/post-${i}`, date: '2026-12-03' })),
    ...Array.from({ length: 6_000 }, (_, i) => ({ url: `https://cursor.com/docs/page-${i}`, date: '2026-12-03' })),
    ...Array.from({ length: 40 }, (_, i) => ({ url: `https://cursor.com/blog/post-${i}`, date: '2026-12-03' })),
    { url: 'https://cursor.com/benchmarks/cursorbench-5', date: '2026-12-03' },
  ];
  // First run: fake build dates detected -> records baseline instead of dumping all 41 pages
  const first = selectFreshEntries(raw, 'cursor.com', robots, '2026-11-30');
  assert.equal(first.entries.length, 41);
  assert.equal(first.mode, 'list, first baseline');
  assert.equal(first.fresh.length, 0);
  assert.equal(first.isBaseline, true);

  // Second run with one new page added: only the new page surfaces
  const nextRaw = [...raw, { url: 'https://cursor.com/benchmarks/cursorbench-6', date: '2026-12-03' }];
  const second = selectFreshEntries(nextRaw, 'cursor.com', robots, '2026-11-30', first.ids);
  assert.equal(second.mode, 'list');
  assert.deepEqual(
    second.fresh.map((e) => e.url),
    ['https://cursor.com/benchmarks/cursorbench-6'],
  );

  // Large sitemap (> 20k English pages) where ALL pages have today's build date must NOT force trustDates
  const hugeFake = Array.from({ length: 20_500 }, (_, i) => ({ url: `https://huge.ai/product/item-${i}`, date: '2026-12-03' }));
  const hugeRes = selectFreshEntries(hugeFake, 'huge.ai', robots, '2026-11-30');
  assert.equal(hugeRes.mode, 'too many undated pages');
  assert.equal(hugeRes.fresh.length, 0);
});

test('skip glossary entries and degree listings only on the reviewed sites', () => {
  assert.equal(pageRank('https://www.braintrust.dev/encyclopedia/benchmark'), 0);
  assert.equal(pageRank('https://braintrust.dev/encyclopedia/eval-leakage?source=feed'), 0);
  assert.equal(pageRank('https://www.unipd.it/corsi-di-laurea/italian-medieval-and-renaissance-studies'), 0);
  assert.equal(pageRank('https://www.unipd.it/en/corsi-di-laurea/italian-medieval-and-renaissance-studies'), 0);
  assert.ok(pageRank('https://www.braintrust.dev/evals/bash-agent-evals') > 0);
  assert.ok(pageRank('https://www.unipd.it/en/news/benchmark-release') > 0);
  assert.ok(pageRank('https://example.org/encyclopedia/benchmark') > 0);
  assert.ok(pageRank('https://example.org/corsi-di-laurea/new-benchmark') > 0);
});

test('community templates and model profiles cannot displace actual benchmark pages', () => {
  assert.equal(pageRank('https://21st.dev/@8b/templates/free-html-gym'), 0);
  assert.equal(pageRank('https://www.21st.dev/@studio/components/score-leaderboard?x=1'), 0);
  assert.equal(pageRank('https://21st.dev/benchmarks/copy/method'), 2);
  assert.equal(pageRank('https://atlas.village.dev/models/vending-bench-human-baseline'), 0);
  assert.equal(pageRank('https://atlas.village.dev/benchmarks/anpaure-pretraining-index'), 2);
  assert.equal(pageRank('https://example.org/models/sim-gym'), 2);
});

test('note.com only credits the exact cataloged account with its own record count', () => {
  const url = 'https://note.com/first/n/n123';
  const registry = [
    { org: 'First', links: { site: url, blog: url } },
    { org: 'Second', links: { site: 'https://note.com/second/n/n111' } },
    { org: 'Second', links: { site: 'https://note.com/second/n/n222' } },
  ];
  const [site] = buildCatalogSites(registry, 2, { seeds: [] });
  assert.deepEqual(siteForPage(site, 'https://note.com/first/n/n456'), { host: 'note.com', org: 'First', records: 1 });
  assert.equal(siteForPage(site, 'https://note.com/second/n/n333')?.records, 2);
  assert.equal(siteForPage(site, 'https://note.com/first2/n/n123'), undefined);
  assert.equal(siteForPage(site, 'https://other.note.com/first/n/n123'), undefined);
  assert.equal(siteForPage(site, 'bad'), undefined);
  assert.equal(pageRank(url), 1);
});

test('a Village leaderboard keeps its complete track and gets no maker credit', () => {
  const url = 'https://atlas.village.dev/benchmarks/legal-benchmarks-contract-workflows';
  const [site] = buildCatalogSites([{ org: 'A prior maker', links: { site: url } }], 1, { seeds: [] });
  assert.equal(site.org, '');
  assert.deepEqual(siteAttribution({ ...site, records: 8, rootRecords: 8 }, url, true, 2), { feed: 'Village LLM Atlas' });
  assert.deepEqual(pageFinds('<title>Legal Benchmarks: Contract Workflows leaderboard</title>', url).names, ['Legal Benchmarks: Contract Workflows']);
  assert.deepEqual(pageFinds('<title>Introducing ScoreBench v2 leaderboard — Village LLM Atlas</title>', url).names, ['ScoreBench v2']);
});

test('a Speko single-model result needs both the detail path and the result description to be skipped', () => {
  const path = 'https://speko.com/benchmarks/stt';
  const title = '<title>Example STT Benchmark | Speko</title>';
  const meta = '<meta name="description" content="Example on the public Speko Speech-to-Text benchmark: word error rate and latency.">';
  assert.deepEqual(pageFinds(title + meta, path + '/example').names, []);
  assert.deepEqual(pageFinds(title + meta, path).names, ['Example STT Benchmark']);
  assert.deepEqual(pageFinds(title, path + '/example').names, ['Example STT Benchmark']);
  assert.deepEqual(pageFinds('<title>Introducing Example STT Benchmark</title>' + meta, path + '/example').names, ['Example STT Benchmark']);
});

test('methodology, a benchmark chooser and AgenticRL-Bench checkpoint pages leave the discovery budget for launches', () => {
  const epoch = 'https://epoch.ai/data/benchmark-reviews-documentation/methodology';
  const guide = 'https://agent-compass.mintlify.app/en/user_guide/modules/benchmarks/';
  const origin = 'https://agenticrl-bench.env-lab.ai';
  for (const url of [epoch, epoch + '/v1.0', epoch + '/v1.1/?from=menu', guide + 'overview',
    origin + '/tasks/evaluation-checkpoint_selection-sql-eval-audit-release',
    origin + '/tasks/evaluation-checkpoint_selection-terminal-suite-audit']) assert.equal(pageRank(url), 0, url);
  for (const url of ['https://epoch.ai/benchmarks/arc-agi-3/review', 'https://epoch.ai/benchmarks/epoch-bench',
    guide + 'swebench-pro-verified', origin + '/leaderboard', origin + '/blog/agentic-rl-bench',
    origin + '/tasks/new-benchmark-release', 'https://elsewhere.example/data/benchmark-reviews-documentation/methodology/v1.0',
    'https://other.example/tasks/evaluation-checkpoint_selection-terminal-suite-audit']) assert.ok(pageRank(url) > 0, url);
});

test('FAR.AI’s study keeps its audit text without relaunching the benchmark', () => {
  const title = 'The Missing Link Between Evaluation Awareness and Behavior';
  const url = 'https://www.far.ai/blog/missing-link-evaluation-awareness-behavior';
  const html = '<title>' + title + ' | FAR.AI</title><main>We compare 17 models on ImpossibleBench.</main>';
  const study = pageFinds(html, url);
  assert.deepEqual(study.names, []);
  assert.equal(study.title, title);
  assert.match(study.text, /ImpossibleBench/);
  assert.deepEqual(pageFinds('<title>FieldBench | FAR.AI</title><main>Introducing FieldBench</main>', url).names, ['FieldBench']);
});

test('review directories, localized copies and developer guides leave room for original releases', () => {
  for (const url of [
    'https://epoch.ai/benchmarks/reviews?x=1', 'https://www.dualentry.com/benchmarks/',
    'https://www.convex.dev/components/convex-evalbench',
    'https://www.convex.dev/typescript/advanced/type-operators-manipulation/typescript-index-signature',
    'https://dubovskylabs.com/sk/baa-benchmark/', 'https://dubovskylabs.com/sk/gta-benchmark/index.html',
  ]) assert.equal(pageRank(url), 0, url);
  for (const url of [
    'https://epoch.ai/benchmarks/reviews/arc-agi', 'https://www.dualentry.com/benchmark',
    'https://www.convex.dev/llm-leaderboard', 'https://dubovskylabs.com/gta-benchmark/',
    'https://dubovskylabs.com/sk/new-benchmark/', 'https://other.example/benchmarks/reviews',
  ]) assert.ok(pageRank(url) > 0, url);
});

test('reviewed result articles leave audit evidence and allow other launches', () => {
  const reviewed = [
    ["https://ai.g2.com/build-notes/elevenlabs-tops-g2-s-cx-ai-agent-leaderboard", "ElevenLabs Tops G2's CX AI Agent Leaderboard"],
    ["https://www.glean.com/blog/2025-search-tool-benchmark-key-metrics-to-evaluate-accuracy-and-speed", "Enterprise search tool benchmark: metrics and test datasets"],
    ["https://deepgram.com/blog/speech-to-text-benchmarks", "Speech-to-text API benchmarks: Accuracy, speed, and cost compared"],
    ["https://www.dualentry.com/blog/qwen4-max-falls-short-of-top-accounting-ai-rankings", "Qwen4-Max Falls Short of Top Accounting AI Rankings"],
  ];
  const copy = 'We evaluated the benchmark on 100 tasks. This audit found a scoring error.';
  for (const [url, title] of reviewed) {
    const page = '<title>' + title + '</title><main>' + copy + '</main>';
    const article = pageFinds(page, url + '/?utm_source=feed');
    assert.deepEqual(article.names, []);
    assert.equal(article.introduced, false);
    assert.equal(article.title, title);
    assert.ok(article.text.includes('scoring error'));
    const launch = '<title>NewSpeechBench</title><main>Today we are releasing NewSpeechBench, a benchmark of audio models.</main>';
    assert.deepEqual(pageFinds(launch, url).names, ['NewSpeechBench']);
  }
  const guide = '<title>' + reviewed[2][1] + ' | Deepgram</title><main>' + copy + '</main>';
  assert.deepEqual(pageFinds(guide, reviewed[2][0]).names, []);
  assert.ok(pageFinds(guide, reviewed[2][0] + '-new').names.length);
  assert.ok(pageFinds(guide, reviewed[2][0].replace('deepgram.com', 'example.org')).names.length);
});

test('Vals community boards survive build dates and the first scan without admitting old profiles', () => {
  const url = 'https://www.vals.ai/community/flight_plans';
  const day = '2026-01-02';
  const robots = parseRobots('User-agent: *\nDisallow: /community/hidden');
  const recent = { url, date: day };
  const models = Array.from({ length: 40 }, (_, i) => ({ url: 'https://www.vals.ai/models/model-' + i, date: day }));
  const entries = [...models, recent, { url: url + '_old', date: '2025-01-01' }, { url: 'https://www.vals.ai/community/hidden', date: day }];
  const first = selectFreshEntries(entries, 'vals.ai', robots, day);
  assert.deepEqual(first.fresh, [recent]);
  assert.deepEqual(selectFreshEntries(entries, 'vals.ai', robots, day, first.ids).fresh, [recent]);
  assert.equal(pageRank(url), 2);
  for (const other of [url + '/profile', url + '?draft', url.replace('www.vals.ai', 'elsewhere.test')]) assert.equal(pageRank(other), 0);
  const html = '<meta property="og:url" content="' + url + '"><title>Flight Plans Leaderboard and Methodology | Vals AI</title>' +
    '<main><h1>Flight Plans</h1><th>Systems (<span>5</span>)</th></main>';
  assert.deepEqual(pageFinds(html, url).names, ['Flight Plans']);
  for (const bad of [html.replace(url, url + '_other'), html.replace('5', '4'), html.replace('h1', 'h2'), html.replace('Methodology', 'Directory'), html.replaceAll('th>', 'p>')])
    assert.deepEqual(pageFinds(bad, url).names, []);
});
