import { test } from 'node:test';
import assert from 'node:assert/strict';
import { headlineRows } from './flagship-paper.ts';

test('paper headline reader skips reference rows and stops before a different metric', () => {
  const html = `<table><tr><th>Model</th><th>Category</th><th>Overall accuracy</th></tr>
    <tr><td>Random</td><td>25</td><td>25</td></tr>
    <tr><td>Model A [12]</td><td>99</td><td>62.5</td></tr>
    <tr><td>Model B</td><td>100</td><td>57.0</td></tr>
    <tr><td>Model</td><td>Category</td><td>Overall error</td></tr>
    <tr><td>Model A</td><td>1</td><td>2</td></tr></table>`;
  assert.deepEqual(headlineRows(html, { header:/Overall accuracy/, score:2, metrics:{category:1},stop:/Overall error/,min:2 }),[
    {model:'Model A',score:62.5,metrics:{category:99}},
    {model:'Model B',score:57,metrics:{category:100}},
  ]);
});

test('paper headline reader rejects ambiguous duplicate configurations and changed tables', () => {
  const html = '<table><tr><th>Model</th><th>Score</th></tr><tr><td>A</td><td>1</td></tr><tr><td>A</td><td>2</td></tr></table>';
  assert.throws(()=>headlineRows(html,{header:/Model\|Score/,score:1}),/duplicate configuration/);
  assert.throws(()=>headlineRows(html,{header:/Overall accuracy/,score:1}),/table changed/);
});
