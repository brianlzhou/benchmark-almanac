// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { closeSync, existsSync, openSync, readFileSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeIndexNowFiles } from './scripts/lib/indexnow.ts';
import { buildSitemapMeta, SITEMAP_CHUNKS } from './scripts/lib/sitemap-meta.ts';

/** Under `astro dev` only, the pages scripts/og-film.ts films the link-preview videos from. */
const ogFilm = {
  name: 'og-film',
  hooks: {
    /** @param {{ command: string, injectRoute: (route: { pattern: string, entrypoint: string }) => void }} options */
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command === 'dev') injectRoute({ pattern: '/og-film/[scene]', entrypoint: './src/og-film/Film.astro' });
    },
  },
};

/**
 * Under `astro dev` only: run the jobs listed in private/local-jobs.json on their timers while the dev server is up.
 * The file is gitignored, so only a machine that has one runs anything. On macOS, launchd jobs can't read
 * ~/Documents unless their shell has Full Disk Access, and a job started here inherits the terminal's access instead.
 * Each job is { name, run: [command, ...args], every: minutes, out: log file, skipIfFresh?: file }. A job never
 * starts while its last run is still going, and one with skipIfFresh waits while that file is newer than its
 * interval, so a second dev server or a working launchd job doesn't double the work. ALMANAC_LOCAL_JOBS=0 turns
 * them all off.
 */
const localJobs = {
  name: 'local-jobs',
  hooks: {
    /** @param {{ command: string, logger: { info: (m: string) => void, warn: (m: string) => void } }} options */
    'astro:config:setup': ({ command, logger }) => {
      const list = new URL('./private/local-jobs.json', import.meta.url);
      if (command !== 'dev' || process.env.ALMANAC_LOCAL_JOBS === '0' || !existsSync(list)) return;
      // a config change restarts the dev server in the same process: stop the old timers, keep the busy marks
      const g = /** @type {{ __localJobs?: { timers: NodeJS.Timeout[], busy: Set<string> } }} */ (globalThis);
      const state = (g.__localJobs ??= { timers: [], busy: new Set() });
      for (const t of state.timers.splice(0)) clearTimeout(t);
      const root = fileURLToPath(new URL('./', import.meta.url));
      /** @type {{ name: string, run: string[], every: number, out: string, skipIfFresh?: string }[]} */
      let jobs;
      try {
        jobs = JSON.parse(readFileSync(list, 'utf8'));
      } catch (e) {
        logger.warn(`private/local-jobs.json is not valid JSON, so no local jobs run: ${e}`);
        return;
      }
      for (const job of jobs) {
        const tick = () => {
          if (state.busy.has(job.name)) return;
          const fresh = job.skipIfFresh && existsSync(join(root, job.skipIfFresh)) && Date.now() - statSync(join(root, job.skipIfFresh)).mtimeMs < job.every * 54_000;
          if (fresh) return;
          state.busy.add(job.name);
          const out = openSync(join(root, job.out), 'a');
          const done = () => {
            state.busy.delete(job.name);
            closeSync(out);
          };
          const child = spawn(job.run[0], job.run.slice(1), { cwd: root, stdio: ['ignore', out, out] });
          // a command that can't start won't start next time either, so the job stays marked busy until a restart
          child.on('error', (e) => {
            logger.warn(`local job ${job.name} could not start, so it stops until the dev server restarts: ${e.message}`);
            closeSync(out);
          });
          child.on('exit', done);
        };
        // the first run waits a minute, so a dev server restart doesn't start every job at once
        state.timers.push(setTimeout(tick, 60_000).unref(), setInterval(tick, job.every * 60_000).unref());
      }
      logger.info(`local jobs: ${jobs.map((j) => `${j.name} every ${j.every} min`).join(', ')}`);
    },
  },
};

/**
 * Vercel production builds only: fingerprint each sitemap page and list the pages this deploy changes, for the
 * IndexNow step that runs once the deploy is live (scripts/lib/indexnow.ts). It runs after the sitemap integration,
 * because it reads the sitemap's page list.
 */
