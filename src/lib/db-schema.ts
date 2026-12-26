// The SQLite database that /sql/ queries and offers for download: its tables, its views and the credit text that
// travels with it. scripts/build-db.ts creates the tables from these definitions, and the /sql/ page documents
// them from the same list. This file imports no data, so a plain Node script can load it.

import { PRODUCT_KINDS } from './types.ts';

export const SITE_URL = 'https://www.benchmarkalmanac.com';
export const DB_PATH = '/data/almanac.db';
export const DB_GZ_PATH = '/data/almanac.db.gz';

export type ColType = 'TEXT' | 'INTEGER' | 'REAL';
export interface Col {
  name: string;
  type: ColType;
  doc: string;
  key?: boolean;
}
export interface Table {
  name: string;
  doc: string;
  cols: Col[];
}

const c = (name: string, type: ColType, doc: string, key = false): Col => ({ name, type, doc, ...(key ? { key } : {}) });

export const TABLES: Table[] = [
  {
    name: 'about',
    doc: 'What this file is, when we built it, and how to credit it. One row per key.',
    cols: [c('key', 'TEXT', 'name, url, built, data_as_of, credit, how_to_credit, citation, bibtex, license or dates', true), c('value', 'TEXT', 'The text for that key.')],
  },
  {
    name: 'labs',
    doc: 'The labs and companies that make models.',
    cols: [c('id', 'TEXT', 'Lab id, as in the site’s addresses.', true), c('name', 'TEXT', 'Lab name.'), c('country', 'TEXT', 'Country code.'), c('url', 'TEXT', 'Website.'), c('aliases', 'TEXT', 'Other names, as a JSON array.')],
  },
  {
    name: 'models',
    doc: 'One row per model snapshot.',
    cols: [
      c('id', 'TEXT', 'Model id.', true),
      c('name', 'TEXT', 'Model name.'),
      c('version', 'TEXT', 'Snapshot label when a lab shipped several versions under one name.'),
      c('lab', 'TEXT', 'Lab id (labs.id).'),
      c('family', 'TEXT', 'Model family.'),
      c('released', 'TEXT', 'Release date, YYYY-MM-DD.'),
      c('weights', 'TEXT', 'open or closed.'),
      c('tier', 'TEXT', 'flagship, mid, small or open-weights.'),
      c('card_url', 'TEXT', 'The lab’s own card for the model.'),
      c('epoch_name', 'TEXT', 'The model’s name in Epoch AI’s data.'),
      c('aliases', 'TEXT', 'Other names, as a JSON array.'),
    ],
  },
  {
    name: 'benchmarks',
    doc: 'Every benchmark we catalog. Versions of one test share a family.',
    cols: [
      c('id', 'TEXT', 'Benchmark id.', true),
      c('name', 'TEXT', 'Benchmark name.'),
      c('aliases', 'TEXT', 'Other names, as a JSON array.'),
      c('family', 'TEXT', 'Shared by every version of one test.'),
      c('version', 'TEXT', 'Version label within the family.'),
      c('area', 'TEXT', 'One of eight areas: knowledge, reasoning, code, agents, work, multimodal, safety or other.'),
      c('category', 'TEXT', 'Category id.'),
      c('category_name', 'TEXT', 'Category name.'),
      c('subcategory', 'TEXT', 'Finer category id.'),
      c('level', 'TEXT', 'Who could solve the tasks: everyday, school, university, competition, expert or frontier.'),
      c('scoring', 'TEXT', 'How a score is decided: verified, model-judged, expert-graded, preference, head-to-head or outcome.'),
      c('format', 'TEXT', 'What the model produces.'),
      c('org', 'TEXT', 'Who made it.'),
      c('released', 'TEXT', 'Release month, YYYY-MM.'),
      c('added', 'TEXT', 'The day it joined the almanac, for records added since November 2026.'),
      c('unit', 'TEXT', 'The unit of its scores: %, elo, score, index or usd.'),
      c('metric', 'TEXT', 'The name of the overall measure, when specified.'),
      c('measures', 'TEXT', 'Other measures as a JSON array. Each id identifies a separate metric or part of the benchmark.'),
      c('better', 'TEXT', 'higher or lower.'),
      c('access', 'TEXT', 'public, private or both.'),
      c('confidence', 'TEXT', 'How sure we are of the record: verified, likely or unverified.'),
      c('description', 'TEXT', 'What it tests, in our words.'),
      c('note', 'TEXT', 'Caveats and findings.'),
      c('successor', 'TEXT', 'The benchmark that replaced it.'),
      c('repo', 'TEXT', 'Code repository.'),
      c('github', 'TEXT', 'owner/name of a GitHub repository (repos.repo).'),
      c('dataset', 'TEXT', 'Dataset link.'),
      c('leaderboard', 'TEXT', 'Leaderboard link.'),
      c('paper', 'TEXT', 'Paper link.'),
      c('site', 'TEXT', 'Website.'),
      c('edi', 'REAL', 'Epoch Difficulty Index, on the ECI scale.'),
      c('epoch_name', 'TEXT', 'The benchmark’s name in Epoch AI’s data.'),
      c('refreshes', 'TEXT', 'Dated question refreshes that kept one record, as JSON.'),
      c('changes', 'TEXT', 'Dated changes that alter what a score means, as JSON.'),
      c('harness_scope', 'TEXT', 'agent-harness, eval-framework or meta-leaderboard when the benchmark is dedicated to evaluating harnesses.'),
      c('product_scope', 'TEXT', 'product-only or mixed when the benchmark scores hosted AI products.'),
      c('eval_subject', 'TEXT', 'What the benchmark primarily evaluates: model, product or harness.'),
      c('env_id', 'TEXT', 'Underlying RL gym or environment id (gyms.id), when linked.'),
      c('gym_scope', 'TEXT', 'eval-split, built-on or paired-training-gym when linked to a gym.'),
      c('kaggle', 'TEXT', 'Kaggle leaderboard link, when supplied.'),
      c('evidence', 'TEXT', 'Source URLs for this benchmark record, as a JSON array.'),
    ],
  },
  {
    name: 'facets',
    doc: 'Each benchmark’s facets, one row per value (data/facets.json): what it measures, its risk and behavior, subject, language, input, output, interaction, environment, item source, refresh and who runs it, plus the occupations and human time a benchmark states. Allowed values are in data/facets-codebook.json.',
    cols: [
      c('benchmark', 'TEXT', 'Benchmark id (benchmarks.id).'),
      c('facet', 'TEXT', 'construct, risk, propensity, subject, language, input, output, interaction, environment, source, refresh, runner, occupations or humanTime.'),
      c('value', 'TEXT', 'One value. Environments may name an app or game after a colon, as application:Blender. Subjects are OECD field codes such as 1.6, and languages ISO 639 codes.'),
    ],
  },
  {
    name: 'boards',
    doc: 'The official leaderboards we read, one per benchmark, with the terms that apply to each.',
    cols: [
      c('benchmark', 'TEXT', 'Benchmark id.', true),
      c('url', 'TEXT', 'The page people read.'),
      c('feed', 'TEXT', 'The file or endpoint we read.'),
      c('host', 'TEXT', 'Who runs the board, when it isn’t the benchmark’s makers.'),
      c('headline', 'TEXT', 'How the importer made the headline score, when the source gives no overall score.'),
      c('paper', 'INTEGER', '1 when the primary scores come from a fixed paper or report. Additional sources can still add models.'),
      c('terms', 'TEXT', 'The terms that apply to reading and reusing it.'),
      c('license', 'TEXT', 'A Creative Commons license the terms name, when there is one.'),
      c('noncommercial', 'INTEGER', '1 when the terms allow only non-commercial use.'),
      c('retrieved', 'TEXT', 'The day we last read it.'),
      c('rows', 'INTEGER', 'Rows it returned.'),
      c('unmatched', 'INTEGER', 'Board names we could not match to a model.'),
      c('cost_per', 'TEXT', 'What a cost covers: task, or run for the whole test set.'),
      c('harnesses', 'TEXT', 'system when non-reference harness names on the board are agents built around the model.'),
      c('reference', 'TEXT', 'Reference harness names for the board, as a JSON array.'),
      c('chart', 'TEXT', 'The board’s own chart, as JSON.'),
      c('parts', 'TEXT', 'The parts of the benchmark the board scores on their own, as JSON: metric key to name, group and unit. Each row keeps its part scores in scores.metrics under these keys.'),
      c('last_failed', 'TEXT', 'The day reading it last failed, if it did.'),
      c('update_status', 'TEXT', 'live includes fixed tables with an active additional feed. paper means a fixed table. paused means we suspended reads. stopped means a failed or local reader has gone at least seven days without an update.'),
    ],
  },
  {
    name: 'scores',
    doc: 'One row per run. Lab documents contribute only scores in the benchmark’s headline measure and unit. All their results appear in card_results. A model can have several rows on one benchmark.',
    cols: [
      c('id', 'INTEGER', 'Row number.', true),
      c('benchmark', 'TEXT', 'Benchmark id.'),
      c('model', 'TEXT', 'Model id when known. A named product can have a product_id without a model id.'),
      c('entry_name', 'TEXT', 'The board’s name for an entry without a model id, including products.'),
      c('entry_kind', 'TEXT', 'model, lab (maker’s own agent on its own model), agent (third-party agent or result across harnesses), product (hosted AI product or product-only benchmark row), blend (multi-model entry) or unlisted (a named entry without a model id on another board). Only model and lab rows count toward model rankings on the site; the rest never do.'),
      c('source', 'TEXT', 'leaderboard, epoch (Epoch AI’s own run), collected (a score Epoch AI collected elsewhere) or card (a lab’s own document).'),
      c('via', 'TEXT', 'For a collected score: board, lab, paper or unknown.'),
      c('from_source', 'TEXT', 'For a collected score: the source Epoch AI names.'),
      c('independent', 'INTEGER', '1 for a leaderboard run, an Epoch AI run, or a board Epoch AI copied. Mock data does not count.'),
      c('claim', 'INTEGER', '1 for a lab’s own number or a claim Epoch AI collected.'),
      c('site_hidden', 'INTEGER', '1 for a historical release, a void result, an incomplete Open TTS language selection, mock data or an Epoch AI copy of a board we read directly. The site excludes these from headline rankings.'),
      c('setting', 'TEXT', 'Effort level, tools or another way of running the whole benchmark.'),
      c('harness', 'TEXT', 'Agent, scaffold or harness, when the source names one.'),
      c('harness_id', 'TEXT', 'Canonical harness id (harnesses.id), when the harness is in data/harnesses.json.'),
      c('product_id', 'TEXT', 'Canonical hosted product id (products.id), when the row evaluates a hosted AI product.'),
      c('value', 'REAL', 'The score, in the unit column. Percentages run from 0 to 100.'),
      c('unit', 'TEXT', 'The score’s unit.'),
      c('date', 'TEXT', 'For a board row on a model, the model’s release date. For an entry without a model id, the date the board gives. For a lab number, the document’s date.'),
      c('cost', 'REAL', 'US dollars per task as the board prices it, or per run where boards.cost_per says run. Compare within one board only.'),
      c('price_as_of', 'TEXT', 'Date of the input and output list prices in metrics, when the publisher gives it.'),
      c('cached_input_raw', 'REAL', 'Miðeind price.cached_input for the suite. The publisher does not specify its billing unit. Exclude this value from cost comparisons.'),
      c('tokens', 'REAL', 'Output tokens per task, when the board reports them.'),
      c('metrics', 'TEXT', 'Other numbers the board reports for the run, as JSON.'),
      c('card', 'TEXT', 'For a lab number, the document id (cards.id).'),
      c('license', 'TEXT', 'The license of this score where we know it: CC BY 4.0 for Epoch AI, or the board’s Creative Commons license.'),
      c('noncommercial', 'INTEGER', '1 when the source allows only non-commercial use.'),
    ],
  },
  {
    name: 'cards',
    doc: 'Lab documents: launch posts, system cards, model cards and technical reports.',
    cols: [
      c('id', 'TEXT', 'Document id.', true),
      c('kind', 'TEXT', 'launch (a launch post) or system-card (a longer document).'),
      c('doc', 'TEXT', 'For a longer document: system card, model card, technical report or addendum.'),
      c('lab', 'TEXT', 'Lab id.'),
      c('model', 'TEXT', 'Model id.'),
      c('date', 'TEXT', 'Publication date.'),
      c('title', 'TEXT', 'Title.'),
      c('url', 'TEXT', 'Link.'),
      c('tier', 'TEXT', 'The model’s tier.'),
      c('release', 'TEXT', 'For a longer document, the launch post it goes with.'),
      c('notes', 'TEXT', 'Notes on how we read it.'),
    ],
  },
  {
    name: 'card_results',
    doc: 'Every result in every lab document, as the lab wrote it.',
    cols: [
      c('card', 'TEXT', 'Document id (cards.id).'),
      c('benchmark', 'TEXT', 'Benchmark id.'),
      c('score', 'REAL', 'The number, or empty when the document shows no number.'),
      c('unit', 'TEXT', 'The unit as written.'),
      c('measure', 'TEXT', 'Id in benchmarks.measures. Compare only results for the same benchmark and measure. An empty value denotes the headline or an unclassified mention.'),
      c('as_written', 'TEXT', 'The row label or text the number came from.'),
      c('harness_id', 'TEXT', 'The harness named by the lab for this result (harnesses.id), when known.'),
      c('mixed_harnesses', 'INTEGER', '1 when the lab combines results or names alternative harnesses without attributing a score to one of them.'),
      c('section', 'TEXT', 'For a longer document: capabilities, safety, bio-chem, cyber and so on.'),
    ],
  },
  {
    name: 'reference_harnesses',
    doc: 'Default harness in a benchmark protocol. Use scores.harness_id for the harness on a particular run.',
    cols: [
      c('benchmark', 'TEXT', 'Benchmark id (benchmarks.id).'),
      c('harness_id', 'TEXT', 'Reference harness id (harnesses.id).'),
      c('source', 'TEXT', 'Source documenting the reference setup.'),
    ],
  },
  {
    name: 'harness_comparisons',
    doc: 'One participant in a descriptive harness comparison. Join measure_results by benchmark for the published comparisons. No participant receives an individual score.',
    cols: [
      c('benchmark', 'TEXT', 'Benchmark id (benchmarks.id).'),
      c('harness_id', 'TEXT', 'Participating harness (harnesses.id).'),
    ],
  },
  {
    name: 'measure_results',
    doc: 'One reported value per task, system and setting. Compare the same benchmark, table_id and measure under like conditions. These values do not enter scores.',
    cols: [
      c('benchmark', 'TEXT', 'Benchmark id.'),
      c('table_id', 'TEXT', 'Table key within the benchmark.'),
      c('title', 'TEXT', 'Task or experimental comparison.'),
      c('conditions', 'TEXT', 'Scope of the evaluation.'),
      c('note', 'TEXT', 'Source qualifications.'),
      c('label', 'TEXT', 'The system name used by the source.'),
      c('model', 'TEXT', 'Model id if the system maps to a specific release.'),
      c('setting', 'TEXT', 'Configuration or checkpoint within this comparison.'),
      c('measure', 'TEXT', 'Column name within the table.'),
      c('definition', 'TEXT', 'What the column measures.'),
      c('kind', 'TEXT', 'score for task performance or stat for supporting information.'),
      c('unit', 'TEXT', 'Unit of the value.'),
      c('better', 'TEXT', 'higher or lower, empty for descriptive values and scores with a target.'),
      c('value', 'REAL', 'The number from the source, including explicit zeros. Missing cells have no row.'),
      c('source', 'TEXT', 'URL of the source table or figure.'),
      c('locator', 'TEXT', 'Table, figure or section.'),
      c('retrieved', 'TEXT', 'Day we read the source, YYYY-MM-DD.'),
      c('target', 'REAL', 'Published reference value for scores where closer to a target is better.'),
      c('harness_id', 'TEXT', 'Harness named for this result (harnesses.id), if known.'),
      c('product_id', 'TEXT', 'Hosted product named for this result (products.id), if known.'),
    ],
  },
  {
    name: 'eci',
    doc: 'Epoch AI’s Capabilities Index (CC BY 4.0), one score per model.',
    cols: [c('model', 'TEXT', 'Model id.', true), c('eci', 'REAL', 'The index.'), c('low', 'REAL', 'Lower end of the interval.'), c('high', 'REAL', 'Upper end of the interval.')],
  },
  {
    name: 'abstracts',
    doc: 'The abstract of each benchmark’s own paper, in its authors’ words, under the license each row names.',
    cols: [
      c('benchmark', 'TEXT', 'Benchmark id.', true),
      c('title', 'TEXT', 'Paper title.'),
      c('url', 'TEXT', 'Paper link.'),
      c('source', 'TEXT', 'arxiv, acl, crossref or openreview.'),
      c('ref', 'TEXT', 'How to name the paper, such as arXiv:2406.19314.'),
      c('license', 'TEXT', 'CC0 1.0 or CC BY 4.0.'),
      c('fetched', 'TEXT', 'The day we read it.'),
      c('text', 'TEXT', 'The abstract.'),
    ],
  },
  {
    name: 'repos',
    doc: 'Facts about each benchmark’s GitHub repository.',
    cols: [c('repo', 'TEXT', 'owner/name.', true), c('stars', 'INTEGER', 'Stars.'), c('license', 'TEXT', 'The repository’s license.'), c('pushed', 'TEXT', 'Last push.'), c('archived', 'INTEGER', '1 when archived.')],
  },
  {
    name: 'harnesses',
    doc: 'Canonical agent harnesses, reference scaffolds and evaluation frameworks (data/harnesses.json).',
    cols: [
      c('id', 'TEXT', 'Harness id.', true),
      c('name', 'TEXT', 'Canonical harness name.'),
      c('maker', 'TEXT', 'Lab id (labs.id) when a lab makes it, otherwise the maker’s name.'),
      c('kind', 'TEXT', 'reference, agent or eval-framework.'),
      c('url', 'TEXT', 'Website or repository.'),
      c('aliases', 'TEXT', 'Other names, as a JSON array.'),
    ],
  },
  {
    name: 'products',
    doc: 'Hosted AI products scored on official leaderboards (data/products.json).',
    cols: [
      c('id', 'TEXT', 'Product id.', true),
      c('name', 'TEXT', 'Canonical product name.'),
      c('maker', 'TEXT', 'Lab id (labs.id) when a lab makes it, otherwise the company name.'),
      c('kind', 'TEXT', Object.keys(PRODUCT_KINDS).join(', ') + '.'),
      c('backing', 'TEXT', 'opaque, routed, selectable or fixed-lab.'),
      c('tools', 'TEXT', 'Bundled capabilities, as a JSON array.'),
      c('harness_id', 'TEXT', 'Companion harness id (harnesses.id) when the product also ships a CLI scaffold.'),
      c('url', 'TEXT', 'Website.'),
      c('launched', 'TEXT', 'Launch month, YYYY-MM.'),
      c('aliases', 'TEXT', 'Other names, as a JSON array.'),
    ],
  },
  {
    name: 'gyms',
    doc: 'Interactive RL gyms, simulators, agent sandboxes and environment hubs (data/gyms.json).',
    cols: [
      c('id', 'TEXT', 'Gym id.', true),
      c('name', 'TEXT', 'Gym name.'),
      c('kind', 'TEXT', 'simulator, agent-sandbox or env-hub.'),
      c('domain', 'TEXT', 'coding-swe, terminal-os, web-browser, deep-research, math-reasoning, robotics-embodied, multi-agent-games, safety-alignment or general-rl.'),
      c('org', 'TEXT', 'Who maintains it.'),
      c('released', 'TEXT', 'Release month, YYYY-MM.'),
      c('reality', 'TEXT', 'sim, real or hybrid.'),
      c('reward', 'TEXT', 'verifiable, dense-shaping, model-judged, human-feedback or mixed.'),
      c('task_mode', 'TEXT', 'procedural, fixed-pool or both.'),
      c('interfaces', 'TEXT', 'Python or protocol interfaces, as a JSON array.'),
      c('scale', 'TEXT', 'Approximate number of tasks or environments.'),
      c('has_held_out_eval', 'INTEGER', '1 when the gym includes an official frozen held-out evaluation split.'),
      c('license', 'TEXT', 'Open-source license.'),
      c('benchmark_id', 'TEXT', 'Companion benchmark id (benchmarks.id) when the gym ships its own eval suite.'),
      c('repo', 'TEXT', 'Code repository.'),
      c('paper', 'TEXT', 'Paper link.'),
      c('site', 'TEXT', 'Website.'),
      c('dataset', 'TEXT', 'Dataset link.'),
      c('description', 'TEXT', 'What the environment simulates or tests.'),
      c('aliases', 'TEXT', 'Other names, as a JSON array.'),
    ],
  },
];

