// Vehicle reports identify the tested system by vehicle and software version.
// The Voice Interaction score is out of 23. The adjacent touchscreen score and
// the combined Voice and Touch-Screen score are different evaluations.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const base = 'https://www.autoindex.org.cn/upload/default/';
const tests = [
  ['20250713/3024e5eb9d0e62580b9871b237fe10cb', '问界 M8', '2025款 增程 Ultra 五座版', 'V4.6.1.3'],
  ['20251230/01181e5f1fedd4e1d757c5674bb91f93', '理想 i6', '2025款', '8.0.0'],
  ['20251118/6c0aa72216b1f61118aa58062db00a7f', '东风日产 N7', '2025款 510 MAX', 'NISSAN OS 1.1.0'],
  ['20251118/9cd4467b0d371dfc6fe5a42bab410122', '启源 E07', '2024款 纯电90kWh Max智驾版', 'Tops OS 1.1.0'],
  ['20251118/567b643e6fd1013f995c68ae68e5f388', '阿维塔 06', '2025款 Max 增程版', 'AVATR.OS 4.6.2'],
  ['20251230/d4e200f87e984e1a6056407d8e86dbc4', '腾势 N9', '2026款 旗舰型', '34.1.13.2507227.1'],
];
const board: Leaderboard = {
  benchmark: 'ivista-voice-interaction-2023-revised', static: 'paper',
  feed: base + tests[0][0] + '.pdf', url: 'https://www.autoindex.org.cn/indexmarkzn/indexMark.html?year=2025',
  terms: 'IVISTA publishes production vehicle system versions and individual Voice Interaction scores in its 2025 batch reports.',
  headline: 'Voice Interaction points out of 23 under the revised 2023 protocol. Each row identifies one tested vehicle system.',
  async fetch() {
    const rows: LeaderboardRow[] = [];
    for (const [path, model, trim, version] of tests) {
      if (rows.length) await new Promise(resolve => setTimeout(resolve, 1200));
      const link = base + path + '.pdf';
      const pages = (await pdfText(link)).split('\f').map(p => p.replace(/\s+/g, ' '));
      const info = pages[1];
      const panels = pages.filter(p => p.includes('Voice Interaction Touch Screen Interaction') && p.includes('out of 23 points'));
      const panel = panels[0];
      const score = panel?.match(/Voice Interaction Touch Screen Interaction (\d+(?:\.\d+)?)分 Score:(\d+(?:\.\d+)?) points/);
      if (panels.length !== 1 || !info.includes('System Version') || !info.includes(model) || !info.includes(version) ||
          !panel.includes(model + ' ' + trim + ' 语音交互') || !score || score[1] !== score[2] || +score[1] > 23) {
        throw new Error('Changed IVISTA report for ' + model);
      }
      rows.push({model, score: +score[1], setting: trim + ', ' + version, link});
    }
    return rows;
  },
};
export default board;
