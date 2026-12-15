// WMT24. Section 7.4, Tables 3–6 and Appendices B, D and E.
// Plain mean of all nine human ESA direction scores from Section 7.4, each a macro-average across domains. The paper gives no overall score. English to German and Japanese to Chinese use a separate MQM scale. The reported run costs cover all eleven directions without test suites.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.wmt-1.1.pdf';
const digest = 'd2025c71e60c60561aeb54380331e57814e45ad5ec95740512656d406a4d0480';
const board: Leaderboard = {
  benchmark: 'wmt24',
  static: 'paper',
  url: 'https://aclanthology.org/2024.wmt-1.1/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Plain mean of all nine human ESA direction scores from Section 7.4, each a macro-average across domains. The paper gives no overall score. English to German and Japanese to Chinese use a separate MQM scale. The reported run costs cover all eleven directions without test suites.",
  costPer: "run",
  aliases: {
    "claude-3-5-sonnet-20240620": "claude-3-5-sonnet",
  },
  parts: {
    "cs_uk": {"name": "Czech to Ukrainian", "unit": "score", "better": "higher", "group": "ESA"},
    "cs_uk_education": {"name": "Education", "unit": "score", "better": "higher", "group": "Czech to Ukrainian · ESA"},
    "cs_uk_news": {"name": "News", "unit": "score", "better": "higher", "group": "Czech to Ukrainian · ESA"},
    "cs_uk_official": {"name": "Official", "unit": "score", "better": "higher", "group": "Czech to Ukrainian · ESA"},
    "cs_uk_personal": {"name": "Personal", "unit": "score", "better": "higher", "group": "Czech to Ukrainian · ESA"},
    "cs_uk_voice": {"name": "Voice", "unit": "score", "better": "higher", "group": "Czech to Ukrainian · ESA"},
    "en_cs": {"name": "English to Czech", "unit": "score", "better": "higher", "group": "ESA"},
    "en_cs_literary": {"name": "Literary", "unit": "score", "better": "higher", "group": "English to Czech · ESA"},
    "en_cs_news": {"name": "News", "unit": "score", "better": "higher", "group": "English to Czech · ESA"},
    "en_cs_social": {"name": "Social", "unit": "score", "better": "higher", "group": "English to Czech · ESA"},
    "en_cs_speech": {"name": "Speech", "unit": "score", "better": "higher", "group": "English to Czech · ESA"},
    "en_es": {"name": "English to Spanish", "unit": "score", "better": "higher", "group": "ESA"},
    "en_es_literary": {"name": "Literary", "unit": "score", "better": "higher", "group": "English to Spanish · ESA"},
    "en_es_news": {"name": "News", "unit": "score", "better": "higher", "group": "English to Spanish · ESA"},
    "en_es_social": {"name": "Social", "unit": "score", "better": "higher", "group": "English to Spanish · ESA"},
    "en_es_speech": {"name": "Speech", "unit": "score", "better": "higher", "group": "English to Spanish · ESA"},
    "en_hi": {"name": "English to Hindi", "unit": "score", "better": "higher", "group": "ESA"},
    "en_hi_literary": {"name": "Literary", "unit": "score", "better": "higher", "group": "English to Hindi · ESA"},
    "en_hi_news": {"name": "News", "unit": "score", "better": "higher", "group": "English to Hindi · ESA"},
    "en_hi_social": {"name": "Social", "unit": "score", "better": "higher", "group": "English to Hindi · ESA"},
    "en_hi_speech": {"name": "Speech", "unit": "score", "better": "higher", "group": "English to Hindi · ESA"},
    "en_is": {"name": "English to Icelandic", "unit": "score", "better": "higher", "group": "ESA"},
    "en_is_literary": {"name": "Literary", "unit": "score", "better": "higher", "group": "English to Icelandic · ESA"},
    "en_is_news": {"name": "News", "unit": "score", "better": "higher", "group": "English to Icelandic · ESA"},
    "en_is_social": {"name": "Social", "unit": "score", "better": "higher", "group": "English to Icelandic · ESA"},
    "en_is_speech": {"name": "Speech", "unit": "score", "better": "higher", "group": "English to Icelandic · ESA"},
    "en_ja": {"name": "English to Japanese", "unit": "score", "better": "higher", "group": "ESA"},
    "en_ja_literary": {"name": "Literary", "unit": "score", "better": "higher", "group": "English to Japanese · ESA"},
    "en_ja_news": {"name": "News", "unit": "score", "better": "higher", "group": "English to Japanese · ESA"},
    "en_ja_social": {"name": "Social", "unit": "score", "better": "higher", "group": "English to Japanese · ESA"},
    "en_ja_speech": {"name": "Speech", "unit": "score", "better": "higher", "group": "English to Japanese · ESA"},
    "en_ru": {"name": "English to Russian", "unit": "score", "better": "higher", "group": "ESA"},
    "en_ru_literary": {"name": "Literary", "unit": "score", "better": "higher", "group": "English to Russian · ESA"},
    "en_ru_news": {"name": "News", "unit": "score", "better": "higher", "group": "English to Russian · ESA"},
    "en_ru_social": {"name": "Social", "unit": "score", "better": "higher", "group": "English to Russian · ESA"},
    "en_ru_speech": {"name": "Speech", "unit": "score", "better": "higher", "group": "English to Russian · ESA"},
    "en_uk": {"name": "English to Ukrainian", "unit": "score", "better": "higher", "group": "ESA"},
    "en_uk_literary": {"name": "Literary", "unit": "score", "better": "higher", "group": "English to Ukrainian · ESA"},
    "en_uk_news": {"name": "News", "unit": "score", "better": "higher", "group": "English to Ukrainian · ESA"},
    "en_uk_social": {"name": "Social", "unit": "score", "better": "higher", "group": "English to Ukrainian · ESA"},
    "en_uk_speech": {"name": "Speech", "unit": "score", "better": "higher", "group": "English to Ukrainian · ESA"},
    "en_zh": {"name": "English to Chinese", "unit": "score", "better": "higher", "group": "ESA"},
    "en_zh_literary": {"name": "Literary", "unit": "score", "better": "higher", "group": "English to Chinese · ESA"},
    "en_zh_news": {"name": "News", "unit": "score", "better": "higher", "group": "English to Chinese · ESA"},
    "en_zh_social": {"name": "Social", "unit": "score", "better": "higher", "group": "English to Chinese · ESA"},
    "en_zh_speech": {"name": "Speech", "unit": "score", "better": "higher", "group": "English to Chinese · ESA"},
  },
  stats: {
    "inputM": {"name": "Full test input tokens", "unit": "millions"},
    "outputM": {"name": "Full test output tokens", "unit": "millions"},
    "cs_uk_first": {"name": "Czech to Ukrainian · first rank", "unit": "count", "better": "lower"},
    "cs_uk_last": {"name": "Czech to Ukrainian · last rank", "unit": "count", "better": "lower"},
    "cs_uk_auto": {"name": "Czech to Ukrainian · AutoRank", "unit": "score", "better": "lower"},
    "cs_uk_mx": {"name": "Czech to Ukrainian · MetricX", "unit": "score", "better": "lower"},
    "cs_uk_kiwi": {"name": "Czech to Ukrainian · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "cs_uk_support": {"name": "Czech to Ukrainian · claimed language support (1 = yes)", "unit": "count"},
    "en_cs_first": {"name": "English to Czech · first rank", "unit": "count", "better": "lower"},
    "en_cs_last": {"name": "English to Czech · last rank", "unit": "count", "better": "lower"},
    "en_cs_auto": {"name": "English to Czech · AutoRank", "unit": "score", "better": "lower"},
    "en_cs_mx": {"name": "English to Czech · MetricX", "unit": "score", "better": "lower"},
    "en_cs_kiwi": {"name": "English to Czech · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "en_cs_support": {"name": "English to Czech · claimed language support (1 = yes)", "unit": "count"},
    "en_de": {"name": "English to German · signed MQM", "unit": "score", "better": "higher", "note": "Macro-average over domains. Less negative is better."},
    "en_de_first": {"name": "English to German · first rank", "unit": "count", "better": "lower"},
    "en_de_last": {"name": "English to German · last rank", "unit": "count", "better": "lower"},
    "en_de_auto": {"name": "English to German · AutoRank", "unit": "score", "better": "lower"},
    "en_de_mx": {"name": "English to German · MetricX", "unit": "score", "better": "lower"},
    "en_de_kiwi": {"name": "English to German · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "en_de_support": {"name": "English to German · claimed language support (1 = yes)", "unit": "count"},
    "en_de_literary": {"name": "English to German · literary signed MQM", "unit": "score", "better": "higher"},
    "en_de_news": {"name": "English to German · news signed MQM", "unit": "score", "better": "higher"},
    "en_de_social": {"name": "English to German · social signed MQM", "unit": "score", "better": "higher"},
    "en_de_speech": {"name": "English to German · speech signed MQM", "unit": "score", "better": "higher"},
    "en_es_first": {"name": "English to Spanish · first rank", "unit": "count", "better": "lower"},
    "en_es_last": {"name": "English to Spanish · last rank", "unit": "count", "better": "lower"},
    "en_es_auto": {"name": "English to Spanish · AutoRank", "unit": "score", "better": "lower"},
    "en_es_mx": {"name": "English to Spanish · MetricX", "unit": "score", "better": "lower"},
    "en_es_kiwi": {"name": "English to Spanish · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "en_es_support": {"name": "English to Spanish · claimed language support (1 = yes)", "unit": "count"},
    "en_hi_first": {"name": "English to Hindi · first rank", "unit": "count", "better": "lower"},
    "en_hi_last": {"name": "English to Hindi · last rank", "unit": "count", "better": "lower"},
    "en_hi_auto": {"name": "English to Hindi · AutoRank", "unit": "score", "better": "lower"},
    "en_hi_mx": {"name": "English to Hindi · MetricX", "unit": "score", "better": "lower"},
    "en_hi_kiwi": {"name": "English to Hindi · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "en_hi_support": {"name": "English to Hindi · claimed language support (1 = yes)", "unit": "count"},
    "en_is_first": {"name": "English to Icelandic · first rank", "unit": "count", "better": "lower"},
    "en_is_last": {"name": "English to Icelandic · last rank", "unit": "count", "better": "lower"},
    "en_is_auto": {"name": "English to Icelandic · AutoRank", "unit": "score", "better": "lower"},
    "en_is_mx": {"name": "English to Icelandic · MetricX", "unit": "score", "better": "lower"},
    "en_is_kiwi": {"name": "English to Icelandic · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "en_is_support": {"name": "English to Icelandic · claimed language support (1 = yes)", "unit": "count"},
    "en_ja_first": {"name": "English to Japanese · first rank", "unit": "count", "better": "lower"},
    "en_ja_last": {"name": "English to Japanese · last rank", "unit": "count", "better": "lower"},
    "en_ja_auto": {"name": "English to Japanese · AutoRank", "unit": "score", "better": "lower"},
    "en_ja_mx": {"name": "English to Japanese · MetricX", "unit": "score", "better": "lower"},
    "en_ja_kiwi": {"name": "English to Japanese · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "en_ja_support": {"name": "English to Japanese · claimed language support (1 = yes)", "unit": "count"},
    "en_ru_first": {"name": "English to Russian · first rank", "unit": "count", "better": "lower"},
    "en_ru_last": {"name": "English to Russian · last rank", "unit": "count", "better": "lower"},
    "en_ru_auto": {"name": "English to Russian · AutoRank", "unit": "score", "better": "lower"},
    "en_ru_mx": {"name": "English to Russian · MetricX", "unit": "score", "better": "lower"},
    "en_ru_kiwi": {"name": "English to Russian · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "en_ru_support": {"name": "English to Russian · claimed language support (1 = yes)", "unit": "count"},
    "en_uk_first": {"name": "English to Ukrainian · first rank", "unit": "count", "better": "lower"},
    "en_uk_last": {"name": "English to Ukrainian · last rank", "unit": "count", "better": "lower"},
    "en_uk_auto": {"name": "English to Ukrainian · AutoRank", "unit": "score", "better": "lower"},
    "en_uk_mx": {"name": "English to Ukrainian · MetricX", "unit": "score", "better": "lower"},
    "en_uk_kiwi": {"name": "English to Ukrainian · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "en_uk_support": {"name": "English to Ukrainian · claimed language support (1 = yes)", "unit": "count"},
    "en_zh_first": {"name": "English to Chinese · first rank", "unit": "count", "better": "lower"},
    "en_zh_last": {"name": "English to Chinese · last rank", "unit": "count", "better": "lower"},
    "en_zh_auto": {"name": "English to Chinese · AutoRank", "unit": "score", "better": "lower"},
    "en_zh_mx": {"name": "English to Chinese · MetricX", "unit": "score", "better": "lower"},
    "en_zh_kiwi": {"name": "English to Chinese · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "en_zh_support": {"name": "English to Chinese · claimed language support (1 = yes)", "unit": "count"},
    "ja_zh": {"name": "Japanese to Chinese · signed MQM", "unit": "score", "better": "higher", "note": "Macro-average over domains. Less negative is better."},
    "ja_zh_first": {"name": "Japanese to Chinese · first rank", "unit": "count", "better": "lower"},
    "ja_zh_last": {"name": "Japanese to Chinese · last rank", "unit": "count", "better": "lower"},
    "ja_zh_auto": {"name": "Japanese to Chinese · AutoRank", "unit": "score", "better": "lower"},
    "ja_zh_mx": {"name": "Japanese to Chinese · MetricX", "unit": "score", "better": "lower"},
    "ja_zh_kiwi": {"name": "Japanese to Chinese · CometKiwi", "unit": "score", "better": "higher", "note": "Positive convention from the preliminary ranking. Appendix D shows its negative rounded to one decimal."},
    "ja_zh_support": {"name": "Japanese to Chinese · claimed language support (1 = yes)", "unit": "count"},
    "ja_zh_literary": {"name": "Japanese to Chinese · literary signed MQM", "unit": "score", "better": "higher"},
    "ja_zh_news": {"name": "Japanese to Chinese · news signed MQM", "unit": "score", "better": "higher"},
    "ja_zh_speech": {"name": "Japanese to Chinese · speech signed MQM", "unit": "score", "better": "higher"},
    "deMqm": {"name": "English to German · metrics task MQM", "unit": "score", "better": "lower", "note": "The metrics task reports positive average error counts in its Table 5."},
    "esMqm": {"name": "English to Spanish · metrics task MQM", "unit": "score", "better": "lower"},
    "jaMqm": {"name": "Japanese to Chinese · metrics task MQM", "unit": "score", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2024.wmt-1.8.pdf'))).digest('hex') !== 'd2d4b6e9beb31bedc662a5d5a9eebcd741fe89d4563d4cab3fd040332c4ef4a8') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2024.wmt-1.12.pdf'))).digest('hex') !== 'd63728de2667be1d6c51d2e875c3663be61f957abe10c26d064a96867416f3b1') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2024.wmt-1.19.pdf'))).digest('hex') !== '7681b8cbd3d7fe5053471814124eb1a8aafab6667419be80e8e4fbb43b05301d') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/wmt-conference/wmt-collect-translations/704b3825730f93a3ee3a0fda44af9414937b6d5a/README.md'))).digest('hex') !== '6ab25296cec4f48b20e676105a0517b7a56c0305acee7ab7ab306c155dcbdbf2') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/wmt-conference/wmt-collect-translations/704b3825730f93a3ee3a0fda44af9414937b6d5a/tools/prompts.py'))).digest('hex') !== 'd10443c881d5182509958fcc57022883f7f1ea2e04e1dbbd599aadf9401f57c8') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/wmt-conference/wmt-collect-translations/704b3825730f93a3ee3a0fda44af9414937b6d5a/tools/models/anthropic.py'))).digest('hex') !== 'a3fae52c164ddad146e6da01a8a8a08103669d0f6cb33ba0365c07748b9dd444') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/wmt-conference/wmt-collect-translations/704b3825730f93a3ee3a0fda44af9414937b6d5a/tools/models/openai.py'))).digest('hex') !== '1385e44f2bf54de73c6eb007725beaa3550d73fb52f40810da95cc66ebaf32af') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/wmt-conference/wmt-collect-translations/704b3825730f93a3ee3a0fda44af9414937b6d5a/main.py'))).digest('hex') !== '290f7e9dd27c35e225652bc6578757c71d8255b2d8cf67d487555d86ba49e7c7') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2024.wmt-1.2.pdf'))).digest('hex') !== 'eb74c2378639cd5976e4f9eb15f5f931b0dfde0629f6336045d0c6c15b237a7b') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "claude-3-5-sonnet-20240620", "score": 89.28, "setting": "Claude-3.5, paragraph translation, three-shot conversation, temperature 0, 2,000 output token limit", "cost": 31.9, "metrics": {"cs_uk": 93, "cs_uk_education": 90.4, "cs_uk_news": 91.7, "cs_uk_official": 95.3, "cs_uk_personal": 95.4, "cs_uk_voice": 92.2, "cs_uk_first": 1, "cs_uk_last": 2, "cs_uk_auto": 1.7, "cs_uk_mx": 1, "cs_uk_kiwi": 0.683, "cs_uk_support": 0, "en_cs": 91.2, "en_cs_literary": 91.2, "en_cs_news": 94.9, "en_cs_social": 91.6, "en_cs_speech": 87.2, "en_cs_first": 2, "en_cs_last": 3, "en_cs_auto": 2.1, "en_cs_mx": 2.4, "en_cs_kiwi": 0.693, "en_cs_support": 0, "en_de": -2.4, "en_de_literary": -1.1, "en_de_news": -1, "en_de_social": -1.2, "en_de_speech": -6, "en_de_first": 2, "en_de_last": 12, "en_de_auto": 1.9, "en_de_mx": 1.4, "en_de_kiwi": 0.695, "en_de_support": 1, "en_es": 88.8, "en_es_literary": 91.5, "en_es_news": 92.8, "en_es_social": 90.4, "en_es_speech": 80.5, "en_es_first": 3, "en_es_last": 8, "en_es_auto": 2.1, "en_es_mx": 2.6, "en_es_kiwi": 0.705, "en_es_support": 1, "en_hi": 90.2, "en_hi_literary": 95.4, "en_hi_news": 93.6, "en_hi_social": 91, "en_hi_speech": 81.1, "en_hi_first": 3, "en_hi_last": 3, "en_hi_auto": 1.2, "en_hi_mx": 3.3, "en_hi_kiwi": 0.649, "en_hi_support": 0, "en_is": 81.9, "en_is_literary": 80.2, "en_is_news": 83.9, "en_is_social": 87.2, "en_is_speech": 76.4, "en_is_first": 2, "en_is_last": 3, "en_is_auto": 2.3, "en_is_mx": 3.6, "en_is_kiwi": 0.697, "en_is_support": 0, "en_ja": 90.8, "en_ja_literary": 91.4, "en_ja_news": 92.8, "en_ja_social": 91.3, "en_ja_speech": 87.6, "en_ja_first": 4, "en_ja_last": 5, "en_ja_auto": 1.5, "en_ja_mx": 2.3, "en_ja_kiwi": 0.744, "en_ja_support": 1, "en_ru": 88.2, "en_ru_literary": 94.1, "en_ru_news": 93.1, "en_ru_social": 85.7, "en_ru_speech": 80, "en_ru_first": 3, "en_ru_last": 4, "en_ru_auto": 2, "en_ru_mx": 3, "en_ru_kiwi": 0.706, "en_ru_support": 1, "en_uk": 90.5, "en_uk_literary": 93.2, "en_uk_news": 93.9, "en_uk_social": 92.2, "en_uk_speech": 82.7, "en_uk_first": 1, "en_uk_last": 2, "en_uk_auto": 2, "en_uk_mx": 3, "en_uk_kiwi": 0.693, "en_uk_support": 1, "en_zh": 88.9, "en_zh_literary": 92, "en_zh_news": 90.8, "en_zh_social": 89.5, "en_zh_speech": 83.4, "en_zh_first": 6, "en_zh_last": 7, "en_zh_auto": 1.7, "en_zh_mx": 3, "en_zh_kiwi": 0.703, "en_zh_support": 1, "ja_zh": -1.4, "ja_zh_literary": -0.5, "ja_zh_news": -0.8, "ja_zh_speech": -3, "ja_zh_first": 1, "ja_zh_last": 3, "ja_zh_auto": 1.7, "ja_zh_mx": 3.5, "ja_zh_kiwi": 0.603, "ja_zh_support": 1, "inputM": 5.5, "outputM": 1, "deMqm": 2.28, "esMqm": 0.26, "jaMqm": 1.22}, "link": "https://aclanthology.org/2024.wmt-1.1.pdf#page=15"},
      {"model": "Unbabel-Tower70B", "score": 88.96, "setting": "Tower v2 70B, paragraph translation, two-step MBR and tuned reranking from 100 samples", "params": 70, "metrics": {"cs_uk": 92.2, "cs_uk_education": 86.8, "cs_uk_news": 93.5, "cs_uk_official": 94.8, "cs_uk_personal": 94.1, "cs_uk_voice": 91.8, "cs_uk_first": 3, "cs_uk_last": 4, "cs_uk_auto": 1, "cs_uk_mx": 0.9, "cs_uk_kiwi": 0.719, "cs_uk_support": 1, "en_cs": 91.6, "en_cs_literary": 91.7, "en_cs_news": 94.1, "en_cs_social": 93.3, "en_cs_speech": 87.5, "en_cs_first": 2, "en_cs_last": 2, "en_cs_auto": 1, "en_cs_mx": 1.8, "en_cs_kiwi": 0.732, "en_cs_support": 1, "en_de": -1.9, "en_de_literary": -1.4, "en_de_news": -2, "en_de_social": -0.8, "en_de_speech": -3.5, "en_de_first": 2, "en_de_last": 9, "en_de_auto": 1, "en_de_mx": 1.1, "en_de_kiwi": 0.723, "en_de_support": 1, "en_es": 88.9, "en_es_literary": 86.2, "en_es_news": 93.7, "en_es_social": 91.1, "en_es_speech": 84.6, "en_es_first": 5, "en_es_last": 9, "en_es_auto": 1, "en_es_mx": 1.9, "en_es_kiwi": 0.745, "en_es_support": 1, "en_hi": 90.5, "en_hi_literary": 90.9, "en_hi_news": 92.7, "en_hi_social": 90.7, "en_hi_speech": 87.7, "en_hi_first": 1, "en_hi_last": 4, "en_hi_auto": 1, "en_hi_mx": 3.1, "en_hi_kiwi": 0.657, "en_hi_support": 1, "en_is": 80.2, "en_is_literary": 76.6, "en_is_news": 80.6, "en_is_social": 84.3, "en_is_speech": 79.2, "en_is_first": 4, "en_is_last": 4, "en_is_auto": 1, "en_is_mx": 2.5, "en_is_kiwi": 0.74, "en_is_support": 1, "en_ja": 89.7, "en_ja_literary": 88.2, "en_ja_news": 91.6, "en_ja_social": 89.8, "en_ja_speech": 89.2, "en_ja_first": 7, "en_ja_last": 7, "en_ja_auto": 1, "en_ja_mx": 2, "en_ja_kiwi": 0.762, "en_ja_support": 1, "en_ru": 88.1, "en_ru_literary": 87.5, "en_ru_news": 91.2, "en_ru_social": 90.6, "en_ru_speech": 83.2, "en_ru_first": 3, "en_ru_last": 5, "en_ru_auto": 1, "en_ru_mx": 2.4, "en_ru_kiwi": 0.742, "en_ru_support": 1, "en_uk": 89.8, "en_uk_literary": 92.5, "en_uk_news": 92.8, "en_uk_social": 91.1, "en_uk_speech": 82.9, "en_uk_first": 1, "en_uk_last": 2, "en_uk_auto": 1, "en_uk_mx": 2.2, "en_uk_kiwi": 0.732, "en_uk_support": 1, "en_zh": 89.6, "en_zh_literary": 90, "en_zh_news": 92.3, "en_zh_social": 90.2, "en_zh_speech": 85.8, "en_zh_first": 2, "en_zh_last": 4, "en_zh_auto": 1, "en_zh_mx": 2.3, "en_zh_kiwi": 0.726, "en_zh_support": 1, "ja_zh": -1.9, "ja_zh_literary": -1, "ja_zh_news": -1.2, "ja_zh_speech": -3.5, "ja_zh_first": 4, "ja_zh_last": 8, "ja_zh_auto": 1, "ja_zh_mx": 3.2, "ja_zh_kiwi": 0.622, "ja_zh_support": 1, "deMqm": 1.65, "esMqm": 0.2, "jaMqm": 1.69}, "link": "https://aclanthology.org/2024.wmt-1.1.pdf#page=15"},
      {"model": "GPT-4", "score": 85.89, "setting": "Paragraph translation, three-shot conversation, temperature 0", "cost": 240.4, "metrics": {"cs_uk": 88.6, "cs_uk_education": 83.2, "cs_uk_news": 87.9, "cs_uk_official": 89, "cs_uk_personal": 92.4, "cs_uk_voice": 90.3, "cs_uk_first": 7, "cs_uk_last": 9, "cs_uk_auto": 2, "cs_uk_mx": 1.4, "cs_uk_kiwi": 0.677, "cs_uk_support": 0, "en_cs": 87.7, "en_cs_literary": 85.2, "en_cs_news": 89.5, "en_cs_social": 90.1, "en_cs_speech": 86.1, "en_cs_first": 6, "en_cs_last": 8, "en_cs_auto": 2.6, "en_cs_mx": 2.9, "en_cs_kiwi": 0.682, "en_cs_support": 0, "en_de": -1.6, "en_de_literary": -0.7, "en_de_news": -1.4, "en_de_social": -0.9, "en_de_speech": -3.6, "en_de_first": 1, "en_de_last": 11, "en_de_auto": 1.8, "en_de_mx": 1.4, "en_de_kiwi": 0.7, "en_de_support": 1, "en_es": 91.9, "en_es_literary": 93.5, "en_es_news": 94, "en_es_social": 93.2, "en_es_speech": 87, "en_es_first": 3, "en_es_last": 4, "en_es_auto": 1.9, "en_es_mx": 2.5, "en_es_kiwi": 0.712, "en_es_support": 1, "en_hi": 88.5, "en_hi_literary": 89.9, "en_hi_news": 90.4, "en_hi_social": 89.2, "en_hi_speech": 84.4, "en_hi_first": 6, "en_hi_last": 6, "en_hi_auto": 2.1, "en_hi_mx": 4.5, "en_hi_kiwi": 0.628, "en_hi_support": 0, "en_is": 66.3, "en_is_literary": 66.5, "en_is_news": 65.5, "en_is_social": 69.5, "en_is_speech": 63.9, "en_is_first": 8, "en_is_last": 9, "en_is_auto": 3.4, "en_is_mx": 4.7, "en_is_kiwi": 0.673, "en_is_support": 1, "en_ja": 90.8, "en_ja_literary": 91.9, "en_ja_news": 91.3, "en_ja_social": 89.9, "en_ja_speech": 90.1, "en_ja_first": 4, "en_ja_last": 4, "en_ja_auto": 1.7, "en_ja_mx": 2.7, "en_ja_kiwi": 0.74, "en_ja_support": 1, "en_ru": 85, "en_ru_literary": 89.3, "en_ru_news": 85.4, "en_ru_social": 84.6, "en_ru_speech": 80.7, "en_ru_first": 6, "en_ru_last": 9, "en_ru_auto": 2.3, "en_ru_mx": 3.4, "en_ru_kiwi": 0.703, "en_ru_support": 1, "en_uk": 84.6, "en_uk_literary": 81.2, "en_uk_news": 90.3, "en_uk_social": 84.5, "en_uk_speech": 82.4, "en_uk_first": 5, "en_uk_last": 9, "en_uk_auto": 2.3, "en_uk_mx": 3.3, "en_uk_kiwi": 0.682, "en_uk_support": 1, "en_zh": 89.6, "en_zh_literary": 88.7, "en_zh_news": 91.2, "en_zh_social": 90.3, "en_zh_speech": 88.4, "en_zh_first": 1, "en_zh_last": 1, "en_zh_auto": 2, "en_zh_mx": 3.3, "en_zh_kiwi": 0.693, "en_zh_support": 1, "ja_zh": -1.7, "ja_zh_literary": -1, "ja_zh_news": -0.8, "ja_zh_speech": -3.2, "ja_zh_first": 3, "ja_zh_last": 5, "ja_zh_auto": 2.1, "ja_zh_mx": 3.8, "ja_zh_kiwi": 0.597, "ja_zh_support": 1, "inputM": 5.9, "outputM": 1, "deMqm": 1.58, "esMqm": 0.12, "jaMqm": 1.45}, "link": "https://aclanthology.org/2024.wmt-1.1.pdf#page=15"},
      {"model": "IOL-Research", "score": 84.14, "setting": "Qwen1.5-14B with continued pretraining, supervised fine-tuning and transductive ensembling, paragraph translation", "params": 14, "metrics": {"cs_uk": 90.2, "cs_uk_education": 80.8, "cs_uk_news": 89.9, "cs_uk_official": 92.7, "cs_uk_personal": 94.6, "cs_uk_voice": 93, "cs_uk_first": 5, "cs_uk_last": 5, "cs_uk_auto": 1.9, "cs_uk_mx": 1.3, "cs_uk_kiwi": 0.681, "cs_uk_support": 1, "en_cs": 86.5, "en_cs_literary": 84.7, "en_cs_news": 90.4, "en_cs_social": 86.3, "en_cs_speech": 84.5, "en_cs_first": 8, "en_cs_last": 9, "en_cs_auto": 2.8, "en_cs_mx": 3, "en_cs_kiwi": 0.676, "en_cs_support": 1, "en_de": -2.5, "en_de_literary": -2, "en_de_news": -1.7, "en_de_social": -1.6, "en_de_speech": -4.9, "en_de_first": 10, "en_de_last": 12, "en_de_auto": 2.3, "en_de_mx": 1.6, "en_de_kiwi": 0.692, "en_de_support": 1, "en_es": 91.4, "en_es_literary": 96.3, "en_es_news": 92.5, "en_es_social": 90.9, "en_es_speech": 86, "en_es_first": 4, "en_es_last": 7, "en_es_auto": 2.3, "en_es_mx": 2.8, "en_es_kiwi": 0.701, "en_es_support": 1, "en_hi": 87.2, "en_hi_literary": 87.2, "en_hi_news": 88.9, "en_hi_social": 87.7, "en_hi_speech": 84.9, "en_hi_first": 8, "en_hi_last": 8, "en_hi_auto": 2.1, "en_hi_mx": 4.3, "en_hi_kiwi": 0.622, "en_hi_support": 1, "en_is": 58, "en_is_literary": 49.4, "en_is_news": 59.6, "en_is_social": 61.4, "en_is_speech": 61.4, "en_is_first": 10, "en_is_last": 10, "en_is_auto": 4.3, "en_is_mx": 5.7, "en_is_kiwi": 0.655, "en_is_support": 1, "en_ja": 89.7, "en_ja_literary": 91, "en_ja_news": 90.6, "en_ja_social": 90.3, "en_ja_speech": 86.9, "en_ja_first": 8, "en_ja_last": 8, "en_ja_auto": 2.3, "en_ja_mx": 3.1, "en_ja_kiwi": 0.724, "en_ja_support": 1, "en_ru": 82.1, "en_ru_literary": 84.8, "en_ru_news": 86.4, "en_ru_social": 84.2, "en_ru_speech": 73.1, "en_ru_first": 10, "en_ru_last": 10, "en_ru_auto": 2.6, "en_ru_mx": 3.7, "en_ru_kiwi": 0.694, "en_ru_support": 1, "en_uk": 83.2, "en_uk_literary": 80.6, "en_uk_news": 90.2, "en_uk_social": 83.1, "en_uk_speech": 78.8, "en_uk_first": 7, "en_uk_last": 9, "en_uk_auto": 2.4, "en_uk_mx": 3.4, "en_uk_kiwi": 0.675, "en_uk_support": 1, "en_zh": 89, "en_zh_literary": 91, "en_zh_news": 90.8, "en_zh_social": 88.3, "en_zh_speech": 86.1, "en_zh_first": 6, "en_zh_last": 6, "en_zh_auto": 1.8, "en_zh_mx": 3.1, "en_zh_kiwi": 0.7, "en_zh_support": 1, "ja_zh": -2.4, "ja_zh_literary": -1.4, "ja_zh_news": -1.1, "ja_zh_speech": -4.8, "ja_zh_first": 6, "ja_zh_last": 8, "ja_zh_auto": 2.2, "ja_zh_mx": 3.9, "ja_zh_kiwi": 0.593, "ja_zh_support": 1, "deMqm": 2.39, "esMqm": 0.57, "jaMqm": 2.1}, "link": "https://aclanthology.org/2024.wmt-1.1.pdf#page=15"},
      {"model": "IKUN-C", "score": 75.09, "setting": "Constrained Mistral-7B-v0.3, 60K pretraining steps, one epoch of rank-64 LoRA, sentence translation", "params": 7, "metrics": {"cs_uk": 82.6, "cs_uk_education": 79.6, "cs_uk_news": 70, "cs_uk_official": 87.2, "cs_uk_personal": 88.4, "cs_uk_voice": 87.8, "cs_uk_first": 12, "cs_uk_last": 12, "cs_uk_auto": 3, "cs_uk_mx": 2.4, "cs_uk_kiwi": 0.648, "cs_uk_support": 1, "en_cs": 75.4, "en_cs_literary": 70.5, "en_cs_news": 77.7, "en_cs_social": 77.5, "en_cs_speech": 75.7, "en_cs_first": 16, "en_cs_last": 16, "en_cs_auto": 4.7, "en_cs_mx": 4.3, "en_cs_kiwi": 0.618, "en_cs_support": 1, "en_de": -6.1, "en_de_literary": -7.6, "en_de_news": -3.4, "en_de_social": -3.3, "en_de_speech": -9.9, "en_de_first": 18, "en_de_last": 18, "en_de_auto": 3.8, "en_de_mx": 2, "en_de_kiwi": 0.641, "en_de_support": 1, "en_es": 80.4, "en_es_literary": 83.3, "en_es_news": 85.6, "en_es_social": 79, "en_es_speech": 73.6, "en_es_first": 12, "en_es_last": 13, "en_es_auto": 3.4, "en_es_mx": 3.5, "en_es_kiwi": 0.666, "en_es_support": 1, "en_hi": 70.7, "en_hi_literary": 71.2, "en_hi_news": 59.2, "en_hi_social": 80.2, "en_hi_speech": 72.4, "en_hi_first": 11, "en_hi_last": 11, "en_hi_auto": 5.5, "en_hi_mx": 7.1, "en_hi_kiwi": 0.499, "en_hi_support": 1, "en_is": 65.2, "en_is_literary": 59.6, "en_is_news": 68.2, "en_is_social": 69.3, "en_is_speech": 63.8, "en_is_first": 8, "en_is_last": 9, "en_is_auto": 3.7, "en_is_mx": 4.9, "en_is_kiwi": 0.657, "en_is_support": 1, "en_ja": 81.7, "en_ja_literary": 77.5, "en_ja_news": 88.5, "en_ja_social": 81.2, "en_ja_speech": 79.8, "en_ja_first": 13, "en_ja_last": 13, "en_ja_auto": 3.9, "en_ja_mx": 4.3, "en_ja_kiwi": 0.669, "en_ja_support": 1, "en_ru": 69.8, "en_ru_literary": 65.1, "en_ru_news": 78.3, "en_ru_social": 72.9, "en_ru_speech": 62.6, "en_ru_first": 14, "en_ru_last": 14, "en_ru_auto": 3.9, "en_ru_mx": 4.7, "en_ru_kiwi": 0.649, "en_ru_support": 1, "en_uk": 67.9, "en_uk_literary": 65.2, "en_uk_news": 69, "en_uk_social": 68.3, "en_uk_speech": 69.2, "en_uk_first": 11, "en_uk_last": 11, "en_uk_auto": 3.9, "en_uk_mx": 4.7, "en_uk_kiwi": 0.622, "en_uk_support": 1, "en_zh": 82.1, "en_zh_literary": 81, "en_zh_news": 85.9, "en_zh_social": 83.1, "en_zh_speech": 78.6, "en_zh_first": 13, "en_zh_last": 13, "en_zh_auto": 3.5, "en_zh_mx": 4.2, "en_zh_kiwi": 0.624, "en_zh_support": 1, "ja_zh": -7.7, "ja_zh_literary": -5.1, "ja_zh_news": -3.4, "ja_zh_speech": -14.4, "ja_zh_first": 14, "ja_zh_last": 14, "ja_zh_auto": 5.5, "ja_zh_mx": 6.2, "ja_zh_kiwi": 0.519, "ja_zh_support": 1, "deMqm": 5.07, "jaMqm": 6.6}, "link": "https://aclanthology.org/2024.wmt-1.1.pdf#page=15"},
    ];
    return checked(rows, 5);
  },
};
export default board;