const indexNow = {
  name: 'indexnow',
  hooks: {
    /** @param {{ dir: URL, logger: { info: (message: string) => void, warn: (message: string) => void } }} options */
    'astro:build:done': async ({ dir, logger }) => {
      if (process.env.VERCEL_ENV !== 'production') return;
      // the lists only speed up crawling, so a failure here warns and the deploy goes on
      try {
        await writeIndexNowFiles(fileURLToPath(dir), process.env.VERCEL_GIT_COMMIT_SHA || 'unknown', (s) => logger.info(s));
      } catch (e) {
        logger.warn(`IndexNow: this deploy has no page lists (${e instanceof Error ? e.message : e})`);
      }
    },
  },
};

/**
 * What the sitemap says about each page: the date its content last changed and the sitemap file it goes in
 * (scripts/lib/sitemap-meta.ts). The data is read once, on the first page.
 */
/** @type {ReturnType<typeof buildSitemapMeta> | undefined} */
let sitemapMeta;
const sitemapFacts = () => (sitemapMeta ??= buildSitemapMeta(fileURLToPath(new URL('./data', import.meta.url))));
/** One sitemap file for each kind of page. The sitemap integration puts every page that fits none in "pages". */
const sitemapChunks = Object.fromEntries(
  SITEMAP_CHUNKS.filter((chunk) => chunk !== 'pages').map((chunk) => [chunk, (/** @type {{ url: string }} */ item) => (sitemapFacts().chunkOf(item.url) === chunk ? item : undefined)]),
);

export default defineConfig({
  // Canonical URLs, the sitemap and link previews need absolute URLs. SITE_URL overrides the production host.
  site: process.env.SITE_URL || 'https://www.benchmarkalmanac.com',
  compressHTML: true,
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  // Reporting moved under Insights on 2026-11-17. Vercel sends the same redirect with the query kept (vercel.json).
  redirects: {
    '/benchmarks/factscore-precision/': '/benchmarks/factscore/',
    '/benchmarks/programbench-almost/': '/benchmarks/programbench/',
    '/benchmarks/programbench-tests-passed/': '/benchmarks/programbench/',
    '/benchmarks/kradleverse/': '/benchmarks/kradlebench/',
    '/benchmarks/tumtraffic-videoqa/': '/benchmarks/tumtraf-videoqa/',
    '/benchmarks/csbench-systems/': '/benchmarks/csbench-system-construction/',
    '/benchmarks/rvcbench/': '/benchmarks/rvcbench-2026/',
    '/benchmarks/medbench-v4/': '/benchmarks/medbench-opencompass-4/',
    '/reporting': '/insights/reporting/',
    '/makers/ai4bharat-at-iit-madras/': '/makers/ai4bharat/',
    '/makers/artificial-intelligence-laboratory/': '/makers/mit-csail/',
    '/makers/bigcode-project/': '/makers/bigcode/',
    '/makers/cornell/': '/makers/cornell-university/',
    '/makers/mit-computer-science/': '/makers/mit-csail/',
    '/makers/uiuc-secure-learning-lab/': '/makers/uiuc/',
    '/makers/university-of-illinois-urbana-champaign/': '/makers/uiuc/',
  },
  build: { inlineStylesheets: 'auto' },
  integrations: [
    sitemap({
      // a page about one record with no date in its data has no lastmod
      serialize: (item) => {
        const lastmod = sitemapFacts().lastmodOf(item.url);
        return lastmod ? { ...item, lastmod } : item;
      },
      chunks: sitemapChunks,
    }),
    ogFilm,
    localJobs,
    indexNow,
  ],
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Newsreader',
      cssVariable: '--font-serif',
      weights: ['400'],
      styles: ['normal', 'italic'],
      subsets: ['latin'],
      fallbacks: ['Georgia', 'serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Geist',
      cssVariable: '--font-sans',
      weights: ['400', '500', '600'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Geist Mono',
      cssVariable: '--font-mono',
      weights: ['400', '500'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['ui-monospace', 'monospace'],
    },
  ],
});
