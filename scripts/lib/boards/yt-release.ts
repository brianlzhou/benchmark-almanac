// Hitfactor embeds the three leaderboard datasets in one public module. Read
// the literal data behind its release record. Never import or run the module.
import ts from 'typescript';
import { fetchText } from '../util.ts';

export function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review yt-bench ' + field);
}

export type Fields = Record<string, unknown>;
export function object(value: unknown, field: string): Fields {
  check(value && typeof value === 'object' && !Array.isArray(value), field);
  return value as Fields;
}
export function list(value: unknown, count: number, field: string): unknown[] {
  check(Array.isArray(value) && value.length === count, field);
  return value;
}

const host = 'https://hitfactorapp.com';
export const pages = {
  views: host + '/benchmark/views',
  packaging: host + '/benchmark',
  hooks: host + '/benchmark/hooks',
};
export type Track = keyof typeof pages;
export const cohort = '2026-12-v2';
const channelFields = ['tauBAccuracy', 'tiesHalfAccuracy', 'spearmanRho', 'permP', 'significant', 'costUsd', 'latencyMs'];

function columnsOf(row: ts.Expression) {
  while (ts.isParenthesizedExpression(row)) row = row.expression;
  check(ts.isObjectLiteralExpression(row), 'view row');
  const fields = new Map<string, ts.Expression>();
  for (const field of row.properties) {
    check(ts.isPropertyAssignment(field) && ts.isIdentifier(field.name) && !fields.has(field.name.text), 'view projection');
    fields.set(field.name.text, field.initializer);
  }
  return fields;
}

function mapOf(call: ts.Expression | undefined) {
  check(call && ts.isCallExpression(call) && ts.isPropertyAccessExpression(call.expression) &&
    call.expression.name.text === 'map' && ts.isIdentifier(call.expression.expression) && call.arguments.length === 1, 'map source');
  const callback = call.arguments[0];
  check(ts.isArrowFunction(callback) && !callback.modifiers &&
    callback.parameters.every(param => !param.initializer && !param.dotDotDotToken), 'map callback');
  return { source: call.expression.expression.text, callback };
}

