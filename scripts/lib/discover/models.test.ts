// Tests for the model discovery helpers: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ainewsModels, boardNames, modelMentions, modelNames, newsLabelOnly, isRepack, derivedFrom, onlyRepacks, otherFamily, hfLabs, hfTrending, modelKey, modelScore, launchedModel, launchedModels, dateName, pageTitles, postsOf, labSites, LAB_SITES, SITE_RULES, type ModelFind, type ModelReader } from './models.ts';

test("a lab's launch post names its model", () => {
  const lead = 'Today we are introducing our second model generation with Inkling 2 Small. It is a Mixture-of-Experts model with 594B total parameters.';
  assert.equal(launchedModel('Introducing Inkling 2 Small', lead), 'Inkling 2 Small');
  assert.equal(launchedModel('Inkling: Our Open-Weights Model', 'Inkling is our first open-weights model.'), 'Inkling');
  assert.equal(launchedModel('Introducing SWE-2 Flash | Cognition', 'SWE-2 Flash is a coding model.'), 'SWE-2 Flash');
  // a title with no model word, when the lead calls the name a model
  assert.equal(launchedModel('CellGemma: Predicting cell responses to treatments', "Today we're releasing CellGemma, our open foundation model for cell biology."), 'CellGemma');
  // two models in one title: the first
  assert.equal(launchedModel('Introducing Gemini 4 Live & Gemini 4 Live Translate', 'Gemini 4 Live is our real-time voice model.'), 'Gemini 4 Live');
  // a product or a research post is not a model launch
  assert.equal(launchedModel('One Year of Tinker: Turning Your Expertise into Custom Models', 'Tinker turned one this month.'), undefined);
  assert.equal(launchedModel('Announcing Safety Research Grants', 'We fund research on model safety.'), undefined);
  assert.equal(launchedModel('Antigravity: Our agentic development platform', 'Antigravity, our agentic development platform, runs on Gemini models.'), undefined);
});

test('a news index page gives each post with its title and date', () => {
  const html =
    '<ol><li><a class="post-item-link" href="/news/inkling-2-small/"><div><h2 class="post-title">Introducing Inkling 2 Small</h2></div><time datetime="2026-11-05">Nov 5, 2026</time></a></li>' +
    '<li><a href="/join/">Join us</a></li></ol>';
  assert.deepEqual(postsOf({ lab: 'Thinking Machines', list: 'https://thinkingmachines.ai/news/', kind: 'index', path: /^\/news\/[\w-]+\/$/ }, html), [
    { url: 'https://thinkingmachines.ai/news/inkling-2-small/', title: 'Introducing Inkling 2 Small', date: '2026-11-05' },
  ]);
});

test('a launch sentence gives the model name and its maker', () => {
  assert.deepEqual(modelMentions('Google DeepMind introduced Genie 4, its most realistic world model yet.'), [{ name: 'Genie 4', org: 'Google DeepMind' }]);
  assert.deepEqual(modelMentions("Reflection's Beam 1.0 has 500B total parameters, released today as open weights."), [{ name: 'Beam 1.0', org: 'Reflection' }]);
  assert.deepEqual(modelNames('Today we are releasing Ripple-65B Preview, an open-weight model.'), ['Ripple-65B Preview']);
  assert.deepEqual(modelNames('Cognition launched SWE-2 Flash, a coding model at one-fifth the price.'), ['SWE-2 Flash']);
});

test('rumors, labels, copies and benchmarks are not models', () => {
  assert.deepEqual(modelNames('Upcoming model rumors (unconfirmed): GPT-6.2 Astra is reportedly launching soon.'), []);
  assert.deepEqual(modelNames('They released BF16, FP8 and GPTQ-Int4 weights under Apache-2.0, a 1T-total A52B model.'), []);
  assert.deepEqual(modelNames('The team released Heretic 2.0 weights for the model.'), []);
  assert.deepEqual(modelNames('The lab released SWE-Bench Pro v2 to test models.'), []);
  // no launch wording, or no model word
  assert.deepEqual(modelNames('Kimi K3.1 Pro tops the chart.'), []);
});

