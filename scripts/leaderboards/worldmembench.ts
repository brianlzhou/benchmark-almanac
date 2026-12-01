// WorldMemBench (Zhejiang University et al.): memory benchmark for video world models across 260 static and dynamic scenes.
// Reads the structured WMB_RESULTS payload from the makers' project page.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://zju-real.github.io/WorldMemBench/assets/results-data.js';

interface WmbResults {
  models: { id: string; name: string }[];
  metrics: { id: string; label: string; group: string; direction: 'high' | 'low'; values: number[] }[];
}

const STATIC_IDS = [
  'human_identity',
  'human_appearance',
  'object_appearance',
  'object_geometry',
  'environment_visible_memory',
  'environment_depth_fidelity',
  'environment_scene_reconstruction',
];

const board: Leaderboard = {
  benchmark: 'worldmembench',
  url: 'https://zju-real.github.io/WorldMemBench/#leaderboard',
  feed: FEED,
  terms: 'Published on the public ZJU-REAL/WorldMemBench GitHub Pages site.',
  static: 'paper',
  headline: 'Equal-weight mean of the static memory average (7 static metrics) and overall dynamic memory score (0 to 1, higher is better). All 16 published metrics are stored alongside it.',
  parts: {
    staticMemory: { name: 'Static memory', group: 'Track', unit: 'score', better: 'higher', note: 'Mean of the seven static revisit memory metrics across 200 static scenes.' },
    dynamicMemory: { name: 'Dynamic memory', group: 'Track', unit: 'score', better: 'higher', note: 'Overall dynamic memory score across 60 dynamic event scenes.' },
  },
  stats: {
    imagingQuality: { name: 'Imaging quality', unit: 'score', better: 'higher' },
    aestheticQuality: { name: 'Aesthetic quality', unit: 'score', better: 'higher' },
    humanIdentity: { name: 'Human identity', unit: 'score', better: 'higher' },
    humanAppearance: { name: 'Human appearance', unit: 'score', better: 'higher' },
    objectAppearance: { name: 'Object appearance', unit: 'score', better: 'higher' },
    objectGeometry: { name: 'Object geometry', unit: 'score', better: 'higher' },
    environmentVisible: { name: 'Environment visible', unit: 'score', better: 'higher' },
    environmentDepth: { name: 'Environment depth', unit: 'score', better: 'higher' },
    environmentReconstruction: { name: 'Environment reconstruction', unit: 'score', better: 'higher' },
    dynamicReturnProgress: { name: 'Return progress', unit: 'score', better: 'higher' },
    dynamicPersistenceReset: { name: 'Persistence and reset', unit: 'score', better: 'higher' },
    dynamicFinalState: { name: 'Final state', unit: 'score', better: 'higher' },
    dynamicCausalPhysics: { name: 'Causal and physical', unit: 'score', better: 'higher' },
    cameraTranslationRpe: { name: 'Camera translation RPE', unit: 'score', better: 'lower' },
    cameraRotationRpe: { name: 'Camera rotation RPE', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const jsonText = js.replace(/^[\s\S]*?window\.WMB_RESULTS\s*=\s*/, '').replace(/;\s*$/, '');
    const data = JSON.parse(jsonText) as WmbResults;
    if (!data.models?.length || !data.metrics?.length) throw new Error('WorldMemBench: missing WMB_RESULTS payload');

    const byId = new Map(data.metrics.map((m) => [m.id, m.values]));
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < data.models.length; i++) {
      const m = data.models[i];
      const staticVals = STATIC_IDS.map((id) => byId.get(id)?.[i]).filter((v): v is number => typeof v === 'number');
      const dyn = byId.get('dynamic_memory')?.[i];
      if (!staticVals.length || typeof dyn !== 'number') continue;
      const staticMean = staticVals.reduce((a, b) => a + b, 0) / staticVals.length;
      const overall = (staticMean + dyn) / 2;

      const metrics: Record<string, number> = {
        staticMemory: Math.round(staticMean * 1000) / 1000,
        dynamicMemory: dyn,
      };
      const mapKeys: [string, string][] = [
        ['imaging_quality', 'imagingQuality'],
        ['aesthetic_quality', 'aestheticQuality'],
        ['human_identity', 'humanIdentity'],
        ['human_appearance', 'humanAppearance'],
        ['object_appearance', 'objectAppearance'],
        ['object_geometry', 'objectGeometry'],
        ['environment_visible_memory', 'environmentVisible'],
        ['environment_depth_fidelity', 'environmentDepth'],
        ['environment_scene_reconstruction', 'environmentReconstruction'],
        ['dynamic_return_progress', 'dynamicReturnProgress'],
        ['dynamic_persistence_reset', 'dynamicPersistenceReset'],
        ['dynamic_final_state', 'dynamicFinalState'],
        ['dynamic_causal_physics', 'dynamicCausalPhysics'],
        ['camera_translation', 'cameraTranslationRpe'],
        ['camera_rotation', 'cameraRotationRpe'],
      ];
      for (const [src, dst] of mapKeys) {
        const v = byId.get(src)?.[i];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[dst] = v;
      }

      rows.push({
        model: m.name,
        score: Math.round(overall * 1000) / 1000,
        metrics,
      });
    }
    if (rows.length < 9) throw new Error(`WorldMemBench: expected 9 models, got ${rows.length}`);
    return rows;
  },
};

export default board;
