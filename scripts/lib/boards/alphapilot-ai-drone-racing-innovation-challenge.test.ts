import { strict as assert } from 'node:assert';
import test from 'node:test';
import { alphaPilotRows } from '../../leaderboards/alphapilot-ai-drone-racing-innovation-challenge.ts';

test('AlphaPilot keeps the two finish times apart from gates and the human bonus race', () => {
  const league = "winning AlphaPilot team of the 2019 Artificial Intelligence Robotic Racing. AIRR Championship, Team MAVLab. " +
    'Top speeds. A top finishing-time of 12 seconds. Bonus round in six seconds.';
  const team = 'MAVLab wins the AlphaPilot AI challenge. Austin, Texas, on Friday December 6. ' +
    'The first runner up, the Robotics and Perception group from the University of Zürich, being only 3 seconds slower.';
  const rows = alphaPilotRows(league, team);
  assert.deepEqual(rows.map(r => [r.model, r.score, r.date]), [['MAVLab', 12, '2019-12-06'], ['UZH RPG', 15, '2019-12-06']]);
  assert.throws(() => alphaPilotRows(league.replace('12 seconds', '11 seconds'), team), /standings/);
  assert.throws(() => alphaPilotRows(league, team.replace('3 seconds', '4 seconds')), /standings/);
  assert.throws(() => alphaPilotRows(league, team.replace('Zürich', 'Delft')), /standings/);
  assert.throws(() => alphaPilotRows(league.replace('2019', '2020'), team), /standings/);
});
