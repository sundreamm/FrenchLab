import { type User } from 'firebase/auth';
import { doc, deleteDoc } from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { Icons } from './Icons';
import { type Word, type ActiveMode } from '../types';

interface MistakesPanelProps {
  user: User | null;
  activeMode: ActiveMode;
  mistakes: Word[];
  listeningMistakes: Word[];
  onBack: () => void;
  onStartFocused: () => void;
  onOpenAuth: () => void;
}

export function MistakesPanel({
  user,
  activeMode,
  mistakes,
  listeningMistakes,
  onBack,
  onStartFocused,
  onOpenAuth,
}: MistakesPanelProps) {
  const activeMistakes = activeMode === 'listening' ? listeningMistakes : mistakes;
  const collectionName = activeMode === 'listening' ? 'listening_mistakes' : 'mistakes';

  const handleRemove = (id: string) => {
    if (!user) return;
    deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, collectionName, id));
  };

  return (
    <div className="bg-white rounded-[1.2rem] md:rounded-[1.5rem] shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in slide-in-from-right-8 duration-300 mx-2 text-left">
      <div className="bg-slate-50 p-4 border-b flex justify-between items-center text-left">
        <button
          className="text-[10px] font-black text-indigo-600 uppercase bg-white px-4 py-2 rounded-xl border border-slate-200"
          onClick={onBack}
        >
          返回
        </button>
        <button
          className="bg-orange-500 text-white px-4 py-2 rounded-xl font-black text-[10px] uppercase shadow-md disabled:opacity-40"
          disabled={(!mistakes.length && !listeningMistakes.length) || !user}
          onClick={onStartFocused}
        >
          顺序强化训练
        </button>
      </div>

      {!user ? (
        <div className="p-10 flex flex-col items-center justify-center text-center gap-4">
          <Icons.Cloud size={32} className="text-slate-200" />
          <p className="text-slate-600 font-black text-xs uppercase">登录同步</p>
          <button
            className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black text-xs uppercase"
            onClick={onOpenAuth}
          >
            登录
          </button>
        </div>
      ) : (
        <div className="max-h-[40vh] md:max-h-[60vh] overflow-y-auto divide-y divide-slate-100 text-left">
          {activeMistakes.length === 0 ? (
            <div className="p-16 text-center text-slate-300 font-black text-sm italic uppercase tracking-widest">
              空空如也
            </div>
          ) : (
            activeMistakes
              .slice()
              .sort((a, b) => (a.lastMistakeAt || 0) - (b.lastMistakeAt || 0))
              .map(m => (
                <div
                  key={m.id}
                  className="p-4 px-6 flex items-center justify-between group text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="flex flex-col leading-tight text-left">
                    <h4 className="text-sm md:text-lg font-black text-slate-800 text-left">{m.word}</h4>
                    <p className="text-[9px] md:text-[11px] font-bold text-indigo-500 mt-0.5 text-left">
                      {m.attribute && (
                        <span className="text-indigo-400 normal-case mr-1">[{m.attribute}]</span>
                      )}
                      {m.translation}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="p-2 text-slate-200 hover:text-red-500 transition-all"
                    onClick={() => handleRemove(m.id)}
                  >
                    <Icons.X size={14} />
                  </button>
                </div>
              ))
          )}
        </div>
      )}
    </div>
  );
}
