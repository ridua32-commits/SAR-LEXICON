import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, RotateCw, Languages } from 'lucide-react';
import { WordEntry } from '../types';

interface FlashcardProps {
  key?: any;
  word: WordEntry;
}

export default function Flashcard({ word }: FlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="perspective-1000 w-full max-w-sm mx-auto h-96 group cursor-pointer" onClick={() => setIsFlipped(!isFlipped)}>
      <motion.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
        className="relative w-full h-full preserve-3d"
      >
        {/* Front Side */}
        <div className="absolute inset-0 backface-hidden bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-10 flex flex-col items-center justify-center text-center shadow-xl group-hover:border-indigo-500/50 transition-colors">
          <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-900/30 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-8">
            <Languages size={32} />
          </div>
          <h3 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter mb-4">{word.word}</h3>
          <span className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-full text-xs font-bold uppercase tracking-widest">{word.part_of_speech}</span>
          
          <div className="absolute bottom-10 flex items-center gap-2 text-slate-400 text-sm font-bold uppercase tracking-widest opacity-50">
            <RotateCw size={14} />
            <span>Click to flip</span>
          </div>
        </div>

        {/* Back Side */}
        <div 
          className="absolute inset-0 backface-hidden bg-indigo-600 rounded-[2.5rem] p-10 flex flex-col items-center justify-center text-center text-white shadow-xl shadow-indigo-500/30"
          style={{ transform: 'rotateY(180deg)' }}
        >
          <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">Meaning in Bengali</p>
          <h4 className="bn-text text-5xl font-black mb-8 leading-tight">{word.meaning_bn}</h4>
          
          <div className="w-full h-px bg-white/20 mb-8" />
          
          <p className="text-sm font-medium italic opacity-90 px-4">"{word.definition_en}"</p>
          
          <button 
            onClick={(e) => { e.stopPropagation(); speak(word.word); }}
            className="mt-8 p-4 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
          >
            <Volume2 size={24} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
