import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewDate, reviewPage, reviewsMap } from '../sync-epoch-reviews.ts';

test('a review date reads in any of the month spellings Epoch uses', () => {
  assert.equal(reviewDate('Aug. 11, 2026'), '2026-08-11');
  assert.equal(reviewDate('Sept. 4, 2026'), '2026-09-04');
  assert.equal(reviewDate('May 2, 2026'), '2026-05-02');
  assert.throws(() => reviewDate('11 August 2026'));
});

test('the reviews map comes out of the search page island props, verdicts and paths kept', () => {
  const props = { cardStats: [0, {}], reviews: [0, { hle: [0, { url: [0, '/benchmarks/hle/review'], verdict: [0, 'flawed'] }], tasteval: [0, { verdict: [0, 'not-enough-info'] }] }] };
  const html = `<astro-island uid="x" props="${JSON.stringify(props).replace(/"/g, '&quot;')}" ssr></astro-island>`;
  assert.deepEqual(reviewsMap(html), { hle: { verdict: 'flawed', url: '/benchmarks/hle/review' }, tasteval: { verdict: 'not-enough-info' } });
  assert.throws(() => reviewsMap('<html>no island</html>'));
});

test('a review page gives its date, creator, verdict and summary', () => {
  const html =
    '<meta name="description" content="After auditing 48 questions, we found that 22 (46%) had errors, leading us to designate the benchmark as Flawed.">' +
    '<p class="review-fact"><strong>Reviewed: </strong><span>Aug. 11, 2026</span></p>' +
    '<p class="review-fact"><strong>Benchmark creator: </strong><span>Center for AI Safety, Scale AI</span></p>' +
    '<p class="review-fact"><strong>Verdict: </strong><span class="review-badge review-badge-flawed trim">';
  assert.deepEqual(reviewPage(html), {
    reviewed: '2026-08-11',
    creator: 'Center for AI Safety, Scale AI',
    verdict: 'flawed',
    summary: 'After auditing 48 questions, we found that 22 (46%) had errors, leading us to designate the benchmark as Flawed.',
  });
});

const island = (slug: string, verdict: string, url?: string) => {
  const row = { verdict: [0, verdict], ...(url === undefined ? {} : { url: [0, url] }) };
  const props = { reviews: [0, { [slug]: [0, row] }] };
  return `<astro-island props="${JSON.stringify(props).replace(/"/g, '&quot;')}"></astro-island>`;
};

test('only the exact review path for the listed slug and a supported verdict are valid', () => {
  const path = '/benchmarks/hle/review';
  for (const url of [undefined, '', path + '?x', path + '#x', path + '/', '/benchmarks/hle-diamond/review', 'https://epoch.ai' + path, '//other.test' + path]) {
    assert.throws(() => reviewsMap(island('hle', 'verified', url)), /URL/);
  }
  assert.throws(() => reviewsMap(island('hle', 'not-enough-info', path)), /URL/);
  assert.throws(() => reviewsMap(island('hle', 'pending', path)), /verdict/);
  assert.throws(() => reviewsMap(island('../hle', 'flawed', path)), /slug/);
  assert.throws(() => reviewsMap(island('hle', 'flawed', path).repeat(2)), /Ambiguous/);
});

const apex = {
  id: 'apex-agents-1-1',
  name: 'APEX-Agents 1.1',
  version: '1.1',
  org: 'Mercor',
  links: { site: 'https://www.mercor.com/blog/introducing-apex-agents-1-1/' },
};
const diamond = {
  id: 'hle-diamond',
  name: 'HLE-Diamond',
  version: 'Diamond',
  org: 'Center for AI Safety and Scale AI',
  links: { site: 'https://lastexam.ai/blog/hle-diamond' },
};

function article(slug: string, title: string, creator: string, site: string, flawed = false) {
  return (
    `<title>${title} – Benchmark review | Epoch AI</title><link rel="canonical" href="https://epoch.ai/benchmarks/${slug}/review">` +
    '<meta name="description" content="The word Verified in a summary does not determine the verdict.">' +
    '<strong>Reviewed: </strong><span>Nov. 30, 2026</span>' +
    `<strong>Benchmark creator: </strong><span>${creator}</span><a href="${site}"></a>` +
    `<p><strong data-astro-cid-test>Verdict: </strong><span data-slot="badge" data-variant="${flawed ? 'bad' : 'good'}" class="_root">` +
    `<span class="icon x-icon"><svg><path d="M0 0"></path></svg></span>${flawed ? 'Flawed' : 'Verified'}</span></p>`
  );
}

