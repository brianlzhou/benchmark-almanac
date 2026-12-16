import { key } from '../util.ts';

export interface DecisionEntry {
  name: string;
  long_name?: string | null;
  variant?: string | null;
  meta?: {
    kind?: string;
    model_url?: string | null;
    served_checkpoint?: string | null;
    weights_repo?: string | null;
  };
}

// The Decision Index omits precision from the display name. NVIDIA reports that
// the measured NVFP4 scores do not describe the separately released BF16 weights.
const model = 'Nemotron-3.5-Decision-8B';
const repo = 'nvidia/NVIDIA-' + model + '-';
const prefix = 'https://huggingface.co/' + repo;
const standard = (s: string) => key(s.replace(/^nvidia\//i, '')).replace(/^nvidia/, '');
const base = standard(model);
const generic = new Set([base, base.slice(0, -2)]);

export function decisionCheckpoint(entry: DecisionEntry, seen: Set<string>) {
  const name = standard(entry.name.trim());
  const url = entry.meta?.model_url;
  // The shared model resolver can also strip vendor prefixes and effort tags.
  // Reject ambiguous labels before those transformations lose the evidence.
  const identifies = (raw?: string | null) => {
    const k = raw == null ? '' : standard(raw);
    return k.includes(base) || k.endsWith(base.slice(0, -2));
  };
  if (![entry.name, entry.long_name, entry.meta?.served_checkpoint, entry.meta?.weights_repo, url].some(identifies)) return;
  const precision = url === prefix + 'NVFP4' ? 'NVFP4' : url === prefix + 'BF16' ? 'BF16' : undefined;
  if (!url || !precision || entry.meta?.kind === 'inference technique')
    throw new Error('Decision Index: missing or ambiguous Nemotron Decision checkpoint');
  const allowed = new Set([...generic, base + precision.toLowerCase()]);
  const conflict =
    !allowed.has(name) ||
    (entry.long_name != null && !allowed.has(standard(entry.long_name))) ||
    (entry.variant != null && ![precision.toLowerCase(), base + precision.toLowerCase()].includes(standard(entry.variant))) ||
    [entry.meta?.served_checkpoint, entry.meta?.weights_repo].some((s) => s != null && s !== repo + precision && s !== url);
  if (conflict || seen.has(precision))
    throw new Error('Decision Index: conflicting or repeated Nemotron Decision checkpoint');
  seen.add(precision);
  return { model, setting: precision };
}
