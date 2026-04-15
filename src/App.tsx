import { useState, useEffect, useMemo } from 'react';
import { auth, db, appId } from './config/firebase';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

import { sanitizeIpa, speakWord, getSmartHint } from './lib/utils';
import { Icons } from './components/Icons';
import { AuthModal } from './components/AuthModal';
import { Sidebar } from './components/Sidebar';
import { AdminPanel } from './components/AdminPanel';
import { MistakesPanel } from './components/MistakesPanel';
import { LearnedPanel } from './components/LearnedPanel';
import { PracticePanel } from './components/PracticePanel';

import { type Word, type ViewType, type ActiveMode, type TestMode, type VocabPracticeType } from './types';

export default function App() {
  // ── 认证状态 ──────────────────────────────────────────────
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // ── 导航状态 ──────────────────────────────────────────────
  const [view, setView] = useState<ViewType>('practice');
  const [activeMode, setActiveMode] = useState<ActiveMode>('vocabulary');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // ── 练习状态 ──────────────────────────────────────────────
  const [vocabPracticeType, setVocabPracticeType] = useState<VocabPracticeType>('ipa');
  const [testMode, setTestMode] = useState<TestMode>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [currentWord, setCurrentWord] = useState<Word | null>(null);
  const [testedWords, setTestedWords] = useState<string[]>([]);
  const [currentAttemptHasError, setCurrentAttemptHasError] = useState(false);

  // ── 答题状态 ──────────────────────────────────────────────
  const [userInput, setUserInput] = useState<string[]>([]);
  const [translationInput, setTranslationInput] = useState('');
  const [feedback, setFeedback] = useState<'success' | 'error' | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [errorDetails, setErrorDetails] = useState<number[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activeHintIndex, setActiveHintIndex] = useState<number | null>(null);
  const [customHint, setCustomHint] = useState<string | null>(null);

  // ── 云端数据 ──────────────────────────────────────────────
  const [wordBank, setWordBank] = useState<Word[]>([]);
  const [learnedIds, setLearnedIds] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState<Word[]>([]);
  const [listeningMistakes, setListeningMistakes] = useState<Word[]>([]);

  // ── Toast ────────────────────────────────────────────────
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const isAdmin = user?.email?.toLowerCase() === import.meta.env.VITE_ADMIN_EMAIL?.toLowerCase();

  // ── Firebase 订阅 ─────────────────────────────────────────
  useEffect(() => {
    const wordsRef = collection(db, 'artifacts', appId, 'public', 'data', 'words');
    return onSnapshot(wordsRef, s => setWordBank(s.docs.map(d => ({ id: d.id, ...d.data() } as Word))));
  }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, u => {
      setUser(u);
      setIsAuthLoading(false);
      if (u) {
        onSnapshot(collection(db, 'artifacts', appId, 'users', u.uid, 'learned'), s =>
          setLearnedIds(s.docs.map(d => d.id))
        );
        onSnapshot(collection(db, 'artifacts', appId, 'users', u.uid, 'mistakes'), s =>
          setMistakes(s.docs.map(d => ({ id: d.id, ...d.data() } as Word)))
        );
        onSnapshot(collection(db, 'artifacts', appId, 'users', u.uid, 'listening_mistakes'), s =>
          setListeningMistakes(s.docs.map(d => ({ id: d.id, ...d.data() } as Word)))
        );
      }
    });
  }, []);

  // ── 派生数据 ──────────────────────────────────────────────
  const filteredWordBank = useMemo(
    () => wordBank.filter(w => !learnedIds.includes(encodeURIComponent(w.word.toLowerCase()))),
    [wordBank, learnedIds]
  );

  // 已学会词汇（与 wordBank 交叉引用，保留完整信息）
  const learnedWords = useMemo(
    () => wordBank.filter(w => learnedIds.includes(encodeURIComponent(w.word.toLowerCase()))),
    [wordBank, learnedIds]
  );

  // 复习模式用全库分类，普通模式用过滤后分类
  const categories = useMemo(
    () => Array.from(new Set(
      (testMode === 'review' ? wordBank : filteredWordBank).map(w => w.category || '综合基础')
    )),
    [filteredWordBank, wordBank, testMode]
  );

  const activeBankLength = (() => {
    if (testMode === 'focused') return (activeMode === 'listening' ? listeningMistakes : mistakes).length;
    const pool = testMode === 'review' ? wordBank : filteredWordBank;
    return selectedCategory === 'all' ? pool.length : pool.filter(w => w.category === selectedCategory).length;
  })();

  // ── 自动载入第一个单词 ────────────────────────────────────
  useEffect(() => {
    if (filteredWordBank.length > 0 && !currentWord && (view === 'practice' || view === 'listening')) {
      nextWord();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredWordBank, view]);

  // ── 工具函数 ──────────────────────────────────────────────
  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2000);
  };

  const resetAnswerState = () => {
    setUserInput([]);
    setTranslationInput('');
    setFeedback(null);
    setShowAnswer(false);
    setErrorDetails([]);
    setSelectedIndex(null);
    setActiveHintIndex(null);
    setCustomHint(null);
    setCurrentAttemptHasError(false);
  };

  // ── 核心：切换下一个单词 ──────────────────────────────────
  const nextWord = (
    mode: TestMode = testMode,
    resetTested = false,
    overrideActiveMode?: ActiveMode,
    overrideCategory?: string
  ) => {
    const targetMode = overrideActiveMode || activeMode;
    const targetCategory = overrideCategory !== undefined ? overrideCategory : selectedCategory;

    let pool: Word[] = [];
    if (mode === 'focused') {
      const mistakePool = targetMode === 'listening' ? listeningMistakes : mistakes;
      if (mistakePool.length > 0) {
        pool = [...mistakePool].sort((a, b) => (a.lastMistakeAt || 0) - (b.lastMistakeAt || 0));
      }
    } else if (mode === 'review') {
      // 复习模式：无视已学会标记，从全库抽题
      pool = targetCategory === 'all'
        ? wordBank
        : wordBank.filter(w => w.category === targetCategory);
    } else {
      pool = targetCategory === 'all'
        ? filteredWordBank
        : filteredWordBank.filter(w => w.category === targetCategory);
    }

    if (pool.length === 0) {
      if (mode === 'focused') {
        showToast(`${targetMode === 'listening' ? '听力' : '词汇'}错题已复习完毕！`, 'success');
        setTestMode('all');
      } else if (mode === 'review') {
        showToast('该分类暂无词汇', 'info');
      } else {
        setCurrentWord(null);
      }
      return;
    }

    let currentTestedList = resetTested ? [] : testedWords;
    let untestedPool = pool.filter(w => !currentTestedList.includes(w.word));
    if (untestedPool.length === 0) { untestedPool = pool; currentTestedList = []; }

    const next = mode === 'focused'
      ? untestedPool[0]
      : untestedPool[Math.floor(Math.random() * untestedPool.length)];

    // 阴阳性音标动态拆分
    let processed: Word = { ...next, originalData: next };
    if (processed.ipa?.includes('/')) {
      const parts = processed.ipa.split('/').map(s => s.trim());
      if (parts.length === 2) {
        const isFeminine = Math.random() > 0.5;
        if (!processed.word.includes('(阳)') && !processed.word.includes('(阴)')) {
          processed.word = `${processed.word} ${isFeminine ? '(阴)' : '(阳)'}`;
        }
        processed.ipa = sanitizeIpa(isFeminine ? parts[1] : parts[0]);
      }
    }

    setCurrentWord(processed);
    setTestedWords([...currentTestedList, next.word]);
    resetAnswerState();

    if (targetMode === 'listening') {
      setTimeout(() => speakWord(processed.word), 300);
    }
  };

  // ── 持久化操作 ────────────────────────────────────────────
  const markAsLearned = async () => {
    if (!user || !currentWord) return;
    const baseWord = currentWord.originalData?.word ?? currentWord.word;
    const docId = encodeURIComponent(baseWord.toLowerCase());
    try {
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'learned', docId), { learnedAt: Date.now() });
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'mistakes', docId));
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'listening_mistakes', docId));
      showToast('已学会，将不再出现', 'success');
      nextWord();
    } catch (e) { console.error(e); }
  };

  const addToMistakes = async () => {
    if (!user) { setShowAuthModal(true); return; }
    if (!currentWord) return;
    const baseWord = currentWord.originalData?.word ?? currentWord.word;
    const docId = encodeURIComponent(baseWord.toLowerCase());
    const colName = activeMode === 'listening' ? 'listening_mistakes' : 'mistakes';
    try {
      const data = currentWord.originalData ?? currentWord;
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, colName, docId), { ...data, lastMistakeAt: Date.now() });
      showToast(`已同步至${activeMode === 'listening' ? '听力' : '词汇'}错题本`, 'success');
    } catch (e) { console.error(e); }
  };

  const checkAnswer = async () => {
    if (!currentWord) return;
    setSelectedIndex(null);

    // 释义模式
    if (activeMode === 'vocabulary' && vocabPracticeType === 'meaning') {
      const isCorrect =
        translationInput.trim().length > 0 &&
        (currentWord.translation || '').toLowerCase().includes(translationInput.trim().toLowerCase());

      if (isCorrect) {
        setFeedback('success');
        if (user && testMode === 'focused' && !currentAttemptHasError) {
          const docId = encodeURIComponent((currentWord.originalData?.word ?? currentWord.word).toLowerCase());
          await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'mistakes', docId));
        }
        speakWord(currentWord.word);
        setTimeout(() => nextWord(), 1200);
      } else {
        setFeedback('error');
        setCurrentAttemptHasError(true);
        if (user && testMode === 'all') {
          const baseWord = currentWord.originalData?.word ?? currentWord.word;
          const docId = encodeURIComponent(baseWord.toLowerCase());
          const data = currentWord.originalData ?? currentWord;
          await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'mistakes', docId), { ...data, lastMistakeAt: Date.now() });
        }
      }
      return;
    }

    // 音标模式
    const userStr = userInput.join('').replace(/ɑ/g, 'a');
    const targetIpa = sanitizeIpa(currentWord.ipa).replace(/ɑ/g, 'a');

    if (userStr === targetIpa) {
      setFeedback('success');
      setActiveHintIndex(null);
      setCustomHint(null);

      if (user && testMode === 'focused' && !currentAttemptHasError) {
        const baseWord = currentWord.originalData?.word ?? currentWord.word;
        const docId = encodeURIComponent(baseWord.toLowerCase());
        const colName = activeMode === 'listening' ? 'listening_mistakes' : 'mistakes';
        await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, colName, docId));
      }

      speakWord(currentWord.word);
      if (activeMode === 'listening') {
        setShowAnswer(true);
        setTimeout(() => setFeedback(null), 800);
        setTimeout(() => nextWord(), 2800);
      } else {
        setTimeout(() => nextWord(), 1200);
      }
    } else {
      setFeedback('error');
      setCurrentAttemptHasError(true);

      if (user && testMode === 'all') {
        const baseWord = currentWord.originalData?.word ?? currentWord.word;
        const docId = encodeURIComponent(baseWord.toLowerCase());
        const colName = activeMode === 'listening' ? 'listening_mistakes' : 'mistakes';
        const data = currentWord.originalData ?? currentWord;
        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, colName, docId), { ...data, lastMistakeAt: Date.now() });
      }

      const errors: number[] = [];
      const correctChars = Array.from(targetIpa);
      for (let i = 0; i < Math.max(userStr.length, correctChars.length); i++) {
        if (userStr[i] !== correctChars[i]) errors.push(i);
      }
      setErrorDetails(errors);

      const hint = getSmartHint(currentWord.word, targetIpa, errors[0]);
      if (hint) { setCustomHint(hint); setActiveHintIndex(errors[0]); }
    }
  };

  // ── 侧边栏回调 ────────────────────────────────────────────
  const handleSwitchToVocabulary = () => {
    setActiveMode('vocabulary');
    setView('practice');
    setIsSidebarOpen(false);
    setTestMode('all');
    nextWord('all', true, 'vocabulary');
  };

  const handleSwitchToListening = () => {
    setActiveMode('listening');
    setView('listening');
    setIsSidebarOpen(false);
    setTestMode('all');
    nextWord('all', true, 'listening');
  };

  // ── 渲染 ──────────────────────────────────────────────────
  if (isAuthLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50 gap-4">
        <Icons.Menu className="animate-spin" />
        <span className="text-sm font-black text-slate-400 uppercase tracking-widest text-center">
          INITIALIZING...
        </span>
      </div>
    );
  }

  const containerMaxWidth = view === 'admin' ? 'md:max-w-5xl max-w-xl' : 'md:max-w-2xl lg:max-w-4xl max-w-xl';

  return (
    <div className="min-h-[100dvh] bg-slate-50 flex flex-col items-center justify-start relative overflow-x-hidden overflow-y-auto font-sans pb-4 text-left">

      {/* Toast 提示 */}
      {toast && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-800 text-white px-6 py-3 rounded-2xl shadow-2xl z-[120] font-black text-sm animate-in zoom-in-95 fade-in">
          {toast.message}
        </div>
      )}

      {/* 登录弹窗 */}
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}

      {/* 侧边栏 */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        user={user}
        isAdmin={isAdmin}
        activeMode={activeMode}
        learnedCount={learnedIds.length}
        onSwitchToVocabulary={handleSwitchToVocabulary}
        onSwitchToListening={handleSwitchToListening}
        onOpenAdmin={() => setView('admin')}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenLearned={() => setView('learned')}
      />

      <div className={`w-full ${containerMaxWidth} flex flex-col z-10 px-2 pt-2 md:pt-4 lg:pt-6 text-left transition-all duration-300`}>

        {/* 顶部导航栏 */}
        <header className="w-full flex items-center gap-2 py-1 md:py-2 text-left">
          <button
            type="button"
            className="shrink-0 bg-white p-2.5 md:p-2 lg:p-3 rounded-2xl border border-slate-200 shadow-sm text-slate-600 active:scale-90 transition-transform"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            title="菜单"
          >
            <Icons.Menu size={20} />
          </button>
          <nav className="flex-1 bg-white p-1 rounded-2xl shadow-sm border border-slate-200 flex gap-1 h-12 md:h-12 lg:h-14 text-left">
            <button
              className={`flex-1 rounded-xl font-black text-[11px] md:text-sm lg:text-base uppercase tracking-widest transition-all ${
                view === 'practice' || view === 'listening'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                  : 'text-slate-400 hover:bg-slate-50'
              }`}
              onClick={() => { setTestMode('all'); setView(activeMode === 'listening' ? 'listening' : 'practice'); }}
            >
              练习模式
            </button>
            <button
              className={`flex-1 rounded-xl font-black text-[11px] md:text-sm lg:text-base uppercase tracking-widest transition-all flex items-center justify-center gap-1.5 ${
                view === 'mistakes'
                  ? 'bg-orange-500 text-white shadow-lg shadow-orange-100'
                  : 'text-slate-400 hover:bg-slate-50'
              }`}
              onClick={() => setView('mistakes')}
            >
              <Icons.Book size={18} /> 错题复盘
              {(activeMode === 'listening' ? listeningMistakes : mistakes).length > 0 && (
                <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px] font-bold">
                  {(activeMode === 'listening' ? listeningMistakes : mistakes).length}
                </span>
              )}
            </button>
          </nav>
        </header>

        {/* 管理面板 */}
        {view === 'admin' && isAdmin && (
          <AdminPanel wordBank={wordBank} showToast={showToast} />
        )}

        {/* 练习面板 */}
        {(view === 'practice' || view === 'listening') && (
          <PracticePanel
            activeMode={activeMode}
            vocabPracticeType={vocabPracticeType}
            setVocabPracticeType={setVocabPracticeType}
            testMode={testMode}
            categories={categories}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            activeBankLength={activeBankLength}
            currentWord={currentWord}
            userInput={userInput}
            setUserInput={setUserInput}
            translationInput={translationInput}
            setTranslationInput={setTranslationInput}
            feedback={feedback}
            setFeedback={setFeedback}
            showAnswer={showAnswer}
            setShowAnswer={setShowAnswer}
            errorDetails={errorDetails}
            selectedIndex={selectedIndex}
            setSelectedIndex={setSelectedIndex}
            activeHintIndex={activeHintIndex}
            setActiveHintIndex={setActiveHintIndex}
            customHint={customHint}
            setCustomHint={setCustomHint}
            onCheckAnswer={checkAnswer}
            onNextWord={() => nextWord()}
            onNextWordWithCategory={cat => nextWord(testMode, false, activeMode, cat)}
            onSetTestMode={mode => { setTestMode(mode); nextWord(mode, true, activeMode); }}
            onAddToMistakes={addToMistakes}
            onMarkAsLearned={markAsLearned}
            onSpeakWord={speakWord}
          />
        )}

        {/* 错题面板 */}
        {view === 'mistakes' && (
          <MistakesPanel
            user={user}
            activeMode={activeMode}
            mistakes={mistakes}
            listeningMistakes={listeningMistakes}
            onBack={() => setView(activeMode === 'listening' ? 'listening' : 'practice')}
            onStartFocused={() => {
              setTestMode('focused');
              setView(activeMode === 'listening' ? 'listening' : 'practice');
              nextWord('focused', true);
            }}
            onOpenAuth={() => setShowAuthModal(true)}
          />
        )}

        {/* 已学会管理面板 */}
        {view === 'learned' && (
          <LearnedPanel
            user={user}
            learnedWords={learnedWords}
            showToast={showToast}
            onOpenAuth={() => setShowAuthModal(true)}
          />
        )}
      </div>
    </div>
  );
}
