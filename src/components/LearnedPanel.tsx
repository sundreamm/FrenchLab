import { useState, useMemo } from 'react';
import { type User } from 'firebase/auth';
import { doc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { Icons } from './Icons';
import { type Word } from '../types';

interface LearnedPanelProps {
  user: User | null;
  learnedWords: Word[];
  showToast: (message: string, type?: 'success' | 'info') => void;
  onOpenAuth: () => void;
}

export function LearnedPanel({ user, learnedWords, showToast, onOpenAuth }: LearnedPanelProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);

  // 从已学会词汇中提取所有分类
  const categories = useMemo(
    () => Array.from(new Set(learnedWords.map(w => w.category || '综合基础'))).sort(),
    [learnedWords]
  );

  // 当前分类过滤后的词汇列表
  const displayedWords = useMemo(
    () => categoryFilter === 'all'
      ? learnedWords
      : learnedWords.filter(w => (w.category || '综合基础') === categoryFilter),
    [learnedWords, categoryFilter]
  );

  const handleCategoryChange = (cat: string) => {
    setCategoryFilter(cat);
    setSelectedIds([]);       // 切换分类时清空选择
    setIsConfirming(false);
  };

  // 全选/取消全选作用于当前过滤列表
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedIds(e.target.checked ? displayedWords.map(w => w.id) : []);
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    setSelectedIds(prev => checked ? [...prev, id] : prev.filter(i => i !== id));
  };

  const handleUnlearnOne = async (id: string) => {
    if (!user) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'learned', id));
    setSelectedIds(prev => prev.filter(i => i !== id));
    showToast('已移出已学会', 'info');
  };

  const handleBatchUnlearn = async () => {
    if (!user || selectedIds.length === 0) return;
    const batch = writeBatch(db);
    selectedIds.forEach(id => {
      batch.delete(doc(db, 'artifacts', appId, 'users', user.uid, 'learned', id));
    });
    await batch.commit();
    showToast(`已移出 ${selectedIds.length} 个词汇`, 'info');
    setSelectedIds([]);
    setIsConfirming(false);
  };

  if (!user) {
    return (
      <div className="bg-white rounded-[1.5rem] shadow-2xl border border-slate-200 overflow-hidden mx-2 animate-in fade-in mt-2">
        <div className="p-16 flex flex-col items-center justify-center text-center gap-4">
          <Icons.Check size={32} className="text-slate-200" />
          <p className="text-slate-600 font-black text-xs uppercase">登录后查看已学会词汇</p>
          <button
            className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black text-xs uppercase"
            onClick={onOpenAuth}
          >
            登录
          </button>
        </div>
      </div>
    );
  }

  const allSelected = displayedWords.length > 0 && selectedIds.length === displayedWords.length;

  return (
    <div className="bg-white rounded-[1.5rem] shadow-2xl border border-slate-200 overflow-hidden mx-2 animate-in fade-in mt-2">

      {/* ── 顶部操作栏 ── */}
      <div className="bg-slate-50 px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          {/* 标题 + 总数 */}
          <span className="font-black text-slate-700 text-sm">
            已学会
            <span className="ml-2 bg-green-100 text-green-600 text-[10px] px-2 py-0.5 rounded-full font-black">
              {learnedWords.length}
            </span>
            {categoryFilter !== 'all' && (
              <span className="ml-1 text-slate-400 text-[10px] font-bold">
                · 当前分类 {displayedWords.length}
              </span>
            )}
          </span>

          {/* 全选（作用于当前过滤列表） */}
          {displayedWords.length > 0 && (
            <label className="flex items-center gap-1.5 text-xs text-slate-400 font-bold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={handleSelectAll}
                className="accent-indigo-600 cursor-pointer"
              />
              全选
            </label>
          )}
        </div>

        {/* 批量移除 */}
        {selectedIds.length > 0 && (
          isConfirming ? (
            <div className="flex items-center gap-2 animate-in fade-in">
              <span className="text-xs text-red-500 font-bold">
                确认移出 {selectedIds.length} 项?
              </span>
              <button
                className="text-[10px] bg-red-500 text-white px-2.5 py-1 rounded-lg hover:bg-red-600 font-bold"
                onClick={handleBatchUnlearn}
              >
                确定
              </button>
              <button
                className="text-[10px] bg-slate-200 text-slate-600 px-2.5 py-1 rounded-lg hover:bg-slate-300 font-bold"
                onClick={() => setIsConfirming(false)}
              >
                取消
              </button>
            </div>
          ) : (
            <button
              className="flex items-center gap-1 text-[10px] bg-orange-50 text-orange-500 border border-orange-200 px-2.5 py-1.5 rounded-lg hover:bg-orange-100 transition-colors font-bold animate-in fade-in"
              onClick={() => setIsConfirming(true)}
            >
              <Icons.X size={11} /> 批量移出 ({selectedIds.length})
            </button>
          )
        )}
      </div>

      {/* ── 分类筛选栏 ── */}
      {categories.length > 1 && (
        <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => handleCategoryChange('all')}
            className={`shrink-0 px-3 py-1 rounded-full text-[10px] font-black uppercase transition-all border ${
              categoryFilter === 'all'
                ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                : 'bg-white text-slate-400 border-slate-200 hover:border-indigo-300 hover:text-indigo-500'
            }`}
          >
            全部
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={`shrink-0 px-3 py-1 rounded-full text-[10px] font-black uppercase transition-all border ${
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                  : 'bg-white text-slate-400 border-slate-200 hover:border-indigo-300 hover:text-indigo-500'
              }`}
            >
              {cat}
              <span className={`ml-1 text-[9px] ${categoryFilter === cat ? 'text-white/70' : 'text-slate-300'}`}>
                {learnedWords.filter(w => (w.category || '综合基础') === cat).length}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* ── 词汇列表 ── */}
      {displayedWords.length === 0 ? (
        <div className="p-16 text-center text-slate-300 font-black text-sm italic uppercase tracking-widest">
          {learnedWords.length === 0 ? '暂无已学会词汇' : '该分类暂无已学会词汇'}
        </div>
      ) : (
        <div className="max-h-[55vh] overflow-y-auto divide-y divide-slate-50">
          {displayedWords.map(w => (
            <div
              key={w.id}
              className={`flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50 ${
                selectedIds.includes(w.id) ? 'bg-green-50/60' : ''
              }`}
            >
              <input
                type="checkbox"
                checked={selectedIds.includes(w.id)}
                onChange={e => handleSelectRow(w.id, e.target.checked)}
                className="accent-indigo-600 cursor-pointer shrink-0"
              />
              <div className="flex-1 min-w-0">
                <span className="font-black text-slate-800 text-sm">{w.word}</span>
                <span className="ml-2 text-slate-400 font-serif text-xs">/{w.ipa}/</span>
                {w.attribute && (
                  <span className="ml-1.5 text-[10px] text-indigo-400 font-bold">[{w.attribute}]</span>
                )}
                {w.translation && (
                  <p className="text-[11px] text-indigo-500 font-bold mt-0.5 truncate">{w.translation}</p>
                )}
              </div>
              {/* 仅在"全部"模式下显示分类标签，避免冗余 */}
              {categoryFilter === 'all' && w.category && (
                <span className="text-[9px] bg-slate-100 text-slate-400 px-2 py-0.5 rounded font-bold uppercase shrink-0">
                  {w.category}
                </span>
              )}
              <button
                className="shrink-0 p-1.5 text-slate-300 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-all"
                title="移出已学会"
                onClick={() => handleUnlearnOne(w.id)}
              >
                <Icons.X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
        <p className="text-[10px] text-slate-400 font-bold">
          移出后，词汇将重新出现在练习池中
        </p>
      </div>
    </div>
  );
}