// Verify both joins. Each summary must read its own entrant, and each
// channel must read that same entrant's audit at the roster position.
function channelRoster(fn: ts.FunctionDeclaration, vars: Map<string, ts.Expression>) {
  check(fn.parameters.length === 2 && !fn.asteriskToken && !fn.modifiers && fn.body &&
    fn.body.statements.length === 1 && fn.parameters.every(p => !p.initializer && !p.dotDotDotToken), 'view wrapper');
  const [tier, entrants] = fn.parameters.map(p => p.name);
  const statement = fn.body.statements[0];
  check(ts.isIdentifier(tier) && ts.isIdentifier(entrants) && tier.text !== entrants.text &&
    ts.isReturnStatement(statement), 'view arguments');
  const outer = mapOf(statement.expression);
  const row = outer.callback.parameters[0]?.name;
  check(outer.source === entrants.text && outer.callback.parameters.length === 1 && ts.isIdentifier(row) &&
    row.text !== tier.text && !ts.isBlock(outer.callback.body), 'entrant binding');
  const summary = columnsOf(outer.callback.body);
  for (const [name, value] of Object.entries({ horizon: 30, channelsEvaluated: 40, videosEvaluated: 253 })) {
    check(summary.get(name)?.getText() === String(value), 'view ' + name);
  }
  for (const [name, value] of Object.entries({ dataStatus: 'baseline_preview', status: 'scored' })) {
    const field = summary.get(name);
    check(field && ts.isStringLiteralLike(field) && field.text === value, 'view ' + name);
  }
  check(summary.get('tier')?.getText() === tier.text, 'tier assignment');
  const names = ['entrantId', 'displayName', 'modelFamily', 'entrantTier', 'significantChannels', 'tauBAccuracy',
    'tauBCi95', 'tiesHalfAccuracy', 'topQuintile3xRate', 'topQuintile5xRate', 'topQuintileFlopRate', 'costUsd', 'latencyMs'];
  for (const name of names) {
    const field = summary.get(name);
    check(field && ts.isPropertyAccessExpression(field) && field.name.text === name &&
      field.expression.getText() === row.text, 'view ' + name);
  }
  const { source, callback } = mapOf(summary.get('channelAudit'));
  const roster = vars.get(source);
  check(roster && ts.isArrayLiteralExpression(roster) && ![tier.text, entrants.text, row.text].includes(source), 'channel roster');
  check(callback.parameters.length === 2 && ts.isArrayBindingPattern(callback.parameters[0].name) &&
    ts.isIdentifier(callback.parameters[1].name) && ts.isBlock(callback.body) &&
    callback.body.statements.length === 2, 'channel columns');
  const [declaration, result] = callback.body.statements;
  check(ts.isVariableStatement(declaration) && declaration.declarationList.declarations.length === 1 &&
    ts.isReturnStatement(result) && result.expression, 'channel projection');
  const fields = columnsOf(result.expression);
  const binding = declaration.declarationList.declarations[0];
  const columns = callback.parameters[0].name.elements;
  const index = callback.parameters[1].name.text;
  check(columns.length === 4 && columns.every(c => ts.isBindingElement(c) && ts.isIdentifier(c.name) &&
    !c.dotDotDotToken && !c.initializer) && ts.isIdentifier(binding.name) &&
    new Set([row.text, index, binding.name.text, ...columns.map(c => c.getText())]).size === 7 &&
    ['channelId', 'channelName', 'handle', 'n'].every((key, i) =>
      fields.get(key)?.getText() === columns[i].getText()), 'channel order');
  const audit = binding.initializer;
  check(audit && ts.isElementAccessExpression(audit) && ts.isPropertyAccessExpression(audit.expression) &&
    audit.expression.expression.getText() === row.text && audit.expression.name.text === 'audit' &&
    audit.argumentExpression.getText() === index, 'channel index');
  channelFields.forEach((key, i) => {
    const n = fields.get(key);
    check(n && ts.isElementAccessExpression(n) && n.expression.getText() === binding.name.getText() &&
      n.argumentExpression.getText() === String(i), 'channel value ' + key);
  });
  const status = fields.get('status');
  check(status && ts.isStringLiteralLike(status) && status.text === 'verified_baseline', 'channel status');
  return roster;
}

