// An independent evaluation of UCI's complete release. Only the cross-validation
// table uses all 5,574 messages as test examples over the ten folds.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const root = 'https://raw.githubusercontent.com/Rugvedv06/Ml-miniproject/HEAD/';
const feed = root + 'README.md';
function pair(text:string) {
  const m = /^(0\.\d{4}) ± (0\.\d{4})$/.exec(text);
  if (!m) throw new Error('Review SMS mean and standard deviation');
  return [Number(m[1] + 'e2'),Number(m[2] + 'e2')];
}
const board: Leaderboard = {
  benchmark:'sms-spam-collection', feed, url:'https://github.com/Rugvedv06/Ml-miniproject#9-results-measured-seed-42',
  host:'SMS Shield', static:'paper',
  terms:'The SMS Shield team publishes its measured cross-validation results and evaluation code for the public UCI SMS Spam Collection.',
  headline:'Mean accuracy across 10 stratified folds of all 5,574 messages. SMS Shield retains 403 duplicate rows, which can inflate results.',
  stats:{
    accuracyStd:{name:'Accuracy standard deviation',unit:'%',note:'Percentage points across folds.'},
    spamF1:{name:'Spam F1',unit:'%',better:'higher'},
    spamF1Std:{name:'Spam F1 standard deviation',unit:'%',note:'Percentage points across folds.'},
  },
  async fetch() {
    const text = await fetchText(feed);
    const train = await fetchText(root + 'src/train.py');
    const features = await fetchText(root + 'src/preprocessing.py');
    const block = text.split('### 10-fold cross-validation (paper-aligned protocol)')[1]?.split('###')[0] ?? '';
    const t = markdownTables(block);
    if (t.length !== 1 || t[0].length !== 4 ||
        t[0][0].join('|') !== 'Model|Accuracy (mean ± std)|F1 (mean ± std)' ||
        !text.includes('**5574** messages') || !text.includes('403 exact duplicate rows are retained') ||
        !train.includes('SEED = 42') || !train.includes('StratifiedKFold(n_splits=10, shuffle=True, random_state=SEED)') ||
        !train.includes('run_cross_validation(name, model, cleaned, y)') ||
        !['accuracy','f1'].every(k => train.includes('cross_val_score(pipeline, cleaned_messages, y, cv=cv, scoring="' + k + '")')) ||
        !train.includes('MultinomialNB(alpha=1.0)') || !train.includes('LogisticRegression(max_iter=1000') ||
        !train.includes('n_estimators=50,') || !train.includes('max_depth=20,') ||
        !features.includes('max_features: int = 5000, ngram_range=(1, 2)') || !features.includes('"spam": 1')) {
      throw new Error('Review SMS Spam Collection cross-validation protocol');
    }
    const settings: Record<string,string> = {
      'Multinomial Naive Bayes':'α=1',
      'Logistic Regression':'max 1,000 iterations',
      'Random Forest':'50 trees, max depth 20',
    };
    return t[0].slice(1).map(([model,acc,f1]) => {
      if (!Object.hasOwn(settings,model)) throw new Error('Unexpected SMS classifier');
      const [score,accuracyStd] = pair(acc);
      const [spamF1,spamF1Std] = pair(f1);
      return {model,score,setting:'10-fold, seed 42, TF-IDF unigrams and bigrams, 5,000 features max, ' + settings[model],
        metrics:{accuracyStd,spamF1,spamF1Std}};
    });
  },
};
export default board;
