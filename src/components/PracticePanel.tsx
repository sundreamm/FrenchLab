import { useState, useRef, useEffect } from 'react';
import { sanitizeIpa, IPA_CATEGORIES, getSmartHint } from '../lib/utils';
import { Icons } from './Icons';
import { IpaKey } from './IpaKey';
import { type Word, type ActiveMode, type TestMode, type VocabPracticeType } from '../types';

// ── 自定义分类选择器 ────────────────────────────────────────
interface CategorySelectProps {
  value: string;
  options: string[];
  onChange: (value: string) => void;
}

function CategorySelect({ value, options, onChange }: CategorySelectProps) {
  const [open, setOpen] = useState(false);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        btnRef.current && !btnRef.current.contains(e.target as Node) &&
        panelRef.current && !panelRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // 计算下拉面板的 fixed 坐标，避免被 overflow:auto 父元素裁切
  const handleOpen = () => {
    if (btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      setDropdownPos({ top: r.bottom + 8, left: r.left });
    }
    setOpen(o => !o);
  };

  const label = value === 'all' ? '全部分类' : value;

  return (
    <div className="shrink-0">
      {/* 触发按钮 */}
      <button
        ref={btnRef}
        type="button"
        onClick={handleOpen}
        className="flex items-center gap-1.5 pl-3.5 pr-2.5 py-1.5 md:py-2 rounded-full text-[10px] md:text-xs font-black uppercase bg-indigo-600 text-white border border-indigo-500 shadow-sm hover:bg-indigo-700 active:scale-95 transition-all"
      >
        {label}
        <Icons.ChevronDown
          size={13}
          className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* 下拉面板：fixed 定位，不受父元素 overflow 影响 */}
      {open && (
        <div
          ref={panelRef}
          style={{ top: dropdownPos.top, left: dropdownPos.left }}
          className="fixed z-[200] min-w-[9rem] bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150"
        >
          {/* 全部分类 */}
          <button
            type="button"
            onClick={() => { onChange('all'); setOpen(false); }}
            className={`w-full text-left px-4 py-2.5 text-xs font-black uppercase transition-colors ${
              value === 'all'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-600'
            }`}
          >
            全部分类
          </button>
          {/* 分隔线 */}
          {options.length > 0 && <div className="h-px bg-slate-100 mx-3" />}
          {/* 各分类 */}
          {options.map(opt => (
            <button
              key={opt}
              type="button"
              onClick={() => { onChange(opt); setOpen(false); }}
              className={`w-full text-left px-4 py-2.5 text-xs font-bold transition-colors ${
                value === opt
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-600'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface PracticePanelProps {
  activeMode: ActiveMode;
  vocabPracticeType: VocabPracticeType;
  setVocabPracticeType: (t: VocabPracticeType) => void;
  testMode: TestMode;
  categories: string[];
  selectedCategory: string;
  setSelectedCategory: (c: string) => void;
  activeBankLength: number;
  currentWord: Word | null;
  userInput: string[];
  setUserInput: (v: string[]) => void;
  translationInput: string;
  setTranslationInput: (v: string) => void;
  feedback: 'success' | 'error' | null;
  setFeedback: (v: 'success' | 'error' | null) => void;
  showAnswer: boolean;
  setShowAnswer: (v: boolean) => void;
  errorDetails: number[];
  selectedIndex: number | null;
  setSelectedIndex: (v: number | null) => void;
  activeHintIndex: number | null;
  setActiveHintIndex: (v: number | null) => void;
  customHint: string | null;
  setCustomHint: (v: string | null) => void;
  onCheckAnswer: () => void;
  onNextWord: () => void;
  onNextWordWithCategory: (category: string) => void;
  onSetTestMode: (mode: TestMode) => void;
  onAddToMistakes: () => void;
  onMarkAsLearned: () => void;
  onSpeakWord: (text: string) => void;
}

export function PracticePanel({
  activeMode,
  vocabPracticeType,
  setVocabPracticeType,
  testMode,
  categories,
  selectedCategory,
  setSelectedCategory,
  activeBankLength,
  currentWord,
  userInput,
  setUserInput,
  translationInput,
  setTranslationInput,
  feedback,
  setFeedback,
  showAnswer,
  setShowAnswer,
  errorDetails,
  selectedIndex,
  setSelectedIndex,
  activeHintIndex,
  setActiveHintIndex,
  customHint,
  setCustomHint,
  onCheckAnswer,
  onNextWord,
  onNextWordWithCategory,
  onSetTestMode,
  onAddToMistakes,
  onMarkAsLearned,
  onSpeakWord,
}: PracticePanelProps) {
  const handleIpaKeyClick = (s: string) => {
    if (selectedIndex !== null) {
      const n = [...userInput];
      n[selectedIndex] = s;
      setUserInput(n);
      setSelectedIndex(null);
    } else {
      setUserInput([...userInput, s]);
    }
    setFeedback(null);
  };

  const handleBackspace = () => {
    if (activeMode === 'vocabulary' && vocabPracticeType === 'meaning') {
      setTranslationInput(translationInput.slice(0, -1));
    } else {
      if (selectedIndex !== null) {
        const n = [...userInput];
        n.splice(selectedIndex, 1);
        setUserInput(n);
        setSelectedIndex(null);
      } else {
        setUserInput(userInput.slice(0, -1));
      }
    }
    setFeedback(null);
    setActiveHintIndex(null);
  };

  return (
    <div className="flex flex-col gap-2 mt-2 md:mt-3 md:gap-4 lg:gap-6 animate-in fade-in duration-300 text-left">
      {/* 主练习卡片 */}
      <div
        className={`bg-white rounded-[1.2rem] md:rounded-[2rem] lg:rounded-[2.5rem] py-5 px-3 md:py-4 md:px-6 lg:py-8 lg:px-10 border-2 transition-all relative flex flex-col items-center gap-5 md:gap-4 lg:gap-6 ${
          feedback === 'success' ? 'border-green-400 shadow-green-100' : 'border-transparent'
        }`}
      >

        {/* 练习子模式切换（词汇模式专用） */}
        {activeMode === 'vocabulary' && (
          <div className="w-full flex justify-center gap-2 -mt-3 -mb-2 md:mt-0 md:mb-1 lg:mb-2 z-10">
            <button
              className={`px-4 py-1 md:py-1.5 lg:py-2 rounded-full text-[10px] md:text-xs font-black uppercase transition-all ${
                vocabPracticeType === 'ipa' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
              }`}
              onClick={() => { setVocabPracticeType('ipa'); setFeedback(null); setShowAnswer(false); }}
            >
              音标拼写
            </button>
            <button
              className={`px-4 py-1 md:py-1.5 lg:py-2 rounded-full text-[10px] md:text-xs font-black uppercase transition-all ${
                vocabPracticeType === 'meaning' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
              }`}
              onClick={() => { setVocabPracticeType('meaning'); setFeedback(null); setShowAnswer(false); }}
            >
              背单词
            </button>
          </div>
        )}

        {/* 统计栏 + 分类选择器 + 复习模式 */}
        <div className="w-full flex items-center gap-2 overflow-x-auto no-scrollbar py-1 mb-2 text-left">
          <div className="bg-slate-50 text-slate-500 font-black text-[10px] md:text-xs uppercase px-3 py-1.5 md:py-2 rounded-full border border-slate-200 whitespace-nowrap shrink-0 shadow-sm">
            {activeMode === 'listening' ? '🎧 听力挑战' : `📚 词库: ${activeBankLength}`}
          </div>

          {/* 复习模式切换 */}
          {activeMode !== 'listening' && (
            <button
              type="button"
              onClick={() => {
                const next = testMode === 'review' ? 'all' : 'review';
                onSetTestMode(next);
              }}
              className={`flex items-center gap-1 px-3 py-1.5 md:py-2 rounded-full text-[10px] md:text-xs font-black uppercase whitespace-nowrap shrink-0 transition-all border ${
                testMode === 'review'
                  ? 'bg-amber-500 text-white border-amber-400 shadow-sm shadow-amber-100'
                  : 'bg-white text-slate-400 border-slate-200 hover:border-amber-300 hover:text-amber-500'
              }`}
            >
              {testMode === 'review' ? '⟳ 复习中' : '⟳ 复习模式'}
            </button>
          )}

          {(testMode === 'all' || testMode === 'review') && categories.length > 0 && (
            <CategorySelect
              value={selectedCategory}
              options={categories}
              onChange={cat => {
                setSelectedCategory(cat);
                onNextWordWithCategory(cat);
              }}
            />
          )}
          <div className="flex-1" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse shrink-0 shadow-[0_0_8px_rgba(74,222,128,0.6)]" />
        </div>

        {/* 单词展示区 */}
        <div className="text-center w-full min-h-[70px] md:min-h-[80px] lg:min-h-[110px] flex items-center justify-center">
          <div className="flex flex-col items-center justify-center gap-3 w-full">
            {currentWord ? (
              <>
                {activeMode === 'listening' && !showAnswer && feedback !== 'success' ? (
                  <button
                    type="button"
                    className="w-20 h-20 md:w-20 md:h-20 lg:w-28 lg:h-28 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-100 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-indigo-100 border-4 border-white"
                    onClick={() => onSpeakWord(currentWord.word)}
                  >
                    <Icons.Volume size={26} className="animate-pulse" />
                  </button>
                ) : (
                  <div className="flex flex-col items-center gap-4 md:gap-3 lg:gap-5 w-full">
                    <div className="flex items-center justify-center gap-3 md:gap-6">
                      <h2
                        className={`text-3xl md:text-5xl lg:text-7xl font-serif font-black transition-all duration-300 ${
                          feedback === 'error' ? '!text-red-500 scale-105' : '!text-indigo-600'
                        }`}
                      >
                        {currentWord.word}
                      </h2>
                      <div className="flex items-center gap-1.5 md:gap-2">
                        {(feedback !== null || showAnswer) && (
                          <button
                            className="p-2 md:p-3 rounded-full bg-slate-50 text-slate-400 hover:text-indigo-600 border border-slate-100 shadow-sm transition-all"
                            onClick={() => onSpeakWord(currentWord.word)}
                          >
                            <Icons.Volume size={16} />
                          </button>
                        )}
                        <button
                          className="p-2 md:p-3 rounded-full border border-orange-100 text-orange-400 bg-orange-50 hover:bg-orange-500 hover:text-white transition-all shadow-sm"
                          onClick={onAddToMistakes}
                          title="加入错题本"
                        >
                          <Icons.Plus size={16} />
                        </button>
                        <button
                          className="p-2 md:p-3 rounded-full border border-green-100 text-green-500 bg-green-50 hover:bg-green-600 hover:text-white transition-all shadow-sm"
                          onClick={onMarkAsLearned}
                          title="标记为已学会"
                        >
                          <Icons.Check size={16} />
                        </button>
                      </div>
                    </div>

                    {activeMode === 'vocabulary' && vocabPracticeType === 'meaning' && (
                      <p className="text-[10px] md:text-sm lg:text-base font-black text-slate-400 uppercase mt-1 tracking-widest opacity-60 italic text-center">
                        音标: /{sanitizeIpa(currentWord.ipa)}/
                      </p>
                    )}
                    {activeMode === 'vocabulary' && vocabPracticeType === 'ipa' && (
                      <p className="text-[10px] md:text-sm lg:text-base font-black text-indigo-500 mt-1 tracking-widest italic text-center">
                        释义:{' '}
                        {currentWord.attribute && (
                          <span className="text-indigo-400 normal-case mx-1">[{currentWord.attribute}]</span>
                        )}
                        {currentWord.translation || '---'}
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <h2 className="text-xl lg:text-3xl font-black text-slate-300 italic uppercase tracking-widest text-center">
                已学完
              </h2>
            )}
          </div>
        </div>

        {/* 输入区 */}
        <div className="w-full flex flex-col">
          {activeMode === 'vocabulary' && vocabPracticeType === 'meaning' ? (
            // 释义输入框
            <div
              className={`w-full rounded-[0.8rem] md:rounded-[1.5rem] py-1.5 px-3 md:py-1.5 md:px-4 lg:py-3 lg:px-6 min-h-[44px] md:min-h-[50px] lg:min-h-[70px] flex flex-wrap justify-center items-center gap-1.5 md:gap-3 lg:gap-4 relative shadow-inner transition-all ${
                feedback === 'success' ? 'bg-green-50/60 border-2 border-green-400'
                : feedback === 'error' ? 'bg-red-50/30 border-2 border-red-400'
                : 'bg-slate-50/50 border border-dashed border-slate-200'
              }`}
            >
              <input
                type="text"
                value={translationInput}
                onChange={e => { setTranslationInput(e.target.value); setFeedback(null); }}
                placeholder="请输入中文释义"
                disabled={feedback === 'success'}
                className="w-full bg-transparent text-center text-lg md:text-xl lg:text-3xl font-black text-slate-700 outline-none placeholder:text-slate-300 placeholder:text-sm"
                onKeyDown={e => { if (e.key === 'Enter') onCheckAnswer(); }}
              />
            </div>
          ) : (
            // IPA 字符输入展示
            <div
              className={`w-full rounded-[0.8rem] md:rounded-[1.5rem] py-1.5 px-3 md:py-1.5 md:px-4 lg:py-3 lg:px-6 min-h-[44px] md:min-h-[50px] lg:min-h-[70px] flex flex-wrap justify-center items-center gap-1.5 md:gap-3 lg:gap-4 relative shadow-inner transition-all ${
                feedback === 'success' ? 'bg-green-50/60 border-2 border-green-400'
                : feedback === 'error' ? 'bg-red-50/30 border-2 border-red-400'
                : 'bg-slate-50/50 border border-dashed border-slate-200'
              }`}
            >
              <span className="text-slate-300 text-base md:text-2xl lg:text-4xl font-serif">/</span>
              {userInput.length === 0 && !showAnswer && (
                <span className="text-[8px] md:text-xs lg:text-base font-black text-slate-300 uppercase italic opacity-40 tracking-wider">
                  点击下方键盘录入音标
                </span>
              )}
              {userInput.map((char, i) => {
                const isError = feedback === 'error' && errorDetails.includes(i);
                const isSuccess = feedback === 'success';
                const isHintVisible = activeHintIndex === i && customHint;
                return (
                  <div key={i} className="relative flex items-center justify-center">
                    <span
                      className={`text-xl md:text-2xl lg:text-4xl font-serif px-1.5 md:px-1.5 lg:px-2 cursor-pointer rounded-lg md:rounded-xl lg:rounded-2xl transition-all ${
                        selectedIndex === i
                          ? 'bg-indigo-600 text-white ring-2 md:ring-4 ring-indigo-50 shadow-xl'
                          : isError
                          ? 'text-red-500 underline decoration-2 md:decoration-4 lg:decoration-8 underline-offset-2 font-black bg-red-50'
                          : isSuccess
                          ? 'text-green-600'
                          : 'text-indigo-600 hover:bg-indigo-50'
                      }`}
                      onClick={() => {
                        if (selectedIndex === i) {
                          setSelectedIndex(null);
                          setActiveHintIndex(null);
                          setCustomHint(null);
                        } else {
                          setSelectedIndex(i);
                          if (feedback === 'error' && currentWord) {
                            const hint = getSmartHint(currentWord.word, currentWord.ipa, i);
                            if (hint) { setCustomHint(hint); setActiveHintIndex(i); }
                          }
                        }
                      }}
                    >
                      {char}
                    </span>
                    {isHintVisible && (
                      <div className="absolute top-full mt-1.5 left-1/2 -translate-x-1/2 w-44 md:w-56 lg:w-80 z-[60] animate-in slide-in-from-top-1 fade-in">
                        <div className="bg-slate-800 text-white p-2.5 md:p-4 lg:p-6 rounded-xl md:rounded-[1.5rem] shadow-2xl border border-white/10 text-[9px] md:text-xs lg:text-sm leading-relaxed relative pr-8 text-left">
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 border-6 border-transparent border-b-slate-800" />
                          <button
                            className="absolute top-2 right-2 text-slate-400 hover:text-white"
                            onClick={e => { e.stopPropagation(); setActiveHintIndex(null); }}
                          >
                            <Icons.X size={12} />
                          </button>
                          <div className="flex items-center gap-1 mb-1 text-amber-300 font-black uppercase tracking-widest text-[8px] md:text-[10px]">
                            <Icons.Lightbulb /> 语音规则
                          </div>
                          {customHint}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              <span className="text-slate-300 text-base md:text-2xl lg:text-4xl font-serif">/</span>
            </div>
          )}

          {/* 错误/正确提示行 */}
          <div className="h-3 md:h-4 lg:h-6 w-full flex justify-center items-center">
            {feedback === 'success' && (
              <span className="flex items-center gap-1 text-[9px] md:text-xs lg:text-sm font-black text-green-500 uppercase tracking-widest animate-in zoom-in-75 duration-300">
                <Icons.Check size={12} /> C'EST BON！正确
              </span>
            )}
            {feedback === 'error' && (
              <span className="text-[9px] md:text-xs lg:text-sm font-black text-red-500 uppercase tracking-widest animate-pulse">
                输入错误
              </span>
            )}
          </div>

          {/* 操作按钮行 */}
          <div className="w-full flex gap-1.5 md:gap-3 lg:gap-4 mt-0.5 md:mt-1 lg:mt-2">
            <button
              type="button"
              className="flex-1 bg-white border border-slate-200 p-2 md:p-2 lg:p-3.5 rounded-xl md:rounded-xl lg:rounded-2xl flex items-center justify-center text-slate-400 active:bg-slate-50 transition-colors"
              title="退格"
              onClick={handleBackspace}
            >
              <Icons.Delete size={18} />
            </button>

            <button
              type="button"
              className={`flex-1 border p-2 md:p-2 lg:p-3.5 rounded-xl md:rounded-xl lg:rounded-2xl flex items-center justify-center transition-all ${
                showAnswer ? 'bg-amber-100 border-amber-300 text-amber-600 shadow-inner' : 'bg-white border-slate-200 text-slate-300'
              }`}
              title="显示答案"
              onClick={() => setShowAnswer(!showAnswer)}
            >
              <Icons.Eye size={18} />
            </button>

            {feedback === 'error' && (
              <button
                type="button"
                className="flex-1 bg-slate-900 text-white p-2 md:p-2 lg:p-3.5 rounded-xl md:rounded-xl lg:rounded-2xl flex items-center justify-center hover:bg-black active:scale-90 shadow-md animate-in slide-in-from-left-1"
                onClick={onNextWord}
                title="跳过"
              >
                <Icons.Arrow size={18} />
              </button>
            )}

            {feedback === 'success' ? (
              <button
                type="button"
                className="flex-[3] bg-green-500 text-white py-2 md:py-2 lg:py-3.5 rounded-xl md:rounded-xl lg:rounded-2xl font-black uppercase text-[11px] md:text-sm lg:text-lg shadow-xl shadow-green-100 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 animate-in zoom-in-95 duration-300"
                onClick={onNextWord}
              >
                下一题 <Icons.Arrow size={16} />
              </button>
            ) : (
              <button
                type="button"
                className="flex-[3] bg-indigo-600 text-white py-2 md:py-2 lg:py-3.5 rounded-xl md:rounded-xl lg:rounded-2xl font-black uppercase text-[11px] md:text-sm lg:text-lg shadow-xl active:scale-[0.98] transition-all disabled:bg-slate-200 disabled:shadow-none"
                disabled={
                  (activeMode === 'vocabulary' && vocabPracticeType === 'meaning' && translationInput.trim().length === 0) ||
                  (!(activeMode === 'vocabulary' && vocabPracticeType === 'meaning') && userInput.length === 0) ||
                  !currentWord
                }
                onClick={onCheckAnswer}
              >
                验证答案
              </button>
            )}
          </div>
        </div>

        {/* 答案揭示区 */}
        {showAnswer && activeMode !== 'listening' && (
          <div className="w-full bg-amber-50/50 border border-amber-200 rounded-xl p-3 md:p-4 lg:p-6 text-center text-xl md:text-2xl lg:text-4xl font-serif text-amber-800 tracking-[0.2em] animate-in slide-in-from-bottom-2 shadow-inner mt-2">
            {vocabPracticeType === 'meaning' ? (
              <span className="text-indigo-500 font-sans tracking-normal">
                {currentWord?.attribute && (
                  <span className="text-indigo-400 normal-case text-lg md:text-2xl mr-2">[{currentWord.attribute}]</span>
                )}
                {currentWord?.translation || ''}
              </span>
            ) : (
              `/${sanitizeIpa(currentWord?.ipa || '')}/`
            )}
          </div>
        )}
      </div>

      {/* IPA 键盘（仅非释义模式显示） */}
      {!(activeMode === 'vocabulary' && vocabPracticeType === 'meaning') && (
        <div className="bg-white rounded-[1.2rem] md:rounded-[1.5rem] lg:rounded-[2rem] shadow-xl p-2 md:p-4 lg:p-6 flex flex-col lg:flex-row gap-1.5 md:gap-3 lg:gap-6 border border-slate-100 text-left">
          <div className="flex flex-col lg:w-1/2 gap-2 md:gap-3 lg:gap-4 text-left">
            <div className="grid grid-cols-2 gap-2 md:gap-3 lg:gap-4 text-left">
              <div className="flex flex-col gap-2 md:gap-2">
                <label className="text-[7px] md:text-[10px] lg:text-xs font-black text-slate-400 uppercase ml-1 opacity-60 text-center md:text-left">
                  元音 Voyelles
                </label>
                <div className="flex flex-wrap justify-center md:justify-start gap-1 md:gap-1.5 lg:gap-2">
                  {IPA_CATEGORIES.vowels.map(s => (
                    <IpaKey key={s} s={s} onClick={() => handleIpaKeyClick(s)} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2 md:gap-2 text-left">
                <label className="text-[7px] md:text-[10px] lg:text-xs font-black text-slate-400 uppercase ml-1 opacity-60 text-center md:text-left">
                  鼻音/半元音
                </label>
                <div className="flex flex-wrap justify-center md:justify-start gap-1 md:gap-1.5 lg:gap-2">
                  {[...IPA_CATEGORIES.nasals, ...IPA_CATEGORIES.semivowels].map(s => (
                    <IpaKey key={s} s={s} onClick={() => handleIpaKeyClick(s)} />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="pt-1 md:pt-3 lg:pt-0 lg:border-t-0 lg:border-l border-t border-slate-50 lg:pl-6 flex flex-col gap-1 md:gap-2 lg:w-1/2 text-left">
            <label className="text-[7px] md:text-[10px] lg:text-xs font-black text-slate-400 uppercase ml-1 opacity-60 text-center md:text-left">
              辅音 Consonnes
            </label>
            <div className="flex flex-wrap justify-center md:justify-start gap-1 md:gap-1.5 lg:gap-2">
              {IPA_CATEGORIES.consonants.map(s => (
                <IpaKey key={s} s={s} onClick={() => handleIpaKeyClick(s)} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