test('repackaged copies and other accounts’ fine-tunes are skipped', () => {
  assert.ok(isRepack('unsloth/DeepSeek-V4.1-Flash-1017-GGUF'));
  assert.ok(isRepack('OBLITERATUS/DeepSeek-V4.1-Flash-1017-obliterated'));
  assert.ok(isRepack('ricursiveAI/Ripple-65B-Preview-NVFP4'));
  assert.ok(!isRepack('ricursiveAI/Ripple-65B-Preview'));
  assert.equal(derivedFrom(['base_model:finetune:Qwen/Qwen3.8-27B'], 'summerAIO'), 'Qwen/Qwen3.8-27B');
  assert.equal(derivedFrom(['base_model:finetune:Qwen/Qwen3.8-27B-Base'], 'Qwen'), undefined);
  assert.ok(otherFamily('Qwen3.8-27B-Longbook27-v2', 'summerAIO'));
  assert.ok(!otherFamily('Qwen3.8-Flash-Next', 'Qwen'));
});

// INTELLECT-4, Hermes 3 and DSpine have the base_model tags Hugging Face showed on 2026-12-28. The rest are examples.
const HF_REPOS = [
  { id: 'PrimeIntellect/INTELLECT-4', likes: 346, tags: ['base_model:deepseek-ai/DeepSeek-V4-Flash-Base', 'base_model:finetune:deepseek-ai/DeepSeek-V4-Flash-Base'] },
  { id: 'PrimeIntellect/INTELLECT-4-BF16', likes: 40, tags: ['base_model:deepseek-ai/DeepSeek-V4-Flash-Base', 'base_model:finetune:deepseek-ai/DeepSeek-V4-Flash-Base'] },
  { id: 'NousResearch/Hermes-3-Llama-3.1-8B', likes: 563, tags: ['base_model:meta-llama/Llama-3.1-8B', 'base_model:finetune:meta-llama/Llama-3.1-8B'] },
  { id: 'tencent/Qwen3.8-27B-DSpine-b16', likes: 218, tags: ['base_model:Qwen/Qwen3.8-27B', 'base_model:finetune:Qwen/Qwen3.8-27B'] },
  { id: 'nvidia/Example-7B-Tuner', likes: 90, tags: ['base_model:Qwen/Qwen3-8B', 'base_model:adapter:Qwen/Qwen3-8B'] },
  { id: 'summerAIO/Qwen3.8-27B-Longbook', likes: 900, tags: ['base_model:Qwen/Qwen3.8-27B', 'base_model:finetune:Qwen/Qwen3.8-27B'] },
  { id: 'someone/Longbook-27B', likes: 900, tags: ['base_model:Qwen/Qwen3.8-27B', 'base_model:finetune:Qwen/Qwen3.8-27B'] },
].map((m) => ({ ...m, createdAt: new Date().toISOString(), lastModified: new Date().toISOString(), pipeline_tag: 'text-generation' }));
const LAB_ACCOUNTS = ['PrimeIntellect', 'NousResearch', 'tencent', 'nvidia'];
function hfReader(found: string[]): ModelReader {
  return {
    r: { read() {}, note() {}, json: async (url: string) => HF_REPOS.filter((m) => !url.includes('author=') || url.includes(`author=${m.id.split('/')[0]}&`)) },
    from: new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10),
    add: (f: { name: string }) => found.push(f.name),
    labOf: (org?: string) => (org && LAB_ACCOUNTS.includes(org) ? org : undefined),
    hfAccounts: LAB_ACCOUNTS,
    seen: {},
    finds: new Map(),
  } as unknown as ModelReader;
}

