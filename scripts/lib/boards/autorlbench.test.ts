import test from 'node:test';
import assert from 'node:assert/strict';
import { autoRLRows } from '../../leaderboards/autorlbench.ts';

function sample() {
  const leaderboard = Array.from({ length: 20 }, (_, i) => {
    const tasks = i ? 53 : 52;
    return {
      model: 'Model ' + i, agent: 'Harness', issue_tasks: tasks, issue_pass: 1,
      solution_tasks: 20, solution_pass: 2, issue: 1 / tasks, solution: 0.1, overall: 3 / (tasks + 20),
    };
  });
  const metadata = {
    date: '2026-12-18', protocol: 'autorlbench-issue-v2-strict-20261206', score_metric: 'strict_pass',
    judge_model: 'gpt-5.6-terra', heuristic: false, issue_tasks: 53, solution_tasks: 20,
    issue_results: 1059, solution_results: 400, eligible_issue_pass: 20, solution_pass: 40,
  };
  return { metadata, leaderboard };
}
const script = (data: unknown) => 'window.AUTORLBENCH_RESULTS = ' + JSON.stringify(data) + ';\n';

test('AutoRLBench uses the published totals and preserves the shorter denominator', () => {
  const js = 'window.AUTORLBENCH_RUNS = [];\n' + script(sample());
  const rows = autoRLRows(js);
  assert.equal(rows.length, 20);
  assert.deepEqual(rows[0], {
    model: 'Model 0', harness: 'Harness', score: 4.2,
    metrics: { issue: 1.9, solution: 10, issueTasks: 52, solutionTasks: 20, issuePassed: 1, solutionPassed: 2 },
  });
  assert.equal(rows[1].score, 4.1);
});

test('AutoRLBench rejects a trace-only feed, partial boards and a changed evaluation', () => {
  assert.throws(() => autoRLRows('window.AUTORLBENCH_RUNS = [];'));
  assert.throws(() => autoRLRows(script(sample()).repeat(2)));
  const changes: ((d: ReturnType<typeof sample>) => void)[] = [
    d => { d.leaderboard.pop(); },
    d => { d.leaderboard[0].model = d.leaderboard[1].model; },
    d => { d.leaderboard[0].agent = ''; },
    d => { d.metadata.protocol = 'different'; },
    d => { d.metadata.score_metric = 'core_pass'; },
    d => { d.metadata.judge_model = 'another'; },
    d => { d.metadata.heuristic = true; },
    d => { d.metadata.date = '2026-12-16'; },
    d => { d.metadata.date = '2027-02-30'; },
    d => { d.metadata.issue_tasks++; },
    d => { d.metadata.solution_tasks--; },
    d => { d.metadata.issue_results--; },
    d => { d.metadata.solution_results++; },
    d => { d.metadata.eligible_issue_pass++; },
    d => { d.metadata.solution_pass--; },
    d => { d.leaderboard[0].issue_pass = 1.5; },
    d => { d.leaderboard[0].solution_pass = -1; },
    d => { d.leaderboard[0].overall = 0.5; },
    d => { d.leaderboard[0].issue = 0.5; },
    d => { d.leaderboard[0].solution = 0.5; },
  ];
  for (const mutate of changes) {
    const data = sample();
    mutate(data);
    assert.throws(() => autoRLRows(script(data)), String(mutate));
  }
});
