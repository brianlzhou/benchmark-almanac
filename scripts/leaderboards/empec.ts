import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.518.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-acl.518/';

const EMPEC_MODELS = [
  'GPT-4-Turbo-0125',
  'GPT-3.5-Turbo-0125',
  'Qwen1.5-72B-Chat',
  'Qwen1.5-7B-Chat',
  'Qwen1.5-7B-SFT (EMPEC)',
  'Llama-3-70B-Instruct',
  'Llama-3-8B-Instruct',
  'Yi-34B-Chat',
  'Yi-6B-Chat',
  'HuatuoGPT2-34B',
  'HuatuoGPT2-13B',
  'Baichuan2-13B-Chat',
  'Mistral-7B-Instruct-v0.2',
  'InternLM2-Chat-7B',
  'MMedLM2-7B',
  'MedGPT-7B',
  'Ziya-Llama-7B',
  'BioMistral-7B',
];

const PROF_KEYS: Record<string, [string, string]> = {
  Nurse: ['nurse', 'Nurse'],
  Dentist: ['dentist', 'Dentist'],
  Midwife: ['midwife', 'Midwife'],
  Physician: ['physician', 'Physician'],
  Dietitian: ['dietitian', 'Dietitian'],
  Pharmacist: ['pharmacist', 'Pharmacist'],
  Audiologist: ['audiologist', 'Audiologist'],
  Optometrist: ['optometrist', 'Optometrist'],
  Veterinarian: ['veterinarian', 'Veterinarian'],
  'Speech Therap': ['speech_therapist', 'Speech Therapist'],
  'Dental Tech': ['dental_tech', 'Dental Technician'],
  'Phys Therap': ['phys_therapist', 'Physical Therapist'],
  'Resp Therap': ['resp_therapist', 'Respiratory Therapist'],
  'Clin Psych': ['clin_psych', 'Clinical Psychologist'],
  'Occup Therap': ['occup_therapist', 'Occupational Therapist'],
  'Rad Tech': ['rad_tech', 'Radiologic Technologist'],
  'Counsel Psych': ['counsel_psych', 'Counseling Psychologist'],
  'PH Spec': ['ph_spec', 'Public Health Specialist'],
  'Med Lab Sci.': ['med_lab_sci', 'Medical Laboratory Scientist'],
  'TCM Prac': ['tcm_prac', 'TCM Practitioner'],
};

const PARTS = Object.fromEntries(
  Object.values(PROF_KEYS).map(([k, name]) => [k, { name, group: 'Profession', unit: '%', better: 'higher' as const }]),
);

export default {
  benchmark: 'empec',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from EMPEC (ACL Anthology 2025.findings-acl.518, Table 3), licensed under CC BY 4.0.',
  parts: PARTS,
  stats: {
    macro_avg: { name: 'Macro Average', unit: '%', better: 'higher' },
  },
  headline:
    'Micro-average accuracy (%) across all 20 healthcare professions on the EMPEC test set in Table 3 of ACL Anthology 2025.findings-acl.518, alongside macro average and per-profession accuracies. Per Section 4.2, GPT4 and GPT3.5 are the 0125 turbo checkpoints, Mistral-I 7B is Mistral-7B-Instruct-v0.2, Qwen1.5 70B-C maps to Qwen1.5-72B-Chat, and Qwen1.5-7B-SFT (fine-tuned on EMPEC train) is kept separate from catalog models.',
  aliases: {
    'GPT-4-Turbo-0125': 'gpt-4-turbo-jan-2024',
    'GPT-3.5-Turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'Qwen1.5-72B-Chat': 'qwen1-5-72b',
    'Qwen1.5-7B-Chat': 'qwen1-5-7b-chat',
    'Llama-3-70B-Instruct': 'llama-3-70b',
    'Llama-3-8B-Instruct': 'llama-3-8b',
    'Yi-34B-Chat': 'yi-34b-chat',
    'Yi-6B-Chat': 'yi-6b-chat',
    'Baichuan2-13B-Chat': 'baichuan2-13b-chat',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 3:\s*Accuracy of each model on the test set of EMPEC/i,
      /A random guess baseline gets/i,
      6000,
    );
    const dataByRow = new Map<string, number[]>();
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z .]+?)\s+((?:\d+\.\d+\s+){17}\d+\.\d+)\s*$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length === 18) dataByRow.set(label, nums);
    }
    const micro = dataByRow.get('Micro Avg.');
    const macro = dataByRow.get('Marco Avg.') ?? dataByRow.get('Macro Avg.');
    if (!micro || !macro) throw new Error('empec: Micro/Macro Avg rows not found in Table 3');

    const rows: LeaderboardRow[] = EMPEC_MODELS.map((model, idx) => {
      const metrics: Record<string, number> = { macro_avg: macro[idx] };
      for (const [rowLabel, [key]] of Object.entries(PROF_KEYS)) {
        const vals = dataByRow.get(rowLabel);
        if (vals) metrics[key] = vals[idx];
      }
      return {
        model: guardSnapshot(model),
        score: micro[idx],
        metrics,
      };
    });
    if (rows.length !== 18) throw new Error(`empec: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
