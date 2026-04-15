interface IpaKeyProps {
  s: string;
  onClick: () => void;
}

export function IpaKey({ s, onClick }: IpaKeyProps) {
  return (
    <button
      type="button"
      className="w-10 h-10 md:w-11 md:h-11 lg:w-12 lg:h-12 flex items-center justify-center bg-white border border-slate-200 rounded-lg md:rounded-[1.5rem] font-serif text-sm md:text-lg lg:text-xl text-slate-700 hover:bg-indigo-600 hover:text-white transition-all shadow-sm active:scale-90"
      onClick={onClick}
    >
      {s}
    </button>
  );
}
