// Reference 14. Six prompts across all 44 tickets. The separate optimization
// experiment uses 30 tickets for search and 14 for testing. Keep those off this board.
import { text } from '../lib/html.ts';
import { costStudy } from '../lib/boards/anthropic-cost-study.ts';

export default costStudy(
  'customer-support-tickets-anthropic', 'audit-prompts-against-the-current-model',
  'Anthropic averaged correct decisions across 44 tickets and six prompts. It priced each ticket in US cents.',
  [
    'Support-desk prompt-audit evaluation: What was measured: An Anthropic-constructed set of 44 support tickets with deterministic grading, run in early August 2026 and reported on August 8, 2026, under six system prompts',
    'averaged over the six prompts and 44 tickets. Results, Claude Opus 5: On Claude Opus 5, the prompts written for Claude Opus 4.8',
    'the chart’s rounded costs, 3.43 and 2.93 US cents per ticket, give 14.6%), and Claude Opus 5 resolved 97% of tickets correctly, up from 92%.',
  ],
  (html) => {
    // Each accessible point names its model and prompt next to its own cost and score.
    // The prose rounds Opus 5's original score from 91.7% to 92%.
    const chart = [...html.matchAll(/<figure\b[\s\S]*?<\/figure>/gi)]
      .map(m => m[0]).filter(f => f.includes('Opus 4.8 to Opus 5, in order') && f.includes('Sonnet 4.6 to Sonnet 5, in order'));
    if (chart.length !== 1) throw new Error('Support prompt chart changed');
    const expected = [
      'Opus 4.8, old prompt', 'Opus 5, same prompt', 'Opus 5, audited prompt',
      'Sonnet 4.6, old prompt', 'Sonnet 5, same prompt', 'Sonnet 5, audited prompt',
    ];
    const reviewed = ['2.52/89.4', '3.43/91.7', '2.93/97.0', '1.72/81.1', '1.61/83.9', '1.38/85.6'];
    const points = [...chart[0].matchAll(/<g role="listitem">([\s\S]*?)<\/g>/g)].filter(([, s]) => s.includes('of tickets resolved correctly'));
    if (points.length !== expected.length) throw new Error('Check support prompt series');
    return points.map(([, point], i) => {
      const [name, kind] = expected[i].split(', ');
      const label = point.match(/aria-label="(\d+\.\d{2}) US cents per ticket, (\d+\.\d+)% of tickets resolved correctly"/);
      if (text(point) !== expected[i] || !label || label[1] + '/' + label[2] !== reviewed[i]) throw new Error('Unrecognized support prompt point');
      const legacy = i < 3 ? 'Opus 4.8' : 'Sonnet 4.6';
      const setting = kind === 'audited prompt' ? 'Audited prompts' : 'Original prompts for ' + legacy;
      return { model: 'Claude ' + name, setting, score: Number(label[2]), cost: Number(label[1].replace('.', '')) / 10000, preserveCostPrecision: true as const };
    });
  },
);