export function release(asset: string) {
  check(asset.length > 0 && asset.length < 2_000_000, 'asset size');
  const file = ts.createSourceFile('leaderboard.js', asset, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  // TypeScript can recover a tree from a truncated script. Reject it before
  // looking for release data, even when the first few literals parse.
  const parsed = file as ts.SourceFile & { parseDiagnostics?: readonly ts.Diagnostic[] };
  check(parsed.parseDiagnostics?.length === 0, 'asset syntax');
  const vars = new Map<string, ts.Expression>();
  const functions = new Map<string, ts.FunctionDeclaration>();
  const releases: ts.ObjectLiteralExpression[] = [];
  for (const stmt of file.statements) {
    if (ts.isFunctionDeclaration(stmt) && stmt.name) {
      check(!functions.has(stmt.name.text) && !vars.has(stmt.name.text), 'duplicate function');
      functions.set(stmt.name.text, stmt);
    }
    if (!ts.isVariableStatement(stmt)) continue;
    for (const decl of stmt.declarationList.declarations) {
      const n = decl.initializer;
      if (!ts.isIdentifier(decl.name) || !n) continue;
      check(!vars.has(decl.name.text) && !functions.has(decl.name.text), 'duplicate definition');
      vars.set(decl.name.text, n);
      if (ts.isObjectLiteralExpression(n) && n.properties.some(p => p.name?.getText() === 'activeCohortId')) releases.push(n);
    }
  }
  check(releases.length === 1, 'release');
  let roster: ts.ArrayLiteralExpression | undefined;
  const tiers = new Set<string>();
  const uses = new Set<ts.Identifier>();
  let remaining = 50_000;
  function read(n: ts.Expression, depth = 0): unknown {
    check(depth < 20 && --remaining > 0, 'literal size');
    const next = (v: ts.Expression) => read(v, depth + 1);
    if (ts.isNumericLiteral(n)) return Number(n.text);
    if (ts.isStringLiteralLike(n)) return n.text;
    if (n.kind === ts.SyntaxKind.NullKeyword) return null;
    if (n.kind === ts.SyntaxKind.TrueKeyword || n.kind === ts.SyntaxKind.FalseKeyword) return n.kind === ts.SyntaxKind.TrueKeyword;
    if (ts.isPrefixUnaryExpression(n) && ts.isNumericLiteral(n.operand)) {
      if (n.operator === ts.SyntaxKind.MinusToken) return -Number(n.operand.text);
      if (n.operator === ts.SyntaxKind.ExclamationToken && /^[01]$/.test(n.operand.text)) return n.operand.text === '0';
    }
    if (ts.isArrayLiteralExpression(n)) return n.elements.map(next);
    if (ts.isIdentifier(n)) {
      uses.add(n);
      const source = vars.get(n.text);
      check(source, 'unknown reference');
      return next(source);
    }
    if (ts.isObjectLiteralExpression(n)) {
      const result: Fields = Object.create(null);
      for (const item of n.properties) {
        check(ts.isPropertyAssignment(item) && (ts.isIdentifier(item.name) || ts.isNumericLiteral(item.name) ||
          ts.isStringLiteralLike(item.name)) && !Object.hasOwn(result, item.name.text), 'literal field');
        result[item.name.text] = next(item.initializer);
      }
      return result;
    }
    // Only the view rows pass through a function. Check its projection and
    // read its literal arguments, leaving the publisher's code unevaluated.
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.arguments.length === 2) {
      uses.add(n.expression);
      const fn = functions.get(n.expression.text);
      const [tag, rows] = n.arguments;
      check(fn && ts.isStringLiteralLike(tag) && ['T1_TITLE', 'T2_PACKAGE'].includes(tag.text) &&
        !tiers.has(tag.text) && ts.isArrayLiteralExpression(rows), 'view rows');
      const source = channelRoster(fn, vars);
      check(!roster || source === roster, 'mixed channel rosters');
      roster = source;
      tiers.add(tag.text);
      return { tier: tag.text, rows: next(rows) };
    }
    throw new Error('Review yt-bench nonliteral expression');
  }
  const data = object(read(releases[0]), 'release data');
  check(data.schemaVersion === '1.0' && data.dataStatus === 'baseline_preview' && data.activeCohortId === cohort &&
    data.baselineReferenceDate === '2026-12-25' && typeof data.updatedAt === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(data.updatedAt) &&
    Date.parse(data.updatedAt) >= Date.parse('2026-12-26T17:27:18.793Z') &&
    new Date(data.updatedAt).toISOString() === data.updatedAt, 'release identity');
  check(roster && tiers.size === 2, 'incomplete view series');
  const channels = list(read(roster), 40, 'channel count');

  // These are the only top-level uses of the release data we know how
  // to interpret. Reject edits such as a roster reversal or a later
  // reassignment rather than silently reading the initial values.
  const names = new Set([...uses].map(n => n.text));
  for (const [name, value] of vars) if (value === roster || value === releases[0]) names.add(name);
  function checkUses(n: ts.Node) {
    if (ts.isFunctionLike(n)) return;
    if (ts.isIdentifier(n) && names.has(n.text) && !uses.has(n)) {
      const p = n.parent;
      check((ts.isVariableDeclaration(p) || ts.isPropertyAssignment(p) || ts.isPropertyAccessExpression(p)) &&
        p.name === n, 'unexpected use of release data');
    }
    ts.forEachChild(n, checkUses);
  }
  checkUses(file);
  return { data, channels };
}

export async function published(track: Track) {
  const page = await fetchText(pages[track]);
  const links = [...page.matchAll(/<link\b[^>]*rel="modulepreload"[^>]*href="(\/assets\/BenchmarkLeaderboard-[a-zA-Z0-9_-]+\.js)"[^>]*>/g)];
  check(links.length === 1, 'leaderboard asset');
  return { page, asset: await fetchText(host + links[0][1]) };
}