test("a lab's model counts when it is post-trained from another lab's base", async () => {
  const fromLabs: string[] = [];
  await hfLabs(hfReader(fromLabs));
  assert.deepEqual([...new Set(fromLabs)], ['INTELLECT-4', 'Hermes-3-Llama-3.1-8B']);
  // the trending list also holds other accounts, whose fine-tunes stay out
  const trending: string[] = [];
  await hfTrending(hfReader(trending));
  assert.deepEqual(trending, ['INTELLECT-4', 'Hermes-3-Llama-3.1-8B']);
  assert.ok(onlyRepacks(['base_model:Qwen/Qwen3-8B', 'base_model:quantized:Qwen/Qwen3-8B']));
  assert.ok(!onlyRepacks(['base_model:Qwen/Qwen3-8B', 'base_model:finetune:Qwen/Qwen3-8B']));
  assert.ok(!onlyRepacks(undefined));
});

test('repo and prose spellings share a key', () => {
  assert.equal(modelKey('ricursiveAI/Ripple-65B-Preview'), modelKey('Ripple-65B Preview'));
});

test('a lab release with a second source outranks a trending repo', () => {
  const f = (o: Partial<ModelFind>): ModelFind => ({ key: 'k', name: 'n', url: '', first: '', last: '', sources: [], score: 0, ...o });
  const lab = f({ lab: 'qwen', params: 180, likes: 6781, sources: [{ source: 'Hugging Face (Qwen)', kind: 'hf-lab', url: '' }, { source: 'Leaderboards (5)', kind: 'boards', url: '' }] });
  const trending = f({ params: 35, sources: [{ source: 'Hugging Face trending (#143)', kind: 'hf-trending', url: '' }] });
  assert.equal(modelScore(lab), 13);
  assert.equal(modelScore(trending), 3);
});

test('a launch post is read from every title it gives, and a joint launch names both models', () => {
  // Google's Gemini Transcribe post (2026-12-10): the headline names no model, the title tag does
  const html = '<html><head><title>Gemini Transcribe 1: Higher-accuracy AI speech-to-text</title><meta property="og:title" content="Accurate, robust transcription for real-world audio"></head><body><h1>Accurate, robust transcription for real-world audio</h1></body></html>';
  const titles = pageTitles(html, 'Accurate, robust transcription for real-world audio');
  assert.deepEqual(titles, ['Accurate, robust transcription for real-world audio', 'Gemini Transcribe 1: Higher-accuracy AI speech-to-text']);
  const lead =
    "Accurate, robust transcription for real-world audio Dec 10, 2026 Gemini Transcribe Live 1 and Gemini Transcribe 1 bring higher-accuracy speech-to-text to real-time voice agents. We're launching Gemini Transcribe Live 1 and Gemini Transcribe 1, our latest speech-to-text models built for real-time streaming and long-form batch audio.";
  assert.deepEqual(launchedModels(titles, lead), ['Gemini Transcribe 1', 'Gemini Transcribe Live 1']);
  // with the headline alone, the first-person opening still gives both
  assert.deepEqual(launchedModels(['Accurate, robust transcription for real-world audio'], lead), ['Gemini Transcribe Live 1', 'Gemini Transcribe 1']);
  // a post that launches nothing stays out, even when it names a model
  assert.deepEqual(launchedModels(['How Mazda and OpenAI are rethinking automotive design with Astra'], 'Mazda designers used the GPT-6.2 Astra model to explore body shapes.'), []);
  assert.deepEqual(launchedModels(['Investing in San Francisco'], "We're announcing loans of up to $100 million to the Housing Accelerator Fund."), []);
});

