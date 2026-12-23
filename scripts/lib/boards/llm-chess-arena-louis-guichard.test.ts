import assert from 'node:assert/strict';
import test from 'node:test';
import { chessStandings, reviewedChessModels } from '../../leaderboards/llm-chess-arena-louis-guichard.ts';

const players = Object.entries(reviewedChessModels).flatMap(([provider, names]) =>
  names.map(name => [name, provider]));

function fixture(extra = false) {
  const models = extra ? [...players, ['Another model', 'provider']] : players;
  const heading = ['#', 'Player', 'ELO', 'Rated games', 'W/D/L', 'Time/Move', 'Cost/50 moves']
    .map(v => '<th>' + v + '</th>').join('');
  const rows = models.map(([model, provider], i) =>
    '<tr' + (i ? ' hidden' : '') + '>' + [
      i + 1, '<p>' + model + '</p><p>' + provider + '</p>', 1600 - i, 8,
      '<span>38%</span><span>25%</span><span>38%</span>', '10s', '$0.00',
      '<span title="This model failed to return a valid response in 1 of its last 9 games. Limited data (fewer than 10 games).">11.1%</span>',
    ].map(s => '<td>' + s + '</td>').join('') + '</tr>');
  return '<table><tr>' + heading +
    '<th title="Technical failures in up to 50 recent games, including unrated games">Error Rate</th></tr>' +
    rows.join('') + '</table>';
}

test('Chess keeps hidden players and separates rated games, recent failures and the new dollar quote', () => {
  const input = fixture();
  const rows = chessStandings('<script>' + input + '</script>' + input);
  assert.equal(rows.length, 57);
  assert.equal(new Set(rows.map(r => r.model)).size, 57);
  assert.deepEqual(rows[0], {
    model: 'Claude Opus 4.1', score: 1600, trials: 8,
    metrics: { rank: 1, wins: 38, draws: 25, losses: 38, secondsPerMove: 10, costPer50Moves: 0,
      errorRate: 11.1, recentFailures: 1, recentGames: 9 },
  });
  assert.equal(chessStandings(fixture(true)).length, 58);
  assert.throws(() => chessStandings(input + input), /full table/);
  assert.throws(() => chessStandings(input.replace(/<tr hidden>.*?<\/tr>/, '')), /full table/);
});

test('Chess rejects replacements, incomplete results, ambiguous units and inconsistent rates', () => {
  for (const [from, to] of [
    ['Claude Opus 4.1', 'Other model'], ['Claude Opus 4.1', 'Claude Sonnet 4'],
    ['anthropic', 'different'], ['Rated games', 'Games'], ['Cost/50 moves', 'Cost/Game'],
    ['$0.00', '€0.00'], ['10s', '10m'], ['1600', '1598'], ['>8<', '>0<'],
    ['38%', '74%'], ['38%', '37.5%'], ['11.1%', '10%'], ['1 of its last', '2 of its last'],
    ['9 games', '51 games'], ['including unrated', 'excluding unrated'],
    [' Limited data (fewer than 10 games).', ''], ['Error Rate', 'Success Rate'],
  ]) {
    const before = fixture(), after = before.replace(from, to);
    assert.notEqual(after, before);
    assert.throws(() => chessStandings(after), /Review chess standings/, from);
  }
});
