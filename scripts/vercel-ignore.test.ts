import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./vercel-ignore.sh', import.meta.url));

function makeRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'almanac-vercel-ignore-'));
  const git = (...args: string[]) =>
    execFileSync('git', args, {
      cwd: dir,
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'Test',
        GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'Test',
        GIT_COMMITTER_EMAIL: 'test@example.com',
      },
    }).trim();

  git('init', '-b', 'main');
  const write = (rel: string, content: string) => {
    const full = join(dir, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  };
  const commit = (msg: string) => {
    git('add', '-A');
    git('commit', '-m', msg);
    return git('rev-parse', 'HEAD');
  };

  // Seed representative files across site-affecting and non-site paths.
  write('README.md', '# Almanac\n');
  write('astro.config.mjs', 'export default {};\n');
  write('src/pages/index.astro', '<h1>Home</h1>\n');
  write('src/og-film/Film.astro', '<div>film</div>\n');
  write('public/favicon.svg', '<svg/>\n');
  write('data/benchmarks.json', '[]\n');
  write('data/discovered.json', '[]\n');
  write('data/discovered-models.json', '[]\n');
  write('data/discovered-audits.json', '[]\n');
  write('data/audits/link-health.json', '{}\n');
  write('data/scores/field-review.json', '{}\n');
  write('data/board-aliases.json', '{}\n');
  write('data/field-decisions.json', '{}\n');
  write('data/scores/feed-fields.json', '{}\n');
  write('scripts/build-db.ts', 'export {};\n');
  write('scripts/lib/indexnow.ts', 'export {};\n');
  write('scripts/lib/indexnow.test.ts', 'export {};\n');
  write('scripts/lib/sitemap-meta.ts', 'export {};\n');
  write('scripts/lib/scores.ts', 'export {};\n');
  write('scripts/lib/util.ts', 'export {};\n');
  write('scripts/sync-leaderboards.ts', 'export {};\n');
  write('scripts/leaderboards/gpqa.ts', 'export const id = "gpqa";\n');
  const base = commit('initial');

  const runIgnore = (env: Record<string, string | undefined>) => {
    const cleanEnv: Record<string, string> = {};
    for (const [k, v] of Object.entries(process.env)) {
      if (v !== undefined && !k.startsWith('VERCEL')) cleanEnv[k] = v;
    }
    for (const [k, v] of Object.entries(env)) {
      if (v === undefined) delete cleanEnv[k];
      else cleanEnv[k] = v;
    }
    return spawnSync('bash', [SCRIPT], { cwd: dir, env: cleanEnv, encoding: 'utf8' });
  };

  return { dir, git, write, commit, base, runIgnore, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

test('vercel-ignore environment and previous-SHA safety guards', () => {
  const repo = makeRepo();
  try {
    // Outside Vercel remote builds, never skip (exit 1 = proceed).
    assert.equal(repo.runIgnore({}).status, 1);

    // Non-production builds on Vercel always skip (exit 0 = skip).
    assert.equal(repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'feat/x' }).status, 0);
    assert.equal(repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'development' }).status, 0);
    assert.equal(repo.runIgnore({ VERCEL: '1' }).status, 0);

    // Missing, unreachable (shallow clone), or identical (manual redeploy) previous SHA must build (exit 1).
    assert.equal(repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'production' }).status, 1);
    assert.equal(
      repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef' }).status,
      1,
    );
    assert.equal(repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: repo.base }).status, 1);
  } finally {
    repo.cleanup();
  }
});

