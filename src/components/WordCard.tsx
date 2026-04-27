import { memo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { WordEntry } from '../types';
import { Volume2, Bookmark, CheckCircle, Circle, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

export interface WordCardProps {
  key?: string | number;
  word: WordEntry;
  isBookmarked: boolean;
  isLearned: boolean;
  onBookmark: () => void;
  onLearned: () => void;
}

const WordCard = memo(({ word, isBookmarked, isLearned, onBookmark, onLearned }: WordCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  const isAiGenerated = word.id.toString().startsWith('ai-');

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="glass-card bg-white dark:bg-slate-900 p-5 md:p-6 flex flex-col gap-3 md:gap-4 relative overflow-hidden group border-slate-200 dark:border-slate-800"
    >
      {isAiGenerated && (
        <div className="absolute top-0 right-10 bg-indigo-600 text-white text-[7px] md:text-[8px] font-bold px-1.5 md:px-2 py-0.5 rounded-b-lg uppercase tracking-tighter shadow-sm flex items-center gap-1">
          <Sparkles size={8} />
          AI Synthesis
        </div>
      )}
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] md:text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-widest px-1.5 md:px-2 py-0.5 bg-indigo-50 dark:bg-indigo-900/20 rounded">
              {word.part_of_speech}
            </span>
            {word.category && (
              <span className="text-[9px] md:text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1.5 md:px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">
                {word.category}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-50 transition-colors break-words">
              {word.word}
            </h3>
            <button 
              onClick={() => speak(word.word)}
              className="p-1 text-slate-400 hover:text-indigo-600 transition-colors flex-shrink-0"
              title="Listen"
            >
              <Volume2 size={14} className="md:w-4 md:h-4" />
            </button>
          </div>
        </div>
        
        <div className="flex gap-1 md:gap-1.5 translate-x-1 -translate-y-1 md:translate-x-2 md:-translate-y-2">
          <button 
            onClick={onLearned}
            className={`p-1.5 md:p-2 rounded-full transition-all ${isLearned ? 'text-emerald-500 scale-110' : 'text-slate-300 dark:text-slate-700 hover:text-slate-400'}`}
            title={isLearned ? 'Learned' : 'Mark as learned'}
          >
            {isLearned ? <CheckCircle size={18} className="md:w-5 md:h-5" /> : <Circle size={18} className="md:w-5 md:h-5" />}
          </button>
          <button 
            onClick={onBookmark}
            className={`p-1.5 md:p-2 rounded-full transition-all ${isBookmarked ? 'text-amber-500 scale-110' : 'text-slate-300 dark:text-slate-700 hover:text-slate-400'}`}
          >
            <Bookmark size={18} className="md:w-5 md:h-5" fill={isBookmarked ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1 md:gap-2">
        <p className="bn-text text-xl md:text-2xl font-bold text-indigo-800 dark:text-indigo-300 leading-tight">
          {word.meaning_bn}
        </p>
        <p className="text-[11px] md:text-xs text-slate-900 dark:text-slate-300 leading-relaxed line-clamp-2 italic font-medium">
          "{word.definition_en}"
        </p>
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/50">
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-indigo-600 transition-colors"
        >
          {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {isExpanded ? 'Less' : 'Examples & More'}
        </button>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden space-y-5 pt-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <section>
                  <h4 className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-2 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded w-fit">Synonyms</h4>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {word.synonyms.join(', ')}
                  </p>
                </section>
                <section>
                  <h4 className="text-[10px] font-bold text-rose-600 uppercase tracking-widest mb-2 bg-rose-50 dark:bg-rose-900/20 px-2 py-0.5 rounded w-fit">Antonyms</h4>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {word.antonyms.join(', ')}
                  </p>
                </section>
              </div>

              <section className="space-y-3">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <div className="w-1 h-1 bg-indigo-600 rounded-full" />
                  Contextual Usage
                </h4>
                <div className="space-y-2">
                  {word.examples.map((ex, i) => (
                    <div key={i} className="group/ex flex items-start justify-between gap-3 text-[11px] text-slate-600 dark:text-slate-300 pl-3 border-l border-slate-200 dark:border-slate-800 italic leading-relaxed py-1 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-r-md">
                      <span className="flex-1">"{ex}"</span>
                      <button 
                        onClick={() => speak(ex)}
                        className="p-1 text-slate-400 hover:text-indigo-600 transition-colors shrink-0"
                        title="Pronounce sentence"
                      >
                        <Volume2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
});

export default WordCard;
