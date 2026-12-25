import assert from 'node:assert/strict';
import test from 'node:test';
import board from './leaderboards/websitebench.ts';

function fixture() {
  const cohort_id = 'websitebench-70-20261017';
  const sources: Record<string, string> = {
    'opus55': 'claude-opus-5-5',
    'sol61': 'gpt-6.1-sol',
    'opus5': 'claude-opus-5',
    'glm': 'glm-5.3-flash',
    'deepseek': 'deepseek-v4.1-flash',
    'grok': 'grok-4.6',
    'kimi': 'kimi-k3',
    'qwen': 'qwen3.8-max',
  };
  const models = Object.keys(sources).map(id => ({
    id, name: id, source_id: sources[id], org: 'Maker', group: 'open', turns: 3, cost: 1, tokens: 1,
    score_counts: { overall: { passed: 11812, total: 45091 }, browser: { passed: 11810, total: 45089 },
      request: { passed: 1, total: 1 }, system: { passed: 1, total: 1 } },
    request: 100, browser: 100 * 11810 / 45089, system: 100, overall: 100 * 11812 / 45091,
    ...(id === 'opus55' ? { overall: 26.1, archived_overall: 100 * 11812 / 45091, overall_source: 'WebsiteBench, Table 2' } : {}),
  }));
  const tasks = `1password-web 33 ace-hardware airtable amazon amazon-home-services amc-theatres angi apple article asana
aspca-pet-insurance autoslash autotrader backcountry bean-box beeradvocate blinkist blueapron
bluemercury boardgamegeek bookshop breakoutgames-2 brooklinen capterra change columbia crumbl-cookies
crunchyroll curology dooney-bourke eatthismuch etsy eventbrite everydollar everyplate fandango
freshdirect hipcamp hmart imdb insureon insurify ioby kanetix-ca leetcode legalnature linkedin llbean
lowes medium meetup notion ollie ontario-parks opentable petco petfinder petsmart ratemyprofessors resy
simplify-jobs target taskrabbit tripadvisor tripit ubereats warbyparker wayfair zennioptical`.split(/\s+/).map((id, i) => ({
    id, name: 'Site ' + i,
    results: Object.fromEntries(models.map(m => [m.id, { status: 'scored', passed: i ? 1 : 11743, total: i ? 1 : 45022, value: i ? '1/1' : '11743/45022' }])),
  }));
  return { leaderboard: { schema_version: 3, cohort_id,
    aggregation: 'score_counts and archived_overall refer to the per-site archive', total_tasks: 70, resources: 'per-task means', models },
    sites: { version: 2, cohort_id, models, tasks } };
}
test('WebsiteBench keeps the archive comparable and exposes the paper separately', async t => {
  let f = fixture();
  t.mock.method(globalThis, 'fetch', async () => new Response(
    '<script id="leaderboard-data">' + JSON.stringify(f.leaderboard) + '</script>' +
    '<script id="waffle-data">' + JSON.stringify(f.sites) + '</script>' +
    '<td data-value="26.1" data-tip="WebsiteBench, Table 2. Archive: 11,812/45,091 on earlier test versions."></td>'));
  const rows = await board.fetch();
  assert.equal(rows.length, 8);
  assert.equal(rows[0].score, 100 * 11812 / 45091);
  assert.equal(rows[0].metrics?.paperOverall, 26.1);
  assert.equal(rows[1].metrics?.paperOverall, undefined);
  const changes: ((d: ReturnType<typeof fixture>) => void)[] = [
    d => { d.sites.cohort_id += 'x'; }, d => { d.leaderboard.schema_version = 4; },
    d => { d.leaderboard.models[0].archived_overall = 26.1; }, d => { d.leaderboard.models[1].overall_source = 'Other'; },
    d => { d.leaderboard.models[0].score_counts.request.total++; }, d => { d.sites.tasks.pop(); },
    d => { d.sites.tasks[1].id = d.sites.tasks[0].id; }, d => { d.sites.tasks[0].results.opus5.status = 'timeout'; },
    d => { d.sites.tasks[0].id = 'different-site'; }, d => { d.leaderboard.models[3].source_id = 'new-model'; },
    d => { d.sites.tasks[0].results.sol61.value = '1/2'; }, d => { d.leaderboard.models[2].system = 20; },
    d => { d.leaderboard.models[2].request = '100' as unknown as number; }, d => { d.leaderboard.aggregation = ''; },
    d => { d.leaderboard.models.pop(); }, d => { d.sites.tasks[0].results.glm.passed--; },
  ];
  for (const change of changes) {
    f = fixture();
    change(f);
    await assert.rejects(board.fetch(), /Review WebsiteBench/);
  }
});
