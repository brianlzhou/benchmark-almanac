import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paperLocation } from './paper-location.ts';
import { renderAclAbstract } from './acl-abstract.ts';
import { renderArxivAbstract } from './arxiv-spellings.ts';
import { dataPath, readJson } from './util.ts';

const mapped = [
  ['bis-reasoning', 'https://aclanthology.org/2026.lrec-1.173/', 'arXiv:2506.06955'],
  ['irish-blimp', 'https://aclanthology.org/2026.lrec-1.359/', 'arXiv:2510.20957'],
  ['mimeqa', 'https://proceedings.neurips.cc/paper_files/paper/2025/hash/cf768b0baf577081e337020d650dd727-Abstract-Datasets_and_Benchmarks_Track.html', 'arXiv:2502.16671'],
  ['multiwikiqa', 'https://aclanthology.org/2026.lrec-1.499/', 'arXiv:2509.04111'],
  ['mustreason', 'https://aclanthology.org/2026.lrec-1.769/', 'arXiv:2510.23727'],
  ['persianmedqa', 'https://aclanthology.org/2026.lrec-1.342/', 'arXiv:2506.00250'],
  ['sports-qa-video', 'https://link.springer.com/article/10.1007/s11263-026-02734-1', 'doi:10.1007/s11263-026-02734-1'],
  ['tumtraf-videoqa', 'https://proceedings.mlr.press/v267/zhou25g.html', 'arXiv:2502.02449'],
  ['winogavil', 'https://neurips.cc/virtual/2022/poster/55689', 'arXiv:2207.12576'],
] as const;

test('reviewed publisher links resolve to the exact open metadata source', () => {
  for (const [id, paper, ref] of mapped) {
    const doi = ref.startsWith('doi:');
    const key = ref.slice(doi ? 4 : 6);
    const url = (doi ? 'https://doi.org/' : 'https://arxiv.org/abs/') + key;
    assert.deepEqual(paperLocation(id, paper), {
      manuscript: url, at: { source: doi ? 'crossref' : 'arxiv', ref, key, url },
    });
    const other = paper.replace(/\d(?=\D*$)/, '0');
    const stale = other === paper ? paper.replace(/\d(?=\D*$)/, '1') : other;
    assert.equal(paperLocation(id, stale).manuscript, stale);
    assert.equal(paperLocation('unreviewed', paper).manuscript, paper);
  }
});

const catalog = readJson<Record<string, { text: string }>>(dataPath('abstracts.json'));

test('HarnessTax drops only the reviewed v1 emphasis delimiters', () => {
  const clean = catalog.harnesstax.text.replace('$harness$', 'harness');
  const raw = clean.replace('inside a harness,', 'inside a $harness$,');
  assert.notEqual(raw, clean);
  assert.equal(renderArxivAbstract('2612.05657v1', raw), clean);
  for (const id of ['2612.05657v2', '2612.05657', '2612.05658v1']) {
    assert.equal(renderArxivAbstract(id, raw), raw);
  }
  for (const changed of [clean, raw + ' Revised.', raw.replace('$harness$', '$system$')]) {
    assert.equal(renderArxivAbstract('2612.05657v1', changed), changed);
  }
});

test('WMT21 preserves the exact ACL excerpt when restoring word boundaries', () => {
  const id = '2021.wmt-1.1';
  const stored = catalog['wmt-2021-news-translation-task'].text;
  const fixes = [
    ['newstranslation', 'news translation'],
    ['low-resourcetranslation', 'low-resource translation'],
    ['thetriangular', 'the triangular'],
    ['automaticpost-editing', 'automatic post-editing'],
    ['Con-ference', 'Conference'],
    ['2021.In', '2021. In'],
    ['tobuild', 'to build'],
    ['of10', 'of 10'],
    ['setsconsisting', 'sets consisting'],
    ['taskwas', 'task was'],
    ['toprobe', 'to probe'],
  ] as const;
  const clean = fixes.reduce((s, [joined, real]) => s.replace(joined, real), stored);
  const raw = fixes.reduce((s, [joined, real]) => s.replace(real, joined), clean);
  assert.notEqual(raw, clean);
  assert.equal(renderAclAbstract(id, raw), clean);
  assert.equal(renderAclAbstract('2021.wmt-1.2', raw), raw);
  for (const changed of [clean, raw + ' Revised.', raw.replace('tobuild', 'to build')]) {
    assert.equal(renderAclAbstract(id, changed), changed);
  }
});

test('InfiniteBench restores the four names printed on the first page of the ACL paper', () => {
  const id = '2024.acl-long.814';
  const raw = catalog.infinitebench.text.replaceAll('∞Bench,', ',').replaceAll(' ∞Bench', '');
  const clean = renderAclAbstract(id, raw);
  assert.equal(clean.split('∞Bench').length - 1, 4);
  for (const phrase of ['we propose ∞Bench,', '100K tokens. ∞Bench comprises', 'The tasks in ∞Bench are', 'Based on ∞Bench,']) {
    assert.ok(clean.includes(phrase));
  }
  assert.equal(clean.replaceAll('∞Bench,', ',').replaceAll(' ∞Bench', ''), raw);
  for (const other of ['2024.acl-long.815', '2021.wmt-1.1']) {
    assert.equal(renderAclAbstract(other, raw), raw);
  }
  for (const changed of [clean, raw + ' Revised.', raw.replace('we propose ,', 'we propose ∞Bench,')]) {
    assert.equal(renderAclAbstract(id, changed), changed);
  }
});

test('PricingLogic restores only the reviewed Anthology line breaks and spelling', () => {
  const id = '2025.emnlp-main.393';
  const clean = catalog.pricinglogic.text;
  const fixes = [
    ['benchmark that', 'benchmarkthat'],
    ['Models', 'Mod-els'],
    ['fare rules', 'farerules'],
    ['offload', 'of-fload'],
    ['however', 'how-ever'],
    ['reliability', 'reliabil-ity'],
    ['losses and', 'lossesand'],
    ['comprises', 'com-prises'],
    ['on booking', 'onbooking'],
    ['real-world pricing', 'real-worldpricing'],
    ['difficulty', 'diffi-culty'],
    ['(ii) bundled-tour', '(ii)bundled-tour'],
    ['interacting discounts', 'interactingdiscounts'],
    ['reveal', 're-veal'],
    ['tier, exposing', 'tier,exposing'],
    ['interpretation', 'interpreta-tion'],
    ['results highlight', 'resultshighlight'],
    ['capabilities, today', 'capabilities,today'],
    ['safeguards or', 'safeguardsor'],
    ['are available', 'areavaliable'],
  ] as const;
  const raw = fixes.reduce((text, [phrase, joined]) => text.replace(phrase, joined), clean);
  assert.match(clean, /first benchmark that probes/);
  assert.match(clean, /safeguards or domain adaptation/);
  assert.equal(renderAclAbstract(id, raw), clean);
  assert.equal(renderAclAbstract('2025.emnlp-main.394', raw), raw);
  for (const changed of [clean, raw + ' Revised.', raw.replace('Mod-els', 'Models')]) {
    assert.equal(renderAclAbstract(id, changed), changed);
  }
});
