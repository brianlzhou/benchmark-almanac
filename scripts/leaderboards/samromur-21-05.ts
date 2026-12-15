// Samrómur 21.05. Samrómur Milljón, Tables 3 and 4, Samrómur Children, Table 8 and the checkpoint model cards.
// Word error rate on the speaker-disjoint 15-hour 51-minute adult Samrómur 21.05 test set. The model cards give additional decimal places for the four checkpoints in the Samrómur Milljón comparison.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.lrec-main.1246.pdf';
const digest = '6383f25fbacd8f2e31399887abe8e1e18fc177a29c21ac929c20ff119f9f8451';
const board: Leaderboard = {
  benchmark: 'samromur-21-05',
  static: 'paper',
  url: 'https://aclanthology.org/2024.lrec-main.1246/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Word error rate on the speaker-disjoint 15-hour 51-minute adult Samrómur 21.05 test set. The model cards give additional decimal places for the four checkpoints in the Samrómur Milljón comparison.",
  stats: {
    "dev": {"name": "Development word error rate", "unit": "%", "better": "lower"},
    "loss": {"name": "Evaluation loss", "unit": "score", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/language-and-voice-lab/whisper-large-icelandic-30k-steps-1000h/raw/bd2179612248272024047f893e39422287748b91/README.md'))).digest('hex') !== 'b9b1f23c56c5ecd8dddea664166d038c4a709a510c80280ef14867b53a9b3f0a') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/language-and-voice-lab/whisper-large-icelandic-62640-steps-967h/raw/f8bf1e59635060dbd1af46c82c5a9c48dd91d040/README.md'))).digest('hex') !== '8eed82c2ffe177f23f230f5361b6994e092b1c6ab900ddc4001758521177fd32') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/carlosdanielhernandezmena/wav2vec2-large-xlsr-53-icelandic-ep10-1000h/raw/a63d46ac0bfd3d7821729f17f496f6b93be0b20b/README.md'))).digest('hex') !== '2214e81d42536af2b2a6f0e69f2a26251257b36f452de6c176ba08071d104dfa') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/language-and-voice-lab/wav2vec2-large-xlsr-53-icelandic-ep30-967h/raw/f8de0cdc7a09ef45362f32c3514afb2edefca68d/README.md'))).digest('hex') !== '8c2fec367f2cdb177977dfea7289545813e945436e05e1cad95b81b16c174a19') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/carlosdanielhernandezmena/stt_is_quartznet15x5_ft_ep56_875h/raw/b2bf76ead0a7c48540cebec08b207d784db9ef56/README.md'))).digest('hex') !== '66870d4f3e42a26d81cfff3fb27b49ae23c7bd65522d7b206929906d1f5fd680') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/carlosdanielhernandezmena/whisper-large-icelandic-10k-steps-1000h/raw/465468b7be9f280c4130ea24d2b490878c97a95e/README.md'))).digest('hex') !== 'e26c5dda1fca13daf06e6f588660d8650cea6d04a7499571dc30899d4f124e5f') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/DavidErikMollberg/whipser-medium-is/raw/2f5794801370f56a22817b56c4cefcfe8a7729db/README.md'))).digest('hex') !== '7c15dd49f948e83d7c8e54839f99239d5d71ebf65c900730ef624d9dbe4bd0d6') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/Valdimarb13/whisper-small-icelandic/raw/e078378ec8dfc6ebd1860d549f70bf132f030f64/README.md'))).digest('hex') !== '48f691e1eb5f62bc958a10ec6b14e7f8c9f6a526b629509d7b7657f4facac1c3') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2022.lrec-1.105.pdf'))).digest('hex') !== '905c7de176c500124b78e472b5e159de20ebb0eb97419bebe004a1aa88bda1d0') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "language-and-voice-lab/whisper-large-icelandic-30k-steps-1000h", "score": 8.479, "setting": "Verification model, 30,000 steps", "license": "cc-by-4.0", "link": "https://huggingface.co/language-and-voice-lab/whisper-large-icelandic-30k-steps-1000h/blob/bd2179612248272024047f893e39422287748b91/README.md", "metrics": {"dev": 7.299}},
      {"model": "language-and-voice-lab/whisper-large-icelandic-62640-steps-967h", "score": 7.762, "setting": "Samrómur Milljón, 62,640 steps", "license": "cc-by-4.0", "link": "https://huggingface.co/language-and-voice-lab/whisper-large-icelandic-62640-steps-967h/blob/f8bf1e59635060dbd1af46c82c5a9c48dd91d040/README.md", "metrics": {"dev": 7.035}},
      {"model": "carlosdanielhernandezmena/wav2vec2-large-xlsr-53-icelandic-ep10-1000h", "score": 9.847, "setting": "Verification model, 10 epochs", "license": "cc-by-4.0", "link": "https://huggingface.co/carlosdanielhernandezmena/wav2vec2-large-xlsr-53-icelandic-ep10-1000h/blob/a63d46ac0bfd3d7821729f17f496f6b93be0b20b/README.md", "metrics": {"dev": 8.736}},
      {"model": "language-and-voice-lab/wav2vec2-large-xlsr-53-icelandic-ep30-967h", "score": 7.698, "setting": "Samrómur Milljón, 30 epochs", "license": "cc-by-4.0", "link": "https://huggingface.co/language-and-voice-lab/wav2vec2-large-xlsr-53-icelandic-ep30-967h/blob/f8de0cdc7a09ef45362f32c3514afb2edefca68d/README.md", "metrics": {"dev": 6.786}},
      {"model": "carlosdanielhernandezmena/stt_is_quartznet15x5_ft_ep56_875h", "score": 28.56, "setting": "NeMo QuartzNet, 56 epochs", "license": "cc-by-4.0", "link": "https://huggingface.co/carlosdanielhernandezmena/stt_is_quartznet15x5_ft_ep56_875h/blob/b2bf76ead0a7c48540cebec08b207d784db9ef56/README.md", "metrics": {"dev": 25.1}},
      {"model": "carlosdanielhernandezmena/whisper-large-icelandic-10k-steps-1000h", "score": 11.879, "setting": "10,000 steps", "license": "cc-by-4.0", "link": "https://huggingface.co/carlosdanielhernandezmena/whisper-large-icelandic-10k-steps-1000h/blob/465468b7be9f280c4130ea24d2b490878c97a95e/README.md", "metrics": {"dev": 10.849}},
      {"model": "DavidErikMollberg/whipser-medium-is", "score": 10.08, "setting": "Lowercase, punctuation removed", "license": "apache-2.0", "link": "https://huggingface.co/DavidErikMollberg/whipser-medium-is/blob/2f5794801370f56a22817b56c4cefcfe8a7729db/README.md"},
      {"model": "Valdimarb13/whisper-small-icelandic", "score": 23.040907733651835, "setting": "Fine-tuned on Samrómur", "license": "apache-2.0", "link": "https://huggingface.co/Valdimarb13/whisper-small-icelandic/blob/e078378ec8dfc6ebd1860d549f70bf132f030f64/README.md", "metrics": {"loss": 0.2613}},
      {"model": "Mena et al. Kaldi ASR", "score": 12.98, "setting": "Best adult run, 114 h 34 min of training speech", "metrics": {"dev": 11.48}, "link": "https://aclanthology.org/2022.lrec-1.105.pdf#page=5"},
    ];
    return checked(rows, 9);
  },
};
export default board;
