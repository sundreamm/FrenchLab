import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../config/firebase';
import { Icons } from './Icons';

interface AuthModalProps {
  onClose: () => void;
}

export function AuthModal({ onClose }: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      onClose();
    } catch (e: any) {
      setAuthError(e.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="max-w-sm w-full bg-white rounded-3xl shadow-2xl p-8 relative"
        onClick={e => e.stopPropagation()}
      >
        <button className="absolute top-4 right-4 text-slate-300" onClick={onClose}>
          <Icons.X />
        </button>
        <h1 className="text-xl font-black text-center mb-6 text-indigo-600 tracking-widest uppercase text-sm">
          FRENCH LAB
        </h1>
        <form className="space-y-4" onSubmit={handleSubmit}>
          {authError && (
            <p className="text-[10px] text-red-500 font-bold bg-red-50 p-2 rounded">{authError}</p>
          )}
          <input
            className="w-full p-4 bg-slate-50 border rounded-xl outline-none text-sm"
            type="email"
            placeholder="邮箱"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
          <input
            className="w-full p-4 bg-slate-50 border rounded-xl outline-none text-sm"
            type="password"
            placeholder="密码"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-4 rounded-xl font-black uppercase shadow-lg active:scale-95 transition-all text-sm"
          >
            确认进入
          </button>
        </form>
      </div>
    </div>
  );
}