test('the visible verdict agrees with the badge and is unique', () => {
  const html = article(diamond.id, diamond.name, diamond.org, diamond.links.site);
  assert.equal(reviewPage(html).verdict, 'verified');
  const incomplete = html.replace(/<span data-slot="badge".*/, '<span class="review-badge review-badge-verified trim">');
  assert.throws(() => reviewPage(incomplete, diamond.id, diamond), /verdict/);
  for (const changed of [
    html.replace('>Verified</span>', '>Flawed</span>'),
    html.replace('>Verified</span>', '>Verified?</span>'),
    html.replace('>Verified</span>', '></span>'),
    html.replace('data-variant="good"', 'data-variant="unknown"'),
    html.replace('Verdict:', 'Outcome:'),
    html.replace('</p>', '<span>Flawed</span></p>'),
    html + '<strong>Verdict:</strong><span>Flawed</span>',
  ]) assert.throws(() => reviewPage(changed), /verdict/);
});

test('the catalog version, creator and release page must agree with the article', () => {
  for (const [target, title] of [[apex, 'APEX-Agents v1.1.3'], [diamond, 'HLE-Diamond']] as const) {
    const html = article(target.id, title, target.org, target.links.site);
    assert.equal(reviewPage(html, target.id, target).verdict, 'verified');
    assert.throws(() => reviewPage(html.replace(title, 'Other release'), target.id, target), /title/);
    assert.throws(() => reviewPage(html.replace('/review"', '/review?other"'), target.id, target), /canonical/);
    assert.throws(() => reviewPage(html.replace('rel="canonical"', 'rel="other"'), target.id, target), /canonical/);
    assert.throws(() => reviewPage(html.replace(target.links.site, 'https://other.test/'), target.id, target), /version/);
    assert.throws(() => reviewPage(html.replace('<a href=', '<a data-href='), target.id, target), /version/);
    for (const drift of [{ id: 'hle' }, { name: 'Other' }, { version: '1.2' }, { org: 'Other' }, { links: {} }]) {
      assert.throws(() => reviewPage(html, target.id, { ...target, ...drift }), /version/);
    }
  }
});

test('RoboDojo-Sim applies only to the L3 simulation track with the reviewed policy and publisher', () => {
  const slug = 'robodojo-sim';
  const target = {
    id: 'robodojo-sim-l3',
    name: 'RoboDojo-Sim (LLM + harness)',
    org: 'RoboDojo Team',
    links: { site: 'https://robodojo-benchmark.com/report/gpt-6-astra-eval' },
  };
  const authors = 'Tianxing Chen, Yue Chen, Zixuan Li, Junyuan Tang, Kailun Su, Weijie Wan, Baijun Chen, Haoran Lu, Haowen Yan, Honghao Su, and others';
  const html = article(slug, target.name, authors, target.links.site, true) +
    '<p>Our verdict applies to RoboDojo-Sim only. RoboDojo-Sim (L3). An LLM controls the robot.</p>';
  assert.equal(reviewPage(html, slug, target).verdict, 'flawed');
  assert.throws(() => reviewPage(html, slug), /version/);
  for (const drift of [{ id: 'robodojo' }, { id: slug }, { org: 'Other' }, { links: {} }, { version: '2' }]) {
    assert.throws(() => reviewPage(html, slug, { ...target, ...drift }), /version/);
  }
  assert.throws(() => reviewPage(html.replace(authors, 'Other'), slug, target), /version/);
  assert.throws(() => reviewPage(html.replace('(L3)', '(L2)'), slug, target), /scope/);
  assert.throws(() => reviewPage(html.replace('LLM controls', 'VLA controls'), slug, target), /scope/);
  assert.throws(() => reviewPage(html.replace('LLM + harness', 'VLA'), slug, target), /title/);
});
