// Tests for reading launches from newsletter posts: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ainews, ainewsLink, epochSubstack, launchSite, parseLesswrongPosts, simonWillison } from './newsletters.ts';
import type { Find } from './core.ts';
import { storyBenchmarks } from './text.ts';

test('AINews links a benchmark in a mixed launch to the citation following its own mention', async () => {
  const body = '<li><p><b>Model 1.2 &amp; ExampleBench:</b> A new score on TestBench ' +
    '<a href="https://x.com/a/status/1">@a</a>, and a cost report <a href="https://example.com/other">here</a>. ' +
    'On the new <b>ExampleBench</b>, Model 1.2 scored 48% <a href="https://x.com/maker/status/2">@maker</a>, ' +
    '<a href="https://x.com/maker/status/3">details</a>.</p></li>';
  const finds: Find[] = [];
  const xml = '<item><pubDate>' + new Date().toUTCString() + '</pubDate><link>https://example.org/news</link>' +
    '<content:encoded><![CDATA[' + body + ']]></content:encoded></item>';
  await ainews({ read() {}, text: async () => xml, add: c => { finds.push(c); } });
  assert.deepEqual(finds.map(c => [c.name, c.url]), [['ExampleBench', 'https://x.com/maker/status/2']]);
});

test('AINews keeps single citations, matches linked names and avoids guessing between claims', () => {
  const issue = 'https://example.org/news';
  const a = '<a href="https://a.org/?p=1&amp;utm_source=feed">report</a>';
  const b = '<a href="https://b.org/">notes</a>';
  const title = '<b>AlphaBench and BetaBench:</b> ';
  assert.equal(ainewsLink(title + a, 'AlphaBench', issue), 'https://a.org/?p=1');
  assert.equal(ainewsLink(title + a + b, 'BetaBench', issue), issue);
  assert.equal(ainewsLink(title + a + b.replace('notes', '<em>BetaBench</em>'), 'BetaBench', issue), 'https://b.org/');
  assert.equal(ainewsLink(title + 'BetaBench improved. Other work ' + a + b, 'BetaBench', issue), issue);
  assert.equal(ainewsLink(title + 'AlphaBench and BetaBench ' + a + b, 'BetaBench', issue), issue);
  assert.equal(ainewsLink(title + 'AlphaBench ' + a + ' and BetaBench ' + b, 'BetaBench', issue), 'https://b.org/');
  assert.equal(ainewsLink(title + 'No links', 'AlphaBench', issue), issue);
});

test('a topic with a short alias does not suppress benchmark names in the body', async () => {
  const html = '<li><b>Video and OCR:</b> The new ExampleBench results <a href="https://a.org/">here</a>.</li>';
  const xml = '<item><pubDate>' + new Date().toUTCString() + '</pubDate><description><![CDATA[' + html + ']]></description></item>';
  const found: string[] = [];
  await ainews({ read() {}, text: async () => xml, add: c => { found.push(c.name); } });
  assert.deepEqual(found, ['ExampleBench']);
});

test('a launch post that names its benchmark only by the site it links', () => {
  // Dwarkesh Patel's post of 2026-11-05 never writes "Clocktower Bench"
  const html = '<a href="https://github.com/dwarkeshsp/clocktower">use my code</a> <a href="https://play.clocktowerbench.com">I built a website</a>';
  assert.deepEqual(launchSite(html, 'The benchmark where AIs have to lie to win'), { name: 'Clocktower Bench', url: 'https://clocktowerbench.com/' });
});

test('a post whose title is not about a benchmark launches nothing', () => {
  assert.equal(launchSite('<a href="https://clocktowerbench.com/">x</a>', 'What Robert Caro learned about power'), undefined);
});