test('an introduced name with no version counts when the lead calls it a model', () => {
  // Google's Gemini Titanium post (2026-12-16): the headline and the title tag, with the page's opening words
  const titles = ['Advancing frontier cyber defense with Gemini Titanium', 'Introducing Gemini Titanium for frontier cyber defense'];
  const lead =
    'Breadcrumb Home Innovation & AI Models & research Gemini Models Advancing frontier cyber defense with Gemini Titanium Dec 16, 2026 Gemini Titanium is our frontier cybersecurity model with state-of-the-art performance for cyber defense. In this article Introducing Gemini Titanium Using Gemini Titanium at Google and with security researchers Introducing Fairwind Beacon';
  assert.deepEqual(launchedModels(titles, lead), ['Gemini Titanium']);
  assert.equal(launchedModel('Introducing Gemini Titanium for frontier cyber defense', lead), 'Gemini Titanium');
  // a product the lead never calls a model stays out, even on a page that talks about models
  assert.equal(launchedModel('Introducing Fairwind Beacon', 'Fairwind Beacon is our program for security researchers. It gives them early access to models.'), undefined);
  assert.equal(launchedModel('Introducing Muse for Small Business', 'Muse is a personal AI agent that runs on our latest models.'), undefined);
});

test("a feed's own words stand in for a page that refuses scripts", () => {
  // OpenAI's feed item for GPT-6.3 Astra (2026-12-11), with its non-breaking hyphen
  const feed =
    '<rss><channel><item><title><![CDATA[Introducing GPT\u2011' +
    '6.3 Astra]]></title><description><![CDATA[We’re introducing GPT\u2011' +
    '6.3 Astra, our new flagship model for your hardest work.]]></description><link>https://openai.com/index/introducing-gpt-6-3-astra</link><pubDate>Fri, 11 Dec 2026 19:00:00 GMT</pubDate></item></channel></rss>';
  const [post] = postsOf({ lab: 'OpenAI', list: 'https://openai.com/news/rss.xml', kind: 'feed', pages: false }, feed);
  assert.equal(post.url, 'https://openai.com/index/introducing-gpt-6-3-astra');
  assert.equal(post.date, '2026-12-11');
  assert.deepEqual(launchedModels(pageTitles('', post.title), `${post.title}. ${post.summary}`), ['GPT-6.3 Astra']);
});

test("Meta's newsroom feed names both models of a joint launch and none in product news", () => {
  const item = (title: string, link: string, date: string, body: string) =>
    `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate><description><![CDATA[<p>The post <a href="${link}">${title}</a> appeared first on <a href="https://about.fb.com">Meta Newsroom</a>.</p>]]></description><content:encoded><![CDATA[<div><img width="890" height="501" src="https://about.fb.com/wp-content/uploads/2026/12/thumb.gif" alt="" /></div>${body}]]></content:encoded></item>`;
  const feed =
    '<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>' +
    item(
      'Tell Your Story With New Muse Image and Video Features',
      'https://about.fb.com/news/2026/12/introducing-muse-image-2-muse-video-2-new-ai-features/',
      'Wed, 16 Dec 2026 10:00:38 +0000',
      '<p>Today, we’re introducing new ways to create with Muse, powered by Muse Video 2 and Muse Image 2, our most capable models for creating and editing video and images.</p><p>You set the creative direction and Muse works as a creative partner, using advanced tools to help you create and edit.</p>',
    ) +
    item(
      'Muse Is Now Available in India: The World’s First Personal AI Agent Built for Everyone',
      'https://about.fb.com/news/2026/12/muse-is-now-available-in-india-the-worlds-first-personal-ai-agent-built-for-everyone/',
      'Wed, 16 Dec 2026 05:30:12 +0000',
      '<p>Today, we’re launching Muse in India. Muse is a personal AI agent that helps you get things done across WhatsApp, Instagram and Facebook.</p>',
    ) +
    item(
      'Helping Older Adults Stay Safe From Scams',
      'https://about.fb.com/news/2026/12/helping-older-adults-stay-safe-from-scams/',
      'Wed, 09 Dec 2026 14:00:00 +0000',
      '<p>We’re introducing new warnings and AI models that detect scams aimed at older adults.</p>',
    ) +
    '</channel></rss>';
  const site = LAB_SITES.find((s) => s.lab === 'Meta')!;
  assert.equal(site.pages, false);
  const found = postsOf(site, feed).map((p) => launchedModels(pageTitles('', p.title), `${p.title}. ${p.summary}`));
  assert.deepEqual(found, [['Muse Video 2', 'Muse Image 2'], [], []]);
});