export interface View {
  name: string;
  doc: string;
  sql: string;
}

export const VIEWS: View[] = [
  {
    name: 'model_scores',
    doc: 'Model-rankable scores on tracked models (model and maker-lab-agent runs on benchmarks whose primary subject is models), leaving out product-only and dedicated harness benchmarks, third-party agents, hosted products, blends, void results and site-hidden copies.',
    sql: `select s.benchmark, b.name as benchmark_name, b.area, s.model, m.name as model_name, m.lab, l.name as lab_name,
  m.released, s.source, s.independent, s.claim, s.value, s.unit, b.better, s.setting, s.harness, s.date, s.cost, s.tokens, s.card
from scores s
join benchmarks b on b.id = s.benchmark
join models m on m.id = s.model
left join labs l on l.id = m.lab
where s.entry_kind in ('model', 'lab') and s.site_hidden = 0 and b.eval_subject = 'model'`,
  },
  {
    name: 'best_independent',
    doc: 'Each model’s best independent score on each benchmark, the way the site ranks a board: best setting and harness.',
    sql: `select benchmark, benchmark_name, area, model, model_name, lab, lab_name, value, unit, better, source, setting, harness, date
from (
  select ms.*, row_number() over (
    partition by ms.benchmark, ms.model
    order by case when ms.better = 'lower' then ms.value else -ms.value end
  ) as rn
  from model_scores ms
  where ms.independent = 1
)
where rn = 1`,
  },
  {
    name: 'harness_evals',
    doc: 'Every benchmark in the Harnesses directory: all dedicated harness evaluations (benchmarks.eval_subject = harness, including those without a leaderboard yet) plus official leaderboards that compare multiple harnesses or an agent against a standalone model.',
    sql: `select b.id as benchmark, b.name as benchmark_name, b.area, b.released,
  case
    when hc.participants is not null then 'comparison'
    when b.eval_subject = 'harness' then 'dedicated'
    when bo.harnesses = 'system' then 'system'
    else 'multi-harness'
  end as board_policy,
  bo.paper,
  coalesce(hc.participants, count(distinct case when s.harness is not null and trim(s.harness) <> '' then coalesce(s.harness_id, lower(trim(s.harness))) end)) as harnesses,
  coalesce(hc.participants, count(distinct s.harness_id)) as canonical_harnesses,
  count(distinct case when s.model is not null and s.model <> '' then s.model end) as models,
  count(s.id) as rows,
  bo.update_status
from benchmarks b
left join boards bo on bo.benchmark = b.id
left join scores s on s.benchmark = b.id and s.source = 'leaderboard'
left join (select benchmark, count(distinct harness_id) as participants from harness_comparisons group by benchmark) hc on hc.benchmark = b.id
where b.eval_subject = 'harness' or bo.benchmark is not null
group by b.id
having b.eval_subject = 'harness'
  or (bo.benchmark is not null and (
    (bo.harnesses = 'system' and count(distinct case when s.harness is not null and trim(s.harness) <> '' then coalesce(s.harness_id, lower(trim(s.harness))) end) >= 2)
    or count(distinct s.harness_id) >= 2
    or (bo.harnesses = 'system' and count(distinct case when s.harness is not null and trim(s.harness) <> '' then coalesce(s.harness_id, lower(trim(s.harness))) end) = 1 and sum(case when (s.harness is null or trim(s.harness) = '') and s.model is not null and s.model <> '' then 1 else 0 end) > 0)
  ))`,
  },
  {
    name: 'product_scores',
    doc: 'Official leaderboard scores of canonical hosted AI products, joined with product and benchmark metadata.',
    sql: `select s.product_id, p.name as product_name, p.maker, p.kind, p.backing,
  s.benchmark, b.name as benchmark_name, b.area, s.model, s.entry_name, s.setting, s.harness,
  s.value, s.unit, b.better, s.date, s.cost
from scores s
join products p on p.id = s.product_id
join benchmarks b on b.id = s.benchmark
where s.source = 'leaderboard' and s.product_id is not null`,
  },
  {
    name: 'product_evals',
    doc: 'Every benchmark in the Products directory: all explicitly tagged product-scope benchmarks (including those with no matched product rows yet) plus boards scoring at least one canonical hosted product. explicit_scope preserves benchmarks.product_scope, scope_source is explicit or inferred, and product_scope distinguishes tagged product-only from inferred all-product boards and mixed boards.',
    sql: `select b.id as benchmark, b.name as benchmark_name, b.area, b.released,
  coalesce(b.product_scope, case when count(distinct case when s.id is not null and s.product_id is null and s.model is not null and s.model <> '' then s.model end) = 0 then 'all-product' else 'mixed' end) as product_scope,
  b.product_scope as explicit_scope,
  case when b.product_scope is not null then 'explicit' else 'inferred' end as scope_source,
  count(distinct s.product_id) as products,
  count(distinct case when s.id is not null and s.product_id is null and s.model is not null and s.model <> '' then s.model end) as models,
  count(s.id) as rows,
  bo.paper, bo.update_status
from benchmarks b
left join boards bo on bo.benchmark = b.id
left join scores s on s.benchmark = b.id and s.source = 'leaderboard'
where b.product_scope is not null
  or exists (select 1 from scores ps where ps.benchmark = b.id and ps.source = 'leaderboard' and ps.product_id is not null)
group by b.id
having count(distinct s.product_id) >= 1 or b.product_scope is not null`,
  },
  {
    name: 'gym_benchmarks',
    doc: 'Cataloged benchmarks linked to an underlying interactive RL gym or environment.',
    sql: `select g.id as gym_id, g.name as gym_name, g.kind as gym_kind, g.domain as gym_domain, g.reward,
  b.id as benchmark_id, b.name as benchmark_name, coalesce(b.gym_scope, 'built-on') as gym_scope,
  b.area, b.released, case when bo.benchmark is not null then 1 else 0 end as has_board, bo.update_status
from benchmarks b
join gyms g on g.id = b.env_id
left join boards bo on bo.benchmark = b.id`,
  },
];