test('vercel-ignore skips commits touching only non-site paths', () => {
  const repo = makeRepo();
  try {
    const nonSiteFiles: [string, string][] = [
      ['README.md', '# Almanac updated\n'],
      ['.github/workflows/check.yml', 'name: Check\n'],
      ['src/og-film/Film.astro', '<div>updated dev-only film</div>\n'],
      ['data/board-aliases.json', '{"a":1}\n'],
      ['data/field-decisions.json', '{"a":1}\n'],
      ['data/scores/feed-fields.json', '{"a":1}\n'],
      ['scripts/sync-leaderboards.ts', '// sync change\n'],
      ['scripts/lib/indexnow.test.ts', '// test change\n'],
      ['scripts/lib/indexnow-worker.test.ts', '// new worker test\n'],
      ['scripts/vercel-ignore.sh', '# comment\n'],
      ['scripts/leaderboards/gpqa.ts', 'export const id = "gpqa"; // modified body only\n'],
    ];
    let prev = repo.base;
    for (const [file, content] of nonSiteFiles) {
      repo.write(file, content);
      const next = repo.commit(`edit ${file}`);
      const res = repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: prev });
      assert.equal(res.status, 0, `expected skip (0) for ${file}, got ${res.status}: ${res.stdout}${res.stderr}`);
      prev = next;
    }
  } finally {
    repo.cleanup();
  }
});

test('vercel-ignore builds commits touching site-affecting code, assets, data, build scripts, or configs', () => {
  const repo = makeRepo();
  try {
    const siteFiles: [string, string][] = [
      ['src/pages/index.astro', '<h1>Home v2</h1>\n'],
      ['public/favicon.svg', '<svg><circle/></svg>\n'],
      ['data/benchmarks.json', '[{"id":"a"}]\n'],
      ['data/discovered.json', '[{"id":"b"}]\n'],
      ['data/discovered-models.json', '[{"id":"c"}]\n'],
      ['data/discovered-audits.json', '[{"id":"d"}]\n'],
      ['data/audits/link-health.json', '{"ok":true}\n'],
      ['data/scores/field-review.json', '{"boards":{}}\n'],
      ['scripts/build-db.ts', 'export const v = 2;\n'],
      ['scripts/lib/indexnow.ts', 'export const v = 2;\n'],
      ['scripts/lib/indexnow-worker.ts', 'export const w = 1;\n'],
      ['scripts/lib/sitemap-meta.ts', 'export const v = 2;\n'],
      ['scripts/lib/scores.ts', 'export const v = 2;\n'],
      ['scripts/lib/util.ts', 'export const v = 2;\n'],
      ['astro.config.mjs', 'export default { compressHTML: true };\n'],
      ['package.json', '{"name":"almanac"}\n'],
      ['package-lock.json', '{}\n'],
      ['tsconfig.json', '{}\n'],
      ['vercel.json', '{"trailingSlash":true}\n'],
    ];
    let prev = repo.base;
    for (const [file, content] of siteFiles) {
      repo.write(file, content);
      const next = repo.commit(`edit ${file}`);
      const res = repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: prev });
      assert.equal(res.status, 1, `expected build (1) for ${file}, got ${res.status}: ${res.stdout}${res.stderr}`);
      prev = next;
    }
  } finally {
    repo.cleanup();
  }
});

test('vercel-ignore builds when leaderboard importer files are added, renamed, or deleted, and across multi-commit spans', () => {
  const repo = makeRepo();
  try {
    // Adding a leaderboard importer changes readdirSync('scripts/leaderboards') used by src/lib/bench-audit.ts.
    repo.write('scripts/leaderboards/new-board.ts', 'export const id = "new-board";\n');
    const cAdd = repo.commit('add leaderboard importer');
    assert.equal(repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: repo.base }).status, 1);

    // Renaming a leaderboard importer changes filenames too.
    renameSync(join(repo.dir, 'scripts/leaderboards/new-board.ts'), join(repo.dir, 'scripts/leaderboards/renamed-board.ts'));
    const cRen = repo.commit('rename leaderboard importer');
    assert.equal(repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: cAdd }).status, 1);

    // Deleting a leaderboard importer changes filenames too.
    rmSync(join(repo.dir, 'scripts/leaderboards/renamed-board.ts'));
    const cDel = repo.commit('delete leaderboard importer');
    assert.equal(repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: cRen }).status, 1);

    // Multi-commit span: commit 1 changes src/, commit 2 changes only README.md. Diffing from cDel must still build!
    repo.write('src/pages/index.astro', '<h1>Multi-commit</h1>\n');
    repo.commit('touch site');
    repo.write('README.md', '# Updated after site change\n');
    repo.commit('touch readme');
    assert.equal(repo.runIgnore({ VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: cDel }).status, 1);
  } finally {
    repo.cleanup();
  }
});
