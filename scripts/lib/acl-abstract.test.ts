import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aclAbstract, permitsAclReuse } from './acl-abstract.ts';

const meta = '<meta content="A &amp; B" name=citation_title>';

test('an ACL site footer does not license other publishers’ papers', () => {
  const acl = '<dt>Publisher:</dt><dd>Association for Computational Linguistics</dd>';
  const elra = '<dt>Publisher:</dt><dd>ELRA and ICCL</dd><footer>CC BY 4.0</footer>';
  assert.equal(permitsAclReuse('2023.acl-long.472', acl), true);
  for (const page of ['', elra, acl + elra, '<script>' + acl + '</script>', '<!--' + acl + '-->']) {
    assert.equal(permitsAclReuse('2024.lrec-main.554', page), false);
  }
  assert.equal(permitsAclReuse('2022.tacl-1.3', '<dt>Publisher:</dt><dd>MIT Press</dd>'), true);
  assert.equal(permitsAclReuse('2022.tacl-1.30', '<dt>Publisher:</dt><dd>MIT Press</dd>'), false);
});

test('ACL abstracts keep every paragraph and inline markup in reading order', () => {
  const card = '<div class="card-body acl-abstract"><h5 class=card-title>Abstract</h5><div class=acl-markup-paragraphs><p>A <span>first</span> point.</p><p>Another.</p></div></div>';
  assert.deepEqual(aclAbstract(meta + card + '<p>April 2024</p>'), {
    title: 'A &amp; B', abstract: 'A <span>first</span> point. Another.',
  });
});

test('ACL abstracts handle older cards and reordered attributes', () => {
  const html = "<meta name='citation_title' content='A > B'><div class=acl-abstract><h5>Abstract</h5><span>One <i>result</i>.</span></div>";
  assert.deepEqual(aclAbstract(html), { title: 'A > B', abstract: 'One <i>result</i>.' });
});

test('ACL abstracts ignore other cards, empty and incomplete abstracts, and missing titles', () => {
  const later = '<div><span>Cite as</span></div>';
  for (const card of ['', '<div class=acl-abstract></div>', '<div class=acl-abstract><p></p></div>',
    '<div class=acl-abstract-extra><span>Details</span></div>', '<div class=acl-abstract><p>Incomplete</p>']) {
    assert.equal(aclAbstract(meta + card + later), undefined);
  }
  assert.equal(aclAbstract('<div class=acl-abstract><span>Text</span></div>'), undefined);
});