// ---- credit ---------------------------------------------------------------------------------------------
/** One line to put under anything made with the data. */
export const CREDIT_LINE = 'Data: Benchmark Almanac (benchmarkalmanac.com), from the original source of each score.';

/** What to do when you use the data, in the order a reader needs it. */
export const HOW_TO_CREDIT = [
  'Credit Benchmark Almanac and link to benchmarkalmanac.com.',
  'Credit the source of each score you use. The boards table names each leaderboard and its terms.',
  'Some sources allow only non-commercial use, such as the SWE-bench boards (CC BY-NC 4.0) and MathArena’s datasets (CC BY-NC-SA 4.0). Filter on the noncommercial column before any commercial use.',
];

/** The license notes, as README.md states them. */
export const LICENSE_NOTE =
  'Our code is under the MIT License, which doesn’t cover the data. Each data source keeps its own terms, listed in boards.terms and abstracts.license. Epoch AI’s scores are CC BY 4.0.';

export const DATES_NOTE =
  'Board scores on models we track are dated by the model’s release, not by when the board ran them. Lab numbers are dated by their document.';

const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** The citation the site's cite button gives for the almanac as a whole. */
export function citation(built: string): { text: string; bibtex: string } {
  const year = built.slice(0, 4);
  const accessed = longDate(built);
  return {
    text: `Zhou, B. (${year}). Benchmark Almanac. Retrieved ${accessed}, from ${SITE_URL}/`,
    bibtex: [`@misc{zhou${year}benchmarkalmanac,`, `  author = {Zhou, Brian},`, `  title = {Benchmark Almanac},`, `  year = {${year}},`, `  url = {${SITE_URL}/},`, `  note = {Accessed ${accessed}}`, `}`].join('\n'),
  };
}