test('licenses and versioned AA video boards in release prose leave the actual models', () => {
  assert.deepEqual(modelNames('They released Sky 2, a video model, under OpenMDW 1.1.'), ['Sky 2']);
  assert.deepEqual(modelNames('Open-source Apache 2.0 release of Sakana Code and the Fugu Max v2 multi-model orchestration router.'), ['Fugu Max v2']);
  assert.deepEqual(modelNames('The lab released PixVerse V7, a model ranked on AA-Video-T2V v2.1 and AA-Video-I2V v2.1.'), ['PixVerse V7']);
  assert.deepEqual(modelNames('They released AA-VideoGen v2.1, a video model.'), ['AA-VideoGen v2.1']);
  assert.deepEqual(modelNames('They released OpenMDW-8B, a model.'), ['OpenMDW-8B']);
});

test('only exact phrases backed solely by AINews retire from the existing queue', () => {
  const article = { kind: 'ainews' as const, source: 'AINews', url: 'https://latent.space/news/' };
  const board = { kind: 'boards' as const, source: 'Leaderboard', url: '/benchmarks/some-board/' };
  for (const name of ['Open-source Apache 2.0', 'OpenMDW 1.1', 'AA-Video-T2V v2.1', 'AA-Video-I2V v2.1']) {
    assert.equal(newsLabelOnly({ name, sources: [article] }), true);
    assert.equal(newsLabelOnly({ name, sources: [article, board] }), false);
    assert.equal(newsLabelOnly({ name, sources: [] }), false);
    assert.equal(newsLabelOnly({ name: name + ' Preview', sources: [article] }), false);
  }
  assert.equal(newsLabelOnly({ name: 'AA-Video-I2V v2.2', sources: [article] }), false);
});

// ---- the lab site reader's memory of what it has read ----------------------------------------------------
/** A reader over canned pages. A URL with no page fails like a network error. */
function siteReader(pages: Record<string, string>, seen: Record<string, string[]>) {
  const found: string[] = [];
  const fetched: string[] = [];
  const x = {
    r: {
      text: async (url: string) => {
        fetched.push(url);
        if (pages[url] === undefined) throw new Error('fetch failed');
        return pages[url];
      },
      read() {},
      note() {},
    },
    from: '2026-12-15',
    add: (f: { name: string }) => found.push(f.name),
    known: () => false,
    labOf: () => undefined,
    hfAccounts: [],
    seen,
    finds: new Map(),
    pause: 0,
  } as unknown as ModelReader;
  return { x, found, fetched };
}
const metaItem = (title: string, link: string, date: string, body: string) => `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate><content:encoded><![CDATA[${body}]]></content:encoded></item>`;
const META = 'https://about.fb.com/news/feed/';
const REFLECTION = 'https://reflection.ai/sitemap.xml';

test('a program announcement must explicitly name the model it offers', () => {
  const title = ['Introducing OpenAI Voyager'];
  const lead = 'The first model we’re making available through Voyager is GPT-Ada .';
  assert.deepEqual(launchedModels(title, lead), ['GPT-Ada']);
  assert.deepEqual(launchedModels(title, lead.replace('GPT-Ada', 'GPT‑Iris')), ['GPT-Iris']);
  for (const alternative of ['Ada', 'GPT-3 Ada', 'text-embedding-ada-002', 'GPT-Ada-2', 'GPT-Ada Mini'])
    assert.deepEqual(launchedModels(title, lead.replace('GPT-Ada', alternative)), []);
  assert.deepEqual(launchedModels(title, lead.replace('Voyager', 'Another')), []);
  assert.deepEqual(launchedModels(title, 'OpenAI Voyager gives early access to new models.'), []);
});

