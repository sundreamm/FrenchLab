import { useState, useMemo } from 'react';
import { collection, doc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { sanitizeIpa } from '../lib/utils';
import { Icons } from './Icons';
import { type Word } from '../types';

interface AdminPanelProps {
  wordBank: Word[];
  showToast: (message: string, type?: 'success' | 'info') => void;
}

export function AdminPanel({ wordBank, showToast }: AdminPanelProps) {
  const [adminBulkText, setAdminBulkText] = useState('');
  const [adminCategoryFilter, setAdminCategoryFilter] = useState('all');
  const [editingWordId, setEditingWordId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<Word>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedWordIds, setSelectedWordIds] = useState<string[]>([]);
  const [isConfirmingBatchDelete, setIsConfirmingBatchDelete] = useState(false);

  const allCategories = useMemo(
    () => Array.from(new Set(wordBank.map(w => w.category || '综合基础'))),
    [wordBank]
  );

  const filteredWords = useMemo(() => {
    if (adminCategoryFilter === 'all') return wordBank;
    return wordBank.filter(w => w.category === adminCategoryFilter);
  }, [wordBank, adminCategoryFilter]);

  const handleBulkImport = async () => {
    if (!adminBulkText.trim()) return;
    try {
      const lines = adminBulkText.split('\n');
      const wordsRef = collection(db, 'artifacts', appId, 'public', 'data', 'words');
      const batch = writeBatch(db);
      lines.forEach(line => {
        const parts = line.split(/,|\t/).map(s => s.trim());
        if (parts[0] && parts[1]) {
          let attribute = '';
          let category = '综合基础';
          if (parts.length === 4) {
            category = parts[3];
          } else if (parts.length >= 5) {
            attribute = parts[3];
            category = parts[4];
          }
          batch.set(doc(wordsRef, encodeURIComponent(parts[0].toLowerCase())), {
            word: parts[0],
            ipa: sanitizeIpa(parts[1]),
            translation: parts[2] || '',
            attribute,
            category,
          });
        }
      });
      await batch.commit();
      showToast('部署成功', 'success');
      setAdminBulkText('');
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteWord = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'words', id));
      showToast('已删除词汇', 'info');
      setDeletingId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditWord = (word: Word) => {
    setEditingWordId(word.id);
    setEditFormData({
      word: word.word,
      ipa: sanitizeIpa(word.ipa),
      translation: word.translation || '',
      attribute: word.attribute || '',
      category: word.category || '综合基础',
    });
  };

  const handleSaveEdit = async (id: string) => {
    try {
      const dataToSave = { ...editFormData, ipa: sanitizeIpa(editFormData.ipa || '') };
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'words', id), dataToSave, { merge: true });
      setEditingWordId(null);
      showToast('修改成功', 'success');
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedWordIds(e.target.checked ? filteredWords.map(w => w.id) : []);
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    setSelectedWordIds(prev => checked ? [...prev, id] : prev.filter(wid => wid !== id));
  };

  const executeBatchDelete = async () => {
    try {
      const batch = writeBatch(db);
      selectedWordIds.forEach(id => {
        batch.delete(doc(db, 'artifacts', appId, 'public', 'data', 'words', id));
      });
      await batch.commit();
      showToast(`已批量删除 ${selectedWordIds.length} 个词汇`, 'info');
      setSelectedWordIds([]);
      setIsConfirmingBatchDelete(false);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="bg-white rounded-[2rem] shadow-2xl p-6 animate-in fade-in mt-2 flex flex-col gap-6">
      <h2 className="text-xl font-black text-purple-700 flex items-center gap-2 uppercase tracking-widest text-left">
        <Icons.Settings size={18} /> 词库管理后台
      </h2>

      {/* 批量导入 */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <h3 className="text-sm font-bold text-slate-700 mb-2">批量导入词汇</h3>
        <textarea
          className="w-full p-3 bg-white border border-slate-200 rounded-lg font-mono h-24 text-xs outline-none focus:border-purple-400 focus:ring-1"
          placeholder="格式: 单词,音标,释义,属性,分类 (例: chat,ʃa,猫,名词(n.),动物)"
          value={adminBulkText}
          onChange={e => setAdminBulkText(e.target.value)}
        />
        <button
          className="mt-2 w-full bg-purple-600 text-white py-2.5 rounded-lg font-black text-xs shadow-md"
          onClick={handleBulkImport}
        >
          部署云端
        </button>
      </div>

      {/* 词库列表 */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold text-slate-700">词库列表 ({filteredWords.length})</h3>
            {selectedWordIds.length > 0 && (
              isConfirmingBatchDelete ? (
                <div className="flex items-center gap-2 animate-in fade-in">
                  <span className="text-xs text-red-500 font-bold">确认删除 {selectedWordIds.length} 项?</span>
                  <button className="text-[10px] bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600" onClick={executeBatchDelete}>确定</button>
                  <button className="text-[10px] bg-slate-200 text-slate-600 px-2 py-1 rounded hover:bg-slate-300" onClick={() => setIsConfirmingBatchDelete(false)}>取消</button>
                </div>
              ) : (
                <button
                  className="text-[10px] bg-red-50 text-red-500 border border-red-200 px-2 py-1 rounded hover:bg-red-100 transition-colors flex items-center gap-1"
                  onClick={() => setIsConfirmingBatchDelete(true)}
                >
                  <Icons.Delete size={12} /> 批量删除 ({selectedWordIds.length})
                </button>
              )
            )}
          </div>
          <select
            value={adminCategoryFilter}
            onChange={e => {
              setAdminCategoryFilter(e.target.value);
              setSelectedWordIds([]);
              setIsConfirmingBatchDelete(false);
            }}
            className="p-1.5 text-xs rounded-lg border border-slate-200 outline-none bg-white cursor-pointer"
          >
            <option value="all">全部分类</option>
            {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto w-full border border-slate-200 rounded-xl max-h-[50vh] shadow-inner">
          <table className="w-full text-left text-xs whitespace-nowrap min-w-[700px]">
            <thead className="bg-slate-100 sticky top-0 z-10 text-slate-500">
              <tr>
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filteredWords.length > 0 && selectedWordIds.length === filteredWords.length}
                    onChange={handleSelectAll}
                    className="cursor-pointer accent-indigo-600"
                  />
                </th>
                <th className="p-3 font-bold">单词</th>
                <th className="p-3 font-bold">音标</th>
                <th className="p-3 font-bold">释义</th>
                <th className="p-3 font-bold">属性</th>
                <th className="p-3 font-bold">分类</th>
                <th className="p-3 font-bold text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredWords.map(w => (
                <tr key={w.id} className={`transition-colors ${selectedWordIds.includes(w.id) ? 'bg-indigo-50/50' : 'hover:bg-slate-50'}`}>
                  {editingWordId === w.id ? (
                    <>
                      <td className="p-2 text-center"></td>
                      <td className="p-2"><input className="border border-indigo-300 rounded p-1.5 w-full text-xs outline-none" value={editFormData.word || ''} onChange={e => setEditFormData({ ...editFormData, word: e.target.value })} /></td>
                      <td className="p-2"><input className="border border-indigo-300 rounded p-1.5 w-full text-xs outline-none" value={editFormData.ipa || ''} onChange={e => setEditFormData({ ...editFormData, ipa: e.target.value })} /></td>
                      <td className="p-2"><input className="border border-indigo-300 rounded p-1.5 w-full text-xs outline-none" value={editFormData.translation || ''} onChange={e => setEditFormData({ ...editFormData, translation: e.target.value })} /></td>
                      <td className="p-2"><input className="border border-indigo-300 rounded p-1.5 w-full text-xs outline-none" value={editFormData.attribute || ''} onChange={e => setEditFormData({ ...editFormData, attribute: e.target.value })} /></td>
                      <td className="p-2"><input className="border border-indigo-300 rounded p-1.5 w-full text-xs outline-none" value={editFormData.category || ''} onChange={e => setEditFormData({ ...editFormData, category: e.target.value })} /></td>
                      <td className="p-2 text-right">
                        <div className="flex justify-end gap-2">
                          <button className="text-green-600 bg-green-50 px-3 py-1.5 rounded-lg font-bold hover:bg-green-100 transition-colors" onClick={() => handleSaveEdit(w.id)}>保存</button>
                          <button className="text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg font-bold hover:bg-slate-200 transition-colors" onClick={() => setEditingWordId(null)}>取消</button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={selectedWordIds.includes(w.id)}
                          onChange={e => handleSelectRow(w.id, e.target.checked)}
                          className="cursor-pointer accent-indigo-600"
                        />
                      </td>
                      <td className="p-3 font-black text-slate-800 text-sm">{w.word}</td>
                      <td className="p-3 text-slate-500 font-serif">/{w.ipa}/</td>
                      <td className="p-3 text-indigo-500 font-bold">{w.translation}</td>
                      <td className="p-3 text-indigo-400 font-bold normal-case">{w.attribute || '-'}</td>
                      <td className="p-3">
                        <span className="bg-slate-100 text-slate-500 px-2 py-1 rounded text-[10px] uppercase font-bold">{w.category}</span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button className="text-indigo-500 hover:text-indigo-700 p-1.5 hover:bg-indigo-50 rounded transition-colors" onClick={() => handleEditWord(w)} title="编辑">
                            <Icons.Pencil size={16} />
                          </button>
                          <button
                            className={`p-1.5 rounded transition-colors text-xs font-bold ${deletingId === w.id ? 'bg-red-500 text-white' : 'text-red-400 hover:bg-red-50'}`}
                            onClick={() => deletingId === w.id ? handleDeleteWord(w.id) : setDeletingId(w.id)}
                            title="删除"
                          >
                            {deletingId === w.id ? '确认删除' : <Icons.Delete size={16} />}
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
              {filteredWords.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-400 font-bold italic tracking-widest">
                    该分类下暂无词汇数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
