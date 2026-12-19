// Only the reviewed launcher names in RoboSimReady §5.1 and Appendix A8
// and the harness headings in the two Fudan RoboEscape panels qualify.
const names = {
  robosimready: new Map([['Claude Code', 'claude-code'], ['Codex CLI', 'codex'], ['CodeBuddy', 'codebuddy']]),
  'roboescape-fudan': new Map([['Claude Code', 'claude-code'], ['Codex', 'codex'], ['Antigravity', 'antigravity']]),
};

export function simulationHarness(benchmark: keyof typeof names, launcher: string | undefined): string {
  const id = launcher && names[benchmark].get(launcher);
  if (!id) throw new Error('Review ' + benchmark + ' harness ' + launcher);
  return id;
}