test('OpenAI feed can corroborate an unnumbered GPT name without reading article pages', async () => {
  const url = 'https://openai.com/news/rss.xml';
  const article = 'https://openai.com/index/gpt-ada-physics';
  const game = 'https://openai.com/index/next-generation-game-development';
  const day = 'Mon, 21 Dec 2026 06:00:00 GMT';
  const item = (link: string, title: string, lead: string) =>
    `<item><title>${title}</title><description><![CDATA[<p>${lead}</p>]]></description><link>${link}</link><pubDate>${day}</pubDate></item>`;
  const program = item('https://openai.com/index/voyager', 'Introducing OpenAI Voyager', 'OpenAI Voyager is a new program giving companies early access.');
  const physics = item(article, 'GPT-Ada helps physicists make progress', 'In two preprints, physicists describe how GPT-Ada helped them model an accelerating universe.');
  const games = item(game, 'The next generation of game development', 'OpenAI used GPT-Ada to build two games in two weeks.');
  const scan = async (body: string, seen: Record<string, string[]> = {}) => {
    const reader = siteReader({ [url]: '<rss><channel>' + program + body + '</channel></rss>' }, seen);
    const add = reader.x.add;
    reader.x.add = (f, s) => {
      assert.equal(s.published, '2026-12-21');
      add(f, s);
    };
    await labSites(reader.x);
    assert.deepEqual(reader.fetched.filter(u => u.startsWith('https://openai.com/')), [url]);
    return reader.found;
  };
  const seen = { ['site:' + url]: [article, game], ['rules:' + url]: [SITE_RULES] };
  assert.deepEqual(await scan(physics + games, seen), ['GPT-Ada']);
  assert.deepEqual(await scan(physics + games, seen), []);
  assert.deepEqual(await scan((games + physics).replaceAll('GPT-Ada', 'GPT‑Iris')), ['GPT-Iris']);
  assert.deepEqual(await scan(physics + physics + games.replace('used', 'uses')), ['GPT-Ada']);
  assert.deepEqual(await scan(physics + games.replace('two games', 'two upcoming games')), []);
  assert.deepEqual(await scan(physics + games.replace('GPT-Ada', 'GPT-Ada Mini')), []);
  for (const first of [physics, games]) {
    const split = {};
    assert.deepEqual(await scan(first, split), []);
    assert.deepEqual(await scan(physics + games, split), ['GPT-Ada']);
    assert.deepEqual(await scan(physics + games, split), []);
  }
  for (const changed of [physics, games, physics + games.replace(game, article), physics + games.replace('21 Dec', '20 Dec'),
    physics + games.replace(game, article + '/'), physics + games.replace('openai.com', 'other.example'),
    physics + games.replace('GPT-Ada', 'GPT-Ada-2'), physics.replace('how GPT-Ada', 'how Ada') + games,
    physics.replace('helps', 'reportedly helps') + games, (physics + games).replaceAll('GPT-Ada', 'Ada')])
    assert.deepEqual(await scan(changed), []);
  for (const legacy of ['Ada', 'GPT-3 Ada', 'text-embedding-ada-002']) assert.notEqual(modelKey(legacy), modelKey('GPT-Ada'));
});

test('only publication dates can renew review after an earlier model mention', async () => {
  const rss = 'https://openai.com/news/rss.xml';
  const link = 'https://openai.com/index/release';
  const date = 'Mon, 21 Dec 2026 06:00:00 GMT';
  const feed = metaItem('Introducing Stream 3', link, date, 'Stream 3 is a new model.');
  for (const field of ['pubDate', 'published', 'updated', 'dc:date']) {
    const reader = siteReader({ [rss]: '<rss>' + feed.replaceAll('pubDate', field) + '</rss>' }, {});
    const dates: (string | undefined)[] = [];
    reader.x.add = (f, s) => {
      assert.equal(f.name, 'Stream 3');
      assert.equal(f.created, '2026-12-21');
      dates.push(s.published);
    };
    await labSites(reader.x);
    assert.deepEqual(dates, [field === 'pubDate' || field === 'published' ? '2026-12-21' : undefined]);
  }
});