test('Import AI stories name benchmarks whose names have no benchmark word', () => {
  // Import AI 484 (2026-12-07): the name is only in the story text and the "Read more" link title
  const higgs =
    '<p><strong>New benchmark tests voice cloning in 110 languages:<br /></strong><em>…Phisher’s paradise…<br /></em>How well can AI systems clone voices? That’s the question startup BosonAI is asking with Higgs-Multilingual, an open source text-to-speech benchmark.</p>' +
    '<p><strong>Testing:</strong> To test out the models, each system gets a short recording.</p>' +
    '<p><strong>Read more:</strong> <a href="https://www.boson.ai/blog/higgs-multilingual">Higgs-Multilingual: an open TTS benchmark for zero-shot voice cloning in 110 languages (BosonAI blog)</a>.</p><p>***</p>';
  // Import AI 483: the story says the researchers built it, and links no paper title with a colon
  const matscope =
    '<p><strong><span>Chinese benchmark shows AI systems struggle to do fully autonomous science experiments:<br /></span></strong><em><span>…The very impressive narrow capabilities…</span></em></p>' +
    '<p>Researchers with Shanghai Jiao Tong University have built MatScope, a series of tests for autonomous materials science.<br /><strong>Read more:</strong> <a href="https://arxiv.org/abs/2611.12014">Benchmarking language models and agents for scientific reasoning in evolving materials science (arXiv)</a>.</p>';
  // an older layout: the headline shares a bold run with the *** rule and names the benchmark itself
  const kilt =
    '<br><br><strong>***<br><br>KILT: 11 data sets, 5 types of test, one big benchmark:<br></strong><em>&#8230;Think your AI system can use its own knowledge? Test it on KILT&#8230;</em><br>Facebook has built a benchmark for knowledge-intensive language tasks, called KILT.';
  // a story about a model, not a benchmark, names nothing
  const model =
    '<p><strong>Yes, AI models can now semi-autonomously start a popular Hugging Face profile:<br /></strong><em>…Towards a sustainably independent superintelligence…<br /></em>A group of European researchers recently released Atlas, a model that scores well on several tests.</p>';
  assert.deepEqual(storyBenchmarks(higgs), [{ name: 'Higgs-Multilingual', url: 'https://www.boson.ai/blog/higgs-multilingual' }]);
  assert.deepEqual(storyBenchmarks(matscope).map((m) => m.name), ['MatScope']);
  assert.deepEqual(storyBenchmarks(kilt).map((m) => m.name), ['KILT']);
  assert.deepEqual(storyBenchmarks(model), []);
});

test('parseLesswrongPosts filters by date and karma and deduplicates by id', () => {
  const parsed = parseLesswrongPosts(
    [
      { _id: 'a1', title: 'Introducing SabotageBench', pageUrl: 'https://www.lesswrong.com/posts/a1', postedAt: '2026-12-09T10:00:00Z', baseScore: 45, contents: { html: '<p>Hi</p>' } },
      { _id: 'a1', title: 'Introducing SabotageBench', pageUrl: 'https://www.lesswrong.com/posts/a1', postedAt: '2026-12-09T10:00:00Z', baseScore: 45 },
      { _id: 'a2', title: 'Low karma', pageUrl: 'https://www.lesswrong.com/posts/a2', postedAt: '2026-12-09T10:00:00Z', baseScore: 5 },
      { _id: 'a3', title: 'Old post', pageUrl: 'https://www.lesswrong.com/posts/a3', postedAt: '2026-01-01T10:00:00Z', baseScore: 99 },
    ],
    '2026-12-07',
    20,
  );
  assert.deepEqual(parsed.map((p) => p.id), ['a1']);
});

test('a link blog post counts when its title is a benchmark name or its text is about one', async () => {
  const entry = (title: string, html: string, n: number) => `<entry><title>${title}</title><link href="https://simonwillison.net/2026/Dec/2${n}/p/" rel="alternate"/><published>${new Date().toISOString()}</published><summary type="html">${html.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</summary></entry>`;
  const xml = `<feed>${entry('CompileBench: Can AI Compile 22-year-old Code?', '<p>Nice.</p>', 1)}${entry('Notes on a model', '<p>It tops a leaderboard.</p>', 2)}${entry('A walk', '<p>Pelicans.</p>', 3)}</feed>`;
  const added: string[] = [];
  let read = 0;
  await simonWillison({ text: async () => xml, read: (n = 1) => { read += n; }, add: (c: { name?: string }) => { added.push(c.name!); } } as never);
  assert.equal(read, 2);
  assert.deepEqual(added, ['CompileBench']);
});

test("Epoch AI's posts come from its own feed, not from Substack, which refuses GitHub's computers", async () => {
  let asked = '';
  await epochSubstack({ text: async (u: string) => { asked = u; return '<feed></feed>'; }, read() {}, add() {} } as never);
  assert.equal(asked, 'https://epoch.ai/atom.xml');
});
