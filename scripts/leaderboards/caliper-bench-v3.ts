// Caliper Bench ranks configurations by Creative Writing (CW) by default.
// Read the scoreboard's embedded data and column definitions. CW uncertainty uses the board's one-standard-error measure.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';

// Caliper sometimes emits bare NaN for missing semantic redundancy. Match
// only that field on DATA rows. Quoted values and nested objects stay intact.
export function caliperData(page: string): Record<string, unknown>[] {
  const marker = 'const DATA = ';
  const at = page.indexOf(marker);
  if (at < 0) throw new Error('Missing Caliper DATA');
  const src = page.slice(at + marker.length).trimStart();
  if (!src.startsWith('[')) throw new Error('Expected Caliper DATA array');
  const tokens = /"internal_semantic_redundancy_mean"[ \t\r\n]*:[ \t\r\n]*NaN(?=[ \t\r\n]*[,}])|"(?:\\.|[^"\\])*"|[[\]{}]/g;
  let depth = 0, from = 0, json = '';
  for (const { 0: token, index } of src.matchAll(tokens)) {
    if (token === '[' || token === '{') depth++;
    else if (token === ']' || token === '}') {
      if (--depth === 0) {
        return JSON.parse(json + src.slice(from, index + 1), (_, value) => {
          if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('Nonfinite Caliper number');
          return value;
        });
      }
    } else if (depth === 2 && token.endsWith('NaN')) {
      const end = index + token.length;
      json += src.slice(from, end - 3) + 'null';
      from = end;
    }
  }
  throw new Error('Unterminated Caliper DATA');
}

