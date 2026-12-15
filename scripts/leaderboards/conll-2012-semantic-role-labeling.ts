// CoNLL 2012 Semantic Role Labeling. Table 9 and He et al. Tables 2 and 3.
// The score is English argument identification and classification F1 on the CoNLL-2012 test split. He et al. report gold and predicted predicate settings separately.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/P17-1044.pdf';
const digest = 'c9d65180fad6a87cae8a7babad985030f2b3d59da8cc797610247f19df6d61ed';
const board: Leaderboard = {
  benchmark: 'conll-2012-semantic-role-labeling',
  static: 'paper',
  url: 'https://aclanthology.org/P17-1044/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is English argument identification and classification F1 on the CoNLL-2012 test split. He et al. report gold and predicted predicate settings separately.",
  host: "He et al.",
  parts: {
    "broadcastConversation": {"name": "Broadcast Conversation", "unit": "%", "better": "higher", "group": "Genre"},
    "broadcastNews": {"name": "Broadcast News", "unit": "%", "better": "higher", "group": "Genre"},
    "magazine": {"name": "Magazine", "unit": "%", "better": "higher", "group": "Genre"},
    "newswire": {"name": "Newswire", "unit": "%", "better": "higher", "group": "Genre"},
    "telephoneConversation": {"name": "Telephone Conversation", "unit": "%", "better": "higher", "group": "Genre"},
    "weblogsAndNewsgroups": {"name": "Weblogs and Newsgroups", "unit": "%", "better": "higher", "group": "Genre"},
    "pivotCorpus": {"name": "Pivot Corpus", "unit": "%", "better": "higher", "group": "Genre"},
  },
  stats: {
    "frameset": {"name": "Frameset accuracy", "unit": "%", "better": "higher"},
    "sentences": {"name": "Sentences", "unit": "count"},
    "propositions": {"name": "Propositions", "unit": "count"},
    "perfect": {"name": "Perfect propositions", "unit": "%", "better": "higher"},
    "precision": {"name": "Argument precision", "unit": "%", "better": "higher"},
    "recall": {"name": "Argument recall", "unit": "%", "better": "higher"},
    "broadcastConversationFrameset": {"name": "Broadcast Conversation frameset accuracy", "unit": "%", "better": "higher"},
    "broadcastConversationSentences": {"name": "Broadcast Conversation sentences", "unit": "count"},
    "broadcastConversationPropositions": {"name": "Broadcast Conversation propositions", "unit": "count"},
    "broadcastConversationPerfect": {"name": "Broadcast Conversation perfect propositions", "unit": "%", "better": "higher"},
    "broadcastConversationPrecision": {"name": "Broadcast Conversation argument precision", "unit": "%", "better": "higher"},
    "broadcastConversationRecall": {"name": "Broadcast Conversation argument recall", "unit": "%", "better": "higher"},
    "broadcastNewsFrameset": {"name": "Broadcast News frameset accuracy", "unit": "%", "better": "higher"},
    "broadcastNewsSentences": {"name": "Broadcast News sentences", "unit": "count"},
    "broadcastNewsPropositions": {"name": "Broadcast News propositions", "unit": "count"},
    "broadcastNewsPerfect": {"name": "Broadcast News perfect propositions", "unit": "%", "better": "higher"},
    "broadcastNewsPrecision": {"name": "Broadcast News argument precision", "unit": "%", "better": "higher"},
    "broadcastNewsRecall": {"name": "Broadcast News argument recall", "unit": "%", "better": "higher"},
    "magazineFrameset": {"name": "Magazine frameset accuracy", "unit": "%", "better": "higher"},
    "magazineSentences": {"name": "Magazine sentences", "unit": "count"},
    "magazinePropositions": {"name": "Magazine propositions", "unit": "count"},
    "magazinePerfect": {"name": "Magazine perfect propositions", "unit": "%", "better": "higher"},
    "magazinePrecision": {"name": "Magazine argument precision", "unit": "%", "better": "higher"},
    "magazineRecall": {"name": "Magazine argument recall", "unit": "%", "better": "higher"},
    "newswireFrameset": {"name": "Newswire frameset accuracy", "unit": "%", "better": "higher"},
    "newswireSentences": {"name": "Newswire sentences", "unit": "count"},
    "newswirePropositions": {"name": "Newswire propositions", "unit": "count"},
    "newswirePerfect": {"name": "Newswire perfect propositions", "unit": "%", "better": "higher"},
    "newswirePrecision": {"name": "Newswire argument precision", "unit": "%", "better": "higher"},
    "newswireRecall": {"name": "Newswire argument recall", "unit": "%", "better": "higher"},
    "telephoneConversationFrameset": {"name": "Telephone Conversation frameset accuracy", "unit": "%", "better": "higher"},
    "telephoneConversationSentences": {"name": "Telephone Conversation sentences", "unit": "count"},
    "telephoneConversationPropositions": {"name": "Telephone Conversation propositions", "unit": "count"},
    "telephoneConversationPerfect": {"name": "Telephone Conversation perfect propositions", "unit": "%", "better": "higher"},
    "telephoneConversationPrecision": {"name": "Telephone Conversation argument precision", "unit": "%", "better": "higher"},
    "telephoneConversationRecall": {"name": "Telephone Conversation argument recall", "unit": "%", "better": "higher"},
    "weblogsAndNewsgroupsFrameset": {"name": "Weblogs and Newsgroups frameset accuracy", "unit": "%", "better": "higher"},
    "weblogsAndNewsgroupsSentences": {"name": "Weblogs and Newsgroups sentences", "unit": "count"},
    "weblogsAndNewsgroupsPropositions": {"name": "Weblogs and Newsgroups propositions", "unit": "count"},
    "weblogsAndNewsgroupsPerfect": {"name": "Weblogs and Newsgroups perfect propositions", "unit": "%", "better": "higher"},
    "weblogsAndNewsgroupsPrecision": {"name": "Weblogs and Newsgroups argument precision", "unit": "%", "better": "higher"},
    "weblogsAndNewsgroupsRecall": {"name": "Weblogs and Newsgroups argument recall", "unit": "%", "better": "higher"},
    "pivotCorpusFrameset": {"name": "Pivot Corpus frameset accuracy", "unit": "%", "better": "higher"},
    "pivotCorpusSentences": {"name": "Pivot Corpus sentences", "unit": "count"},
    "pivotCorpusPropositions": {"name": "Pivot Corpus propositions", "unit": "count"},
    "pivotCorpusPerfect": {"name": "Pivot Corpus perfect propositions", "unit": "%", "better": "higher"},
    "pivotCorpusPrecision": {"name": "Pivot Corpus argument precision", "unit": "%", "better": "higher"},
    "pivotCorpusRecall": {"name": "Pivot Corpus argument recall", "unit": "%", "better": "higher"},
    "devP": {"name": "Development precision", "unit": "%", "better": "higher"},
    "devR": {"name": "Development recall", "unit": "%", "better": "higher"},
    "devF": {"name": "Development F1", "unit": "%", "better": "higher"},
    "devComp": {"name": "Development perfect predicates", "unit": "%", "better": "higher"},
    "predP": {"name": "Predicate detection precision", "unit": "%", "better": "higher"},
    "predR": {"name": "Predicate detection recall", "unit": "%", "better": "higher"},
    "predF": {"name": "Predicate detection F1", "unit": "%", "better": "higher"},
    "devPredP": {"name": "Development predicate detection precision", "unit": "%", "better": "higher"},
    "devPredR": {"name": "Development predicate detection recall", "unit": "%", "better": "higher"},
    "devPredF": {"name": "Development predicate detection F1", "unit": "%", "better": "higher"},
    "delta": {"name": "F1 change with predicted predicates (percentage points)", "unit": "score", "better": "higher"},
    "complete": {"name": "Completely correct predicates", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/W12-4501.pdf'))).digest('hex') !== '0721b6cc36570e82035b4b56a6764bff11377cf4a0a43b738e9c5902b92744fa') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "ASSERT", "score": 70.13, "setting": "English, OntoNotes v4.0 training, predicted parses", "metrics": {"frameset": 91, "sentences": 9479, "propositions": 24668, "perfect": 44.69, "precision": 81.47, "recall": 61.56, "broadcastConversation": 72.63, "broadcastConversationFrameset": 92, "broadcastConversationSentences": 2037, "broadcastConversationPropositions": 5021, "broadcastConversationPerfect": 52.18, "broadcastConversationPrecision": 82.55, "broadcastConversationRecall": 64.84, "broadcastNews": 72.04, "broadcastNewsFrameset": 91, "broadcastNewsSentences": 1252, "broadcastNewsPropositions": 3310, "broadcastNewsPerfect": 53.66, "broadcastNewsPrecision": 81.64, "broadcastNewsRecall": 64.46, "magazine": 69.64, "magazineFrameset": 89, "magazineSentences": 780, "magazinePropositions": 2373, "magazinePerfect": 47.16, "magazinePrecision": 79.98, "magazineRecall": 61.66, "newswire": 70.49, "newswireFrameset": 93, "newswireSentences": 1898, "newswirePropositions": 4758, "newswirePerfect": 39.72, "newswirePrecision": 80.53, "newswireRecall": 62.68, "telephoneConversation": 70.59, "telephoneConversationFrameset": 90, "telephoneConversationSentences": 1366, "telephoneConversationPropositions": 1725, "telephoneConversationPerfect": 45.28, "telephoneConversationPrecision": 79.6, "telephoneConversationRecall": 63.41, "weblogsAndNewsgroups": 69.37, "weblogsAndNewsgroupsFrameset": 92, "weblogsAndNewsgroupsSentences": 929, "weblogsAndNewsgroupsPropositions": 2174, "weblogsAndNewsgroupsPerfect": 39.19, "weblogsAndNewsgroupsPrecision": 81.01, "weblogsAndNewsgroupsRecall": 60.65, "pivotCorpus": 78.91, "pivotCorpusFrameset": 92, "pivotCorpusSentences": 1217, "pivotCorpusPropositions": 2853, "pivotCorpusPerfect": 50.54, "pivotCorpusPrecision": 86.4, "pivotCorpusRecall": 72.61}, "link": "https://aclanthology.org/W12-4501.pdf#page=16"},
      {"model": "He et al. 8-layer BiLSTM ensemble", "score": 83.4, "setting": "Gold predicates, five-model product of experts", "metrics": {"devP": 83.5, "devR": 83.2, "devF": 83.4, "devComp": 67.5, "precision": 83.5, "recall": 83.3, "complete": 68.5}, "link": "https://aclanthology.org/P17-1044.pdf#page=4"},
      {"model": "He et al. 8-layer BiLSTM ensemble", "score": 78.4, "setting": "Predicted predicates, five-model product of experts", "metrics": {"devPredP": 88.7, "devPredR": 90.6, "devPredF": 89.7, "devP": 76.5, "devR": 77.8, "devF": 77.2, "predP": 93.7, "predR": 87.9, "predF": 90.7, "precision": 80.2, "recall": 76.6, "delta": -5}, "link": "https://aclanthology.org/P17-1044.pdf#page=5"},
      {"model": "He et al. 8-layer BiLSTM", "score": 81.7, "setting": "Gold predicates", "metrics": {"devP": 81.8, "devR": 81.4, "devF": 81.5, "devComp": 64.6, "precision": 81.7, "recall": 81.6, "complete": 66}, "link": "https://aclanthology.org/P17-1044.pdf#page=4"},
      {"model": "He et al. 8-layer BiLSTM", "score": 76.8, "setting": "Predicted predicates", "metrics": {"devPredP": 88.7, "devPredR": 90.6, "devPredF": 89.7, "devP": 74.9, "devR": 76.2, "devF": 75.5, "predP": 93.7, "predR": 87.9, "predF": 90.7, "precision": 78.6, "recall": 75.1}, "link": "https://aclanthology.org/P17-1044.pdf#page=5"},
      {"model": "Zhou and Xu recurrent SRL", "score": 81.3, "setting": "Gold predicates", "metrics": {"devF": 81.1}, "link": "https://aclanthology.org/P17-1044.pdf#page=4"},
      {"model": "FitzGerald et al. structured neural ensemble", "score": 80.1, "setting": "Gold predicates, product of experts", "metrics": {"devP": 81, "devR": 78.5, "devF": 79.7, "devComp": 60.9, "precision": 81.2, "recall": 79, "complete": 62.6}, "link": "https://aclanthology.org/P17-1044.pdf#page=4"},
      {"model": "Täckström et al. structured SRL", "score": 79.4, "setting": "Gold predicates", "metrics": {"devP": 80.5, "devR": 77.8, "devF": 79.1, "devComp": 60.1, "precision": 80.6, "recall": 78.2, "complete": 61.8}, "link": "https://aclanthology.org/P17-1044.pdf#page=4"},
      {"model": "Pradhan et al. revised SRL", "score": 77.5, "setting": "Gold predicates", "metrics": {"precision": 78.5, "recall": 76.6, "complete": 55.8}, "link": "https://aclanthology.org/P17-1044.pdf#page=4"},
    ];
    return checked(rows, 9);
  },
};
export default board;