test('after a change of rules the site reader reads the last two weeks once more', async () => {
  const launch = 'https://about.fb.com/news/2026/12/introducing-muse-image-2-muse-video-2-new-ai-features/';
  const old = 'https://about.fb.com/news/2026/11/an-older-model-post/';
  const feed =
    '<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>' +
    metaItem('Tell Your Story With New Muse Image and Video Features', launch, 'Wed, 09 Dec 2026 10:00:38 +0000', '<p>Today, we’re introducing new ways to create with Muse, powered by Muse Video 2 and Muse Image 2, our most capable models for creating and editing video and images.</p>') +
    metaItem('Introducing Muse Audio 1', old, 'Mon, 02 Nov 2026 10:00:00 +0000', '<p>Muse Audio 1 is our new model for speech.</p>') +
    '</channel></rss>';
  // both posts were read under the old rules, which named neither model
  const seen: Record<string, string[]> = { [`site:${META}`]: [launch, old] };
  const first = siteReader({ [META]: feed }, seen);
  await labSites(first.x);
  // the post from six days before the window is read again, and the one from November stays read
  assert.deepEqual(first.found, ['Muse Video 2', 'Muse Image 2']);
  assert.deepEqual(seen[`rules:${META}`], [SITE_RULES]);
  assert.deepEqual(seen[`site:${META}`], [launch, old]);
  const second = siteReader({ [META]: feed }, seen);
  await labSites(second.x);
  assert.deepEqual(second.found, []);
});

test('a post page that fails stays due, and so does a post past the cap of six', async () => {
  const post = (n: number, date: string) => `<url><loc>https://reflection.ai/blog/post-${n}</loc><lastmod>${date}</lastmod></url>`;
  const page = '<html><head><title>Introducing Asimov 2 Mini</title></head><body><main><h1>Introducing Asimov 2 Mini</h1><p>Asimov 2 Mini is our new open-weights model.</p></main></body></html>';
  const url = (n: number) => `https://reflection.ai/blog/post-${n}`;
  const sitemap = `<urlset>${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => post(n, '2026-12-16')).join('')}${post(9, '2026-11-01')}</urlset>`;
  const key = `site:${REFLECTION}`;
  // an earlier run read nothing but an older page, so all nine posts are new. Post 1 fails in the first run.
  const seen: Record<string, string[]> = { [key]: ['https://reflection.ai/blog/older'], [`rules:${REFLECTION}`]: [SITE_RULES] };
  const pages: Record<string, string> = { [REFLECTION]: sitemap };
  for (const n of [2, 3, 4, 5, 6]) pages[url(n)] = '<html><main><p>Company news.</p></main></html>';
  const first = siteReader(pages, seen);
  await labSites(first.x);
  assert.deepEqual(first.fetched.filter((u) => u.startsWith('https://reflection.ai/blog/')), [1, 2, 3, 4, 5, 6].map(url));
  assert.deepEqual(first.found, []);
  // post 1 failed inside the window, and posts 7, 8 and 9 were past the cap: all four are still due
  assert.deepEqual(seen[key], [2, 3, 4, 5, 6].map(url));
  pages[url(1)] = page;
  pages[url(7)] = pages[url(8)] = '<html><main><p>Company news.</p></main></html>';
  const second = siteReader(pages, seen);
  await labSites(second.x);
  assert.deepEqual(second.fetched.filter((u) => u.startsWith('https://reflection.ai/blog/')), [1, 7, 8, 9].map(url));
  assert.deepEqual(second.found, ['Asimov 2 Mini']);
  // post 9 failed too, and its date is before the window, so the reader does not try it again
  assert.deepEqual(seen[key], [1, 2, 3, 4, 5, 6, 7, 8, 9].map(url));
});

