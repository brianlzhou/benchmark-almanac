import { modelKey } from '../util.ts';

// These two tables previously stored only the name after the slash. Check
// the repository owner before the catalog resolver strips a vendor prefix.
// Keep unrelated labels stable so they retain their first-seen identities.
const reviewed = new Map([
  'BidirLM/BidirLM-Omni-2.5B-Embedding',
  'Haon-Chen/e5-omni-3B',
  'Haon-Chen/e5-omni-7B',
  'LCO-Embedding/LCO-Embedding-Omni-3B',
  'LCO-Embedding/LCO-Embedding-Omni-7B',
  'Tevatron/OmniEmbed-v0.1',
  'encord-team/ebind-full',
].map(id => [modelKey(id.slice(id.indexOf('/') + 1)), id] as const));

export function benchmarkModel(model: { name: string; url?: string }) {
  // A second slash lets the resolver strip a second prefix.
  if (!/^[^/]+\/[^/]+$/.test(model.name)) {
    throw new Error('Review changed MTEB repository for ' + model.name);
  }
  const short = model.name.replace(/^[^/]+\//, '');
  const expected = reviewed.get(modelKey(short));
  if (!expected) return { model: short };
  if (model.name !== expected || model.url !== 'https://huggingface.co/' + expected) {
    throw new Error('Review changed MTEB repository for ' + short);
  }
  return { model: expected, link: model.url };
}
