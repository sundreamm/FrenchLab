import { signOut } from 'firebase/auth';
import { type User } from 'firebase/auth';
import { auth } from '../config/firebase';
import { Icons } from './Icons';
import { type ActiveMode } from '../types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isAdmin: boolean;
  activeMode: ActiveMode;
  learnedCount: number;
  onSwitchToVocabulary: () => void;
  onSwitchToListening: () => void;
  onOpenAdmin: () => void;
  onOpenAuth: () => void;
  onOpenLearned: () => void;
}

export function Sidebar({
  isOpen,
  onClose,
  user,
  isAdmin,
  activeMode,
  learnedCount,
  onSwitchToVocabulary,
  onSwitchToListening,
  onOpenAdmin,
  onOpenAuth,
  onOpenLearned,
}: SidebarProps) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-50 transition-opacity animate-in fade-in"
          onClick={onClose}
        />
      )}

      <div
        className={`fixed top-0 left-0 h-full w-64 bg-white shadow-2xl border-r border-slate-200 z-[105] transform transition-transform duration-300 flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 flex flex-col h-full text-left">
          <div className="flex items-center gap-3 mb-6">
            <button
              type="button"
              className="text-slate-400 hover:text-indigo-600 transition-colors active:scale-90"
              onClick={onClose}
            >
              <Icons.Menu size={20} />
            </button>
            <h2 className="font-black text-indigo-600 uppercase text-sm flex items-center gap-2">
              <Icons.Cloud size={18} /> 法语实验室
            </h2>
          </div>

          <nav className="flex flex-col gap-1 mb-8 text-left">
            <button
              className={`flex items-center gap-3 p-3 rounded-xl font-black text-xs uppercase transition-all ${
                activeMode === 'vocabulary'
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-slate-400 hover:bg-slate-50'
              }`}
              onClick={onSwitchToVocabulary}
            >
              <Icons.Book size={18} /> 词汇练习
            </button>
            <button
              className={`flex items-center gap-3 p-3 rounded-xl font-black text-xs uppercase transition-all ${
                activeMode === 'listening'
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-slate-400 hover:bg-slate-50'
              }`}
              onClick={onSwitchToListening}
            >
              <Icons.Ear size={18} /> 听力训练
            </button>

            {/* 已学会管理入口 */}
            {user && (
              <button
                className="flex items-center justify-between p-3 rounded-xl font-black text-xs uppercase transition-all text-slate-400 hover:bg-green-50 hover:text-green-600"
                onClick={() => { onOpenLearned(); onClose(); }}
              >
                <span className="flex items-center gap-3">
                  <Icons.Check size={18} /> 已学会管理
                </span>
                {learnedCount > 0 && (
                  <span className="bg-green-100 text-green-600 text-[10px] px-2 py-0.5 rounded-full">
                    {learnedCount}
                  </span>
                )}
              </button>
            )}
          </nav>

          {user ? (
            <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 overflow-hidden">
              <span className="block text-[9px] font-black text-indigo-400 uppercase mb-1 tracking-widest">
                已登录
              </span>
              <span className="block font-black text-slate-700 truncate text-xs">{user.email}</span>
            </div>
          ) : (
            <button
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-black text-xs uppercase"
              onClick={() => { onClose(); onOpenAuth(); }}
            >
              登录开启同步
            </button>
          )}

          <div className="mt-auto border-t pt-6 flex flex-col gap-2">
            {isAdmin && (
              <button
                className="w-full bg-purple-600 text-white py-3 rounded-xl font-black text-xs uppercase"
                onClick={() => { onOpenAdmin(); onClose(); }}
              >
                管理系统
              </button>
            )}
            {user && (
              <button
                className="w-full bg-red-50 text-red-500 py-3 rounded-xl font-black text-xs uppercase hover:bg-red-100 transition-colors"
                onClick={() => { signOut(auth); onClose(); }}
              >
                安全退出
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