// ---- example queries --------------------------------------------------------------------------------------
export interface Example {
  id: string;
  label: string;
  sql: string;
}

export const EXAMPLES: Example[] = [
  {
    id: 'apps-agents-drive',
    label: 'Apps that agents drive',
    sql: `-- Which named apps do benchmarks have models operate, and how many benchmarks use each?
select substr(value, length('application:') + 1) as app, count(*) as benchmarks,
  group_concat(b.name, ', ') as names
from facets f join benchmarks b on b.id = f.benchmark
where f.facet = 'environment' and f.value like 'application:%'
group by app
order by benchmarks desc, app
limit 25`,
  },
  {
    id: 'fable-vs-opus',
    label: 'Fable 5.2 against Opus 5.5',
    sql: `-- Where did Claude Fable 5.2 gain most over Claude Opus 5.5, by Anthropic's own numbers?
-- headroom_closed_pct is the share of the gap to 100% that the new model closed.
with best as (
  select model, benchmark, max(value) as score
  from model_scores
  where source = 'card'
  group by model, benchmark
)
select b.name as benchmark, b.area,
       o.score as opus_5_5, f.score as fable_5_2,
       round(f.score - o.score, 1) as gain,
       round(100.0 * (f.score - o.score) / (100 - o.score)) as headroom_closed_pct
from best f
join best o on o.benchmark = f.benchmark and o.model = 'claude-opus-5-5'
join benchmarks b on b.id = f.benchmark
where f.model = 'claude-fable-5-2' and b.unit = '%' and b.better = 'higher'
  and o.score < 100 and b.category <> 'safety-alignment'
order by gain desc
limit 20;`,
  },
  {
    id: 'leaders',
    label: 'Leaders of the most-cited benchmarks',
    sql: `-- Who leads the 20 benchmarks that lab documents cite most, by independent runs?
-- Only benchmarks with an independent score on a model from the last 12 months count,
-- so retired ones like MMLU drop out. A tie goes to the model released first.
with cited as (
  select benchmark, count(distinct card) as lab_documents
  from card_results group by benchmark
), live as (
  select benchmark from model_scores
  where independent = 1 and released >= date('now', '-12 months')
  group by benchmark
), ranked as (
  select *, row_number() over (
    partition by benchmark
    order by case when better = 'lower' then value else -value end, released
  ) as place
  from model_scores
  where independent = 1
)
select benchmark_name as benchmark, model_name as leader, lab_name as lab,
       released, round(value, 1) as score, unit, source, lab_documents
from ranked join cited using (benchmark) join live using (benchmark)
where place = 1
order by lab_documents desc
limit 20;`,
  },
  {
    id: 'most-scored',
    label: 'Benchmarks by number of models',
    sql: `-- Which benchmarks have scores for the most models, and how often do labs cite them?
select ms.benchmark_name as benchmark, ms.area, substr(b.released, 1, 4) as released,
       count(distinct ms.model) as models,
       count(distinct ms.source) as sources,
       (select count(distinct r.card) from card_results r
        where r.benchmark = b.id) as lab_documents
from model_scores ms join benchmarks b on b.id = ms.benchmark
group by ms.benchmark
order by models desc
limit 25;`,
  },
  {
    id: 'harness',
    label: 'Where the harness matters',
    sql: `-- Same model, same board, different harness: where is the spread widest?
select b.name as benchmark, m.name as model, l.name as lab,
       count(distinct s.harness) as harnesses,
       round(max(s.value), 1) as best, round(min(s.value), 1) as worst,
       round(max(s.value) - min(s.value), 1) as spread
from scores s
join benchmarks b on b.id = s.benchmark
join models m on m.id = s.model
left join labs l on l.id = m.lab
where s.source = 'leaderboard' and s.harness is not null and b.unit = '%'
group by s.benchmark, s.model
having harnesses > 1
order by spread desc
limit 25;`,
  },
  {
    id: 'cost',
    label: 'Boards that publish cost',
    sql: `-- Which boards price their runs, and what does a run cost?
select b.name as benchmark, coalesce(bo.cost_per, 'task') as cost_per,
       count(*) as runs_with_cost, count(distinct s.model) as models,
       round(min(s.cost), 3) as cheapest_usd,
       round(max(s.cost), 2) as priciest_usd
from scores s
join benchmarks b on b.id = s.benchmark
join boards bo on bo.benchmark = s.benchmark
where s.source = 'leaderboard' and s.cost > 0
group by s.benchmark
order by runs_with_cost desc
limit 25;`,
  },
  {
    id: 'claims',
    label: 'Lab numbers against boards',
    sql: `-- Where does a lab's own number differ most from the official board?
with lab as (
  select benchmark, model, max(value) as v from model_scores
  where source = 'card' group by benchmark, model
), board as (
  select benchmark, model, max(value) as v from model_scores
  where source = 'leaderboard' group by benchmark, model
)
select b.name as benchmark, m.name as model, l.name as lab,
       round(lab.v, 1) as lab_says, round(board.v, 1) as board_says,
       round(lab.v - board.v, 1) as gap
from lab join board using (benchmark, model)
join benchmarks b on b.id = benchmark
join models m on m.id = model
left join labs l on l.id = m.lab
where b.unit = '%'
order by abs(lab.v - board.v) desc
limit 25;`,
  },
  {
    id: 'task-scores',
    label: 'One task under one setting',
    sql: `-- Compare models on one AesBench task, keeping its other abilities separate.
select label, setting, measure, value, unit, locator, source
from measure_results
where benchmark = 'aesbench' and table_id = 'aesthetic-perception'
  and measure = 'Technical quality' and kind = 'score'
order by value desc, label`,
  },
  {
    id: 'eci',
    label: 'Top models by ECI',
    sql: `-- The 20 models with the highest Epoch Capabilities Index, with the low and high ends of its interval
select m.name as model, l.name as lab, m.released,
       round(e.eci, 1) as eci, round(e.low, 1) as low, round(e.high, 1) as high
from eci e
join models m on m.id = e.model
left join labs l on l.id = m.lab
where e.eci is not null
order by e.eci desc
limit 20;`,
  },
  {
    id: 'noncommercial',
    label: 'Non-commercial sources',
    sql: `-- Boards whose terms allow only non-commercial use
select b.name as benchmark, bo.license, count(s.id) as scores, bo.terms
from boards bo
join benchmarks b on b.id = bo.benchmark
left join scores s on s.benchmark = bo.benchmark and s.source = 'leaderboard'
where bo.noncommercial = 1
group by bo.benchmark
order by scores desc;`,
  },
  {
    id: 'hosted-products',
    label: 'Most-scored hosted products',
    sql: `-- Which hosted AI products appear across the most official leaderboards?
select product_name, maker, kind, backing,
       count(distinct benchmark) as benchmarks,
       count(*) as scored_runs
from product_scores
group by product_id
order by benchmarks desc, scored_runs desc
limit 25;`,
  },
  {
    id: 'shared-rl-gyms',
    label: 'Benchmarks sharing RL gyms',
    sql: `-- Which interactive RL gyms underpin the most cataloged benchmarks?
select gym_name, gym_kind, gym_domain, reward,
       count(*) as benchmarks,
       sum(has_board) as with_boards
from gym_benchmarks
group by gym_id
order by benchmarks desc, gym_name
limit 25;`,
  },
];
