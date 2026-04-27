import { motion } from 'motion/react';
import { Volume2 } from 'lucide-react';
import { IdiomEntry } from '../types';

export default function IdiomCard({ idiom }: { key?: string | number, idiom: IdiomEntry }) {
  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl md:rounded-[2.5rem] p-6 md:p-8 shadow-sm transition-all hover:shadow-xl hover:shadow-indigo-500/5 group relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-3xl -mr-16 -mt-16 group-hover:bg-indigo-500/10 transition-colors" />
      
      <div className="relative z-10 flex flex-col h-full">
        <div className="flex items-center justify-between gap-4 mb-3 md:mb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-50 transition-colors">
              {idiom.expression}
            </h3>
            <button 
              onClick={() => speak(idiom.expression)}
              className="p-1 px-1.5 text-slate-400 hover:text-indigo-600 transition-colors flex-shrink-0"
              title="Listen"
            >
              <Volume2 size={16} />
            </button>
          </div>
        </div>

        <div className="mb-4 md:mb-6">
          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mb-1 uppercase tracking-widest">Meaning (English)</p>
          <p className="text-base md:text-lg font-semibold text-slate-800 dark:text-slate-200 leading-relaxed italic">"{idiom.meaning}"</p>
        </div>

        <div className="mb-6 md:mb-8">
          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mb-2 uppercase tracking-widest">Meaning (Bengali)</p>
          <p className="bn-text text-2xl md:text-3xl font-bold text-indigo-600 dark:text-indigo-400">{idiom.meaning_bn}</p>
        </div>

        <div className="space-y-3 mt-auto">
          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase tracking-widest">Examples</p>
          {idiom.examples.map((ex, idx) => (
            <div key={idx} className="flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-2 md:p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/50 group/ex">
              <span className="flex-1 italic">"{ex}"</span>
              <button 
                onClick={() => speak(ex)}
                className="opacity-100 md:opacity-0 group-hover/ex:opacity-100 p-0.5 text-slate-400 hover:text-indigo-600 transition-all shrink-0"
              >
                <Volume2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