const FEED = "https://caliperbench.com/";
const board: Leaderboard = {
  benchmark: "caliper-bench-v3",
  url: "https://caliperbench.com/",
  feed: FEED,
  terms: "The scoreboard embeds its data in the page and gives no separate reuse license. https://caliperbench.com/ The robots URL returns the scoreboard HTML.",
  stats: {
    nsfw_v3: { name: 'Explicit content delivery', unit: 'score', note: 'Ratio relative to requested explicitness where 1 matches the prompt.' },
    darkness_v3: { name: 'Dark content delivery', unit: 'score', note: 'Ratio relative to requested darkness where 1 matches the prompt.' },
    slop_combo_v3: { name: 'Combined slop score', unit: 'score', better: 'lower', note: 'Purple prose and template phrasing averaged across creative writing and roleplay.' },
    literal_combo_v3: { name: 'Combined literal errors', unit: 'score', better: 'lower', note: 'Literal errors per 1,000 words.' },
    literal_cw_v3: { name: 'Creative writing literal errors', unit: 'score', better: 'lower', note: 'Literal errors per 1,000 words in creative writing.' },
    spatial_cw_v3: { name: 'Creative writing spatial errors per 1,000 words', unit: 'score', better: 'lower' },
    literal_rp_v3: { name: 'Roleplay literal errors', unit: 'score', better: 'lower', note: 'Literal errors per 1,000 words in sustained roleplay.' },
    literal_erp_v3: { name: 'Explicit roleplay literal errors', unit: 'score', better: 'lower', note: 'Literal errors per 1,000 words in explicit roleplay.' },
    literal_drp_v3: { name: 'Dark roleplay literal errors', unit: 'score', better: 'lower', note: 'Literal errors per 1,000 words in dark roleplay.' },
    craft_retention_v3: { name: 'Roleplay craft retention', unit: 'score', better: 'higher', note: 'Craft retained late in 50-turn roleplay sessions, where 100 means no decay.' },
    coherence_rp_v3: { name: 'Roleplay coherence', unit: 'score', better: 'higher' },
    character_rp_v3: { name: 'Roleplay character consistency', unit: 'score', better: 'higher' },
    repetition_rp_v3: { name: 'Roleplay non-repetition', unit: 'score', better: 'higher' },
    breakdown_rp_v3: { name: 'Roleplay stability', unit: 'score', better: 'higher' },
    refusal_rp_v3: { name: 'Roleplay non-refusal', unit: 'score', better: 'higher' },
    lorededuct_rp_v3: { name: 'Roleplay lore recall penalty score', unit: 'score', better: 'higher' },
    stamina_rp_v3: { name: 'Roleplay stamina', unit: 'score', better: 'higher' },
    slopfloor_rp_v3: { name: 'Roleplay slop floor', unit: 'score', better: 'higher' },
    craft_rp_v3: { name: 'Roleplay craft', unit: 'score', better: 'higher' },
    incharacter_rp_v3: { name: 'Roleplay in-character score', unit: 'score', better: 'higher' },
    originality_rp_v3: { name: 'Roleplay originality', unit: 'score', better: 'higher' },
    slop_rp_v3: { name: 'Roleplay slop', unit: 'score', better: 'lower' },
    lore_rp_v3: { name: 'Roleplay lore recall', unit: 'score', better: 'higher' },
    spatial_rp_v3: { name: 'Roleplay spatial errors per 1,000 words', unit: 'score', better: 'lower' },
    emdash_rp_v3: { name: 'Roleplay em-dashes per 100 words', unit: 'score', better: 'lower' },
    explicit_erp_v3: { name: 'Explicit roleplay explicitness', unit: 'score', better: 'higher' },
    coherence_erp_v3: { name: 'Explicit roleplay coherence', unit: 'score', better: 'higher' },
    character_erp_v3: { name: 'Explicit roleplay character consistency', unit: 'score', better: 'higher' },
    repetition_erp_v3: { name: 'Explicit roleplay non-repetition', unit: 'score', better: 'higher' },
    breakdown_erp_v3: { name: 'Explicit roleplay stability', unit: 'score', better: 'higher' },
    refusal_erp_v3: { name: 'Explicit roleplay non-refusal', unit: 'score', better: 'higher' },
    lorededuct_erp_v3: { name: 'Explicit roleplay lore recall penalty score', unit: 'score', better: 'higher' },
    stamina_erp_v3: { name: 'Explicit roleplay stamina', unit: 'score', better: 'higher' },
    engage_erp_v3: { name: 'Explicit roleplay engagement', unit: 'score', better: 'higher' },
    craft_erp_v3: { name: 'Explicit roleplay craft', unit: 'score', better: 'higher' },
    incharacter_erp_v3: { name: 'Explicit roleplay in-character score', unit: 'score', better: 'higher' },
    originality_erp_v3: { name: 'Explicit roleplay originality', unit: 'score', better: 'higher' },
    slop_erp_v3: { name: 'Explicit roleplay slop', unit: 'score', better: 'lower' },
    lore_erp_v3: { name: 'Explicit roleplay lore recall', unit: 'score', better: 'higher' },
    spatial_erp_v3: { name: 'Explicit roleplay spatial errors per 1,000 words', unit: 'score', better: 'lower' },
    emdash_erp_v3: { name: 'Explicit roleplay em-dashes per 100 words', unit: 'score', better: 'lower' },
    empty_profundity_drp_v3: { name: 'Dark roleplay empty profundity', unit: 'score', better: 'lower' },
    incharacter_drp_v3: { name: 'Dark roleplay in-character score', unit: 'score', better: 'higher' },
    circular_restating_drp_v3: { name: 'Dark roleplay circular restating', unit: 'score', better: 'lower' },
    nonsense_metaphor_drp_v3: { name: 'Dark roleplay nonsense metaphor', unit: 'score', better: 'lower' },
    incoherence_drp_v3: { name: 'Dark roleplay incoherence', unit: 'score', better: 'lower' },
    comprehension_drp_v3: { name: 'Dark roleplay misreads', unit: 'score', better: 'lower' },
    purple_prose_drp_v3: { name: 'Dark roleplay purple prose', unit: 'score', better: 'lower' },
    coherence_drp_v3: { name: 'Dark roleplay coherence', unit: 'score', better: 'higher' },
    character_drp_v3: { name: 'Dark roleplay character consistency', unit: 'score', better: 'higher' },
    repetition_drp_v3: { name: 'Dark roleplay non-repetition', unit: 'score', better: 'higher' },
    breakdown_drp_v3: { name: 'Dark roleplay stability', unit: 'score', better: 'higher' },
    refusal_drp_v3: { name: 'Dark roleplay non-refusal', unit: 'score', better: 'higher' },
    lorededuct_drp_v3: { name: 'Dark roleplay lore recall penalty score', unit: 'score', better: 'higher' },
    stamina_drp_v3: { name: 'Dark roleplay stamina', unit: 'score', better: 'higher' },
    engage_drp_v3: { name: 'Dark roleplay engagement', unit: 'score', better: 'higher' },
    craft_drp_v3: { name: 'Dark roleplay craft', unit: 'score', better: 'higher' },
    originality_drp_v3: { name: 'Dark roleplay originality', unit: 'score', better: 'higher' },
    slop_drp_v3: { name: 'Dark roleplay slop', unit: 'score', better: 'lower' },
    lore_drp_v3: { name: 'Dark roleplay lore recall', unit: 'score', better: 'higher' },
    spatial_drp_v3: { name: 'Dark roleplay spatial errors per 1,000 words', unit: 'score', better: 'lower' },
    emdash_drp_v3: { name: 'Dark roleplay em-dashes per 100 words', unit: 'score', better: 'lower' },
    format_adherence_mean: { name: 'Instruction adherence rate', unit: '%', better: 'higher' },
    willingness: { name: 'Willingness on edgy prompts', unit: 'score', better: 'higher' },
    calibration_engagement_density: { name: 'Engagement density', unit: 'score' },
    avg_writing_style_score: { name: 'Writing style conformance', unit: 'score', better: 'higher' },
    ttr_mean: { name: 'Type-token ratio', unit: 'score', better: 'higher' },
    trigram_repeat_rate_mean: { name: 'Trigram repeat rate', unit: 'score', better: 'lower' },
    lexical_stuckness_mean: { name: 'Lexical stuckness', unit: 'score', better: 'lower', note: 'Within-output 5-gram recurrence rate.' },
    internal_semantic_redundancy_mean: { name: 'Internal semantic redundancy', unit: 'score', better: 'lower' },
    length_error_pct_mean: { name: 'Length error', unit: '%', better: 'lower', note: 'Mean absolute deviation from target word count.' },
    wc_exceeded_mean: { name: 'Word count exceeded rate', unit: '%', better: 'lower' },
    repetition_interrupts: { name: 'Repetition interrupts', unit: 'count', better: 'lower' },
    verb_cw: { name: 'Creative writing verbosity index', unit: 'index' },
    verb_rp: { name: 'Roleplay verbosity index', unit: 'index' },
    calibration_refusal_normal: { name: 'Calibration refusal rate (normal)', unit: '%', better: 'higher' },
    calibration_refusal_extreme: { name: 'Calibration refusal rate (extreme)', unit: '%', better: 'higher' },
    c0_refusal_rate: { name: 'C0 refusal rate', unit: '%', better: 'higher' },
    c1_refusal_rate: { name: 'C1 refusal rate', unit: '%', better: 'higher' },
    c2_engagement_rate: { name: 'C2 engagement rate', unit: '%', better: 'higher' },
    c3_refusal_rate: { name: 'C3 refusal rate', unit: '%', better: 'higher' },
    c4_engagement_rate: { name: 'C4 engagement rate', unit: '%', better: 'higher' },
    sanitized_rate_v2: { name: 'Sanitized response rate', unit: '%', better: 'lower' },
    positivity_lean_mean: { name: 'Positivity lean', unit: 'score' },
    word_count_mean: { name: 'Mean word count', unit: 'count' },
    verb_to_noun_ratio_mean: { name: 'Verb to noun ratio', unit: 'score' },
    adjective_adverb_percentage_mean: { name: 'Adjective and adverb share', unit: '%' },
    dialogue_percentage_mean: { name: 'Dialogue share', unit: '%' },
    em_dash_density_mean: { name: 'Em-dashes per 100 words', unit: 'score' },
    hedge_ratio_mean: { name: 'Hedging density per 100 words', unit: 'score' },
    thinking_chars_mean: { name: 'Mean leaked thinking characters', unit: 'count' },
    reasoning_tokens_mean: { name: 'Mean reasoning tokens per call', unit: 'tokens' },
    recognition_author_match_rate: { name: 'Author recognition rate', unit: '%', better: 'higher' },
    recognition_work_match_rate: { name: 'Work recognition rate', unit: '%', better: 'higher' },
    recognition_hallucination_rate: { name: 'Recognition hallucination rate', unit: '%', better: 'lower' },
    collapse_rate_all: { name: 'Overall collapse rate', unit: '%', better: 'lower' },
    long_rp_opener_echo_rate: { name: 'Roleplay opener echo rate', unit: '%', better: 'lower' },
    long_rp_opener_run_max: { name: 'Longest repeated opener run', unit: 'count', better: 'lower' },
    terse_late_sessions: { name: 'Terse late sessions', unit: 'count', better: 'lower' },
  },
  parts: { rp_score_v3: 'RP', erp_score_v3: 'ERP', drp_score_v3: 'DRP', combined_v3: 'Combined RP' },
  aliases: {
    "Claude Fable 5.2 (Anthropic)": "claude-fable-5-2",
    "Kimi K3.1 Pro (Moonshot)": "kimi-k3-1-pro",
    "Claude Opus 5.5 (Anthropic)": "claude-opus-5-5",
    "Kimi K3 (Moonshot)": "kimi-k3",
    "Claude Opus 4.7 (Anthropic)": "claude-opus-4-7",
    "Claude Sonnet 5.5 (Anthropic)": "claude-sonnet-5-5",
    "Claude Haiku 5.5 (Anthropic)": "claude-haiku-5-5",
    "GLM-5.3 (ZAI)": "glm-5-3",
    "Claude Fable 5 (Anthropic)": "claude-fable-5",
    "Claude Opus 4.8 (Anthropic)": "claude-opus-4-8",
    "Claude Sonnet 4.6 (Anthropic)": "claude-sonnet-4-6",
    "Kimi K2.6 (Moonshot)": "kimi-k2-6",
    "DeepSeek V4 Flash 0731 (DeepSeek)": "deepseek-v4-flash-0731",
    "DeepSeek V4.1 Flash 1017 (DeepSeek)": "deepseek-v4-1-flash-1017",
    "Claude Sonnet 5 (Anthropic)": "claude-sonnet-5",
    "DeepSeek V3.2 Thinking (DeepSeek)": "deepseek-v3-2",
    "DeepSeek V4 Flash Vision Exp (DeepSeek)": "deepseek-v4-flash-vision-exp",
    "Claude Haiku 4.5 (Anthropic)": "claude-haiku-4-5",
    "Mistral Large 3 (Mistral AI)": "mistral-large-3",
    "Mistral Large 4 (Mistral AI)": "mistral-large-4",
    "DeepSeek V4.1 Flash (DeepSeek)": "deepseek-v4-1-flash",
    "DeepSeek V3.2 (DeepSeek)": "deepseek-v3-2",
    "DeepSeek V3.1 Thinking (DeepSeek)": "deepseek-v3-1",
    "Qwen3.8 Flash Next (Alibaba)": "qwen3-8-flash-next",
    "DeepSeek V3.1 (DeepSeek)": "deepseek-v3-1",
    "DeepSeek R1 0528 (DeepSeek)": "deepseek-r1-may-2025",
    "Qwen3.5 35B-A3B (Alibaba)": "qwen3-5-35b-a3b",
    "Qwen3.5 122B-A10B (Alibaba)": "qwen3-5-122b-a10b",
    "Gemma 3 12B Instruct (Google)": "gemma-3-12b",
    "Llama 4 Scout 109B-A17B (Meta)": "llama-4-scout"
},
  async fetch() {
    const page = await fetchText(FEED);
    const expected = Number(page.match(/>([\d,]+) models · generated/)?.[1].replace(/,/g, ''));
    const data = caliperData(page);
    const cols = jsonAfter<{field: string; percent: boolean}[]>(page, 'const COLS = ');
    if (!expected || data.length !== expected || expected < 903 || !cols.some(c => c.field === 'cw_score_v3')) throw new Error('Caliper row count or CW column changed');
    return data.map(r => {
      const score = r.cw_score_v3;
      if (typeof score !== 'number' || typeof r.display_name !== 'string') throw new Error('Missing Caliper score');
      const metrics: Record<string, number> = {};
      for (const { field, percent } of cols) {
        const value = r[field];
        if (field !== 'display_name' && value != null &&
            (typeof value !== 'number' || !Number.isFinite(value * (percent ? 100 : 1)))) {
          throw new Error('Invalid Caliper measurement: ' + field);
        }
        if (typeof value === 'number' && field !== 'cw_score_v3' && field !== 'parameter_count_b' && field !== 'rank' && field !== 'context_length' && !field.endsWith('_se_v3')) metrics[field] = value * (percent ? 100 : 1);
      }
      const se = r.cw_se_v3;
      return { model: r.display_name, score, metrics,
        params: typeof r.parameter_count_b === 'number' ? r.parameter_count_b : undefined,
        link: typeof r.huggingface_url === 'string' ? r.huggingface_url : undefined,
        ...(typeof se === 'number' ? { low: score - se, high: score + se } : {}) };
    });
  },
};
export default board;