test('a date beside a title is not a model name', () => {
  // the three names a second read of December's posts gave on 2026-12-18
  for (const name of ['Reflection October 16', 'December 11', 'CLI 2026.09.11 Fusion']) assert.equal(dateName(name), true, name);
  for (const name of ['Gemini Titanium', 'DeepSeek V4.1 Flash 1214', 'Mistral 5 Flash', 'May 2', 'gpt-4o-2024-08-06']) assert.equal(dateName(name), false, name);
  const lead = 'Introducing Fusion in Devin Desktop & CLI 2026.09.11 Fusion is the most efficient frontier harness for Opus, Fable and GPT models. It routes each step to the model that fits it.';
  assert.deepEqual(launchedModels(['Introducing Fusion in Devin Desktop & CLI | Cognition'], lead), []);
});

test('AINews headline verbs leave room for the full model name and keep the launch checks', async () => {
  const articles = [
    '@AIatMeta: Releases Muse Glimmer 1.5, a 30B Apache 2.0 dense model.',
    'Launches Aurora Realtime Voice 1.0, a speech model.',
    'Google DeepMind Introduces Genie 4, its new world model.',
    'Announces Apache 2.0 licensing for its models.',
    'Unveils SWE-Bench Pro v2 to test models.',
    'Rumor: Releases Sky 3, a video model.',
    'Meta launched the Muse Realtime Voice API.',
  ];
  const xml = `<item><pubDate>Sat, 19 Dec 2026 00:00:00 GMT</pubDate><content:encoded><![CDATA[${articles.map((t) => `<li>${t}</li>`).join('')}]]></content:encoded></item>`;
  const { x, found } = siteReader({ 'https://latent.space/feeds/news.xml': xml }, {});
  await ainewsModels(x);
  assert.deepEqual(found, ['Muse Glimmer 1.5', 'Aurora Realtime Voice 1.0', 'Genie 4']);
});

test('a stale AINews launch verb retires only when the corrected name is cataloged', () => {
  const news = { kind: 'ainews' as const, source: 'AINews', url: '' };
  const board = { kind: 'boards' as const, source: 'Leaderboard', url: '' };
  const name = 'Releases Muse Glimmer 1.5';
  const known = (n: string) => n === 'Muse Glimmer 1.5';
  assert.ok(newsLabelOnly({ name, sources: [news] }, known));
  assert.ok(!newsLabelOnly({ name, sources: [news] }, () => false));
  assert.ok(!newsLabelOnly({ name, sources: [news, board] }, known));
  assert.ok(!newsLabelOnly({ name: 'New Muse Glimmer 1.5', sources: [news] }, known));
});

test('a name can reach two different boards on separate days, once', () => {
  const name = 'muse-realtime-voice-1.0';
  const first: [string, string][] = [['speko', name]];
  const second: [string, string][] = [...first, ['arcada', name], ['arcada', name]];
  const { x, found } = siteReader({}, { boards: [] });
  boardNames(x, first, '2026-12-18');
  boardNames(x, [...first, ...first], '2026-12-18');
  assert.deepEqual(found, []);
  x.from = '2026-12-16';
  boardNames(x, second, '2026-12-19');
  boardNames(x, second, '2026-12-19');
  assert.deepEqual(found, [name]);
});

test('a board baseline and expired first sightings do not become new finds', () => {
  const { x, found } = siteReader({}, {});
  boardNames(x, [['one', 'Old 1']], '2026-12-18');
  const one: [string, string][] = [['one', 'Old 1'], ['one', 'Waiting 1']];
  boardNames(x, one, '2026-12-18');
  boardNames(x, [...one, ['two', 'Old 1']], '2026-12-19');
  x.from = '2026-12-19';
  boardNames(x, [...one, ['two', 'Old 1'], ['two', 'Waiting 1'], ['one', 'New 1'], ['two', 'New 1']], '2026-12-22');
  assert.deepEqual(found, ['New 1']);
  assert.equal(x.seen['boards:pending'], undefined);
});

test('one board still corroborates a find from other readers', () => {
  const { x, found } = siteReader({}, { boards: ['aurora1'] });
  x.finds.set('aurora1', { name: 'Aurora 1' } as ModelFind);
  boardNames(x, [['one', 'Aurora 1']], '2026-12-18');
  assert.deepEqual(found, ['Aurora 1']);
});
