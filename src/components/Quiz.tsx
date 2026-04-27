import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { WordEntry } from '../types';
import { words } from '../data/words';
import { RefreshCcw, Check, X, Trophy, Volume2, Ear } from 'lucide-react';

interface QuizProps {
  onFinished: (score: number) => void;
}

export default function Quiz({ onFinished }: QuizProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [isListeningMode, setIsListeningMode] = useState(false);

  // Generate 5 random questions for a session
  const sessionWords = useMemo(() => {
    return [...words].sort(() => Math.random() - 0.5).slice(0, 5);
  }, [quizFinished]);

  const currentWord = sessionWords[currentQuestion];

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  // Distractors for Bengali meanings
  const options = useMemo(() => {
    if (!currentWord) return [];
    const others = words
      .filter(w => w.id !== currentWord.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map(w => w.meaning_bn);
    return [...others, currentWord.meaning_bn].sort(() => Math.random() - 0.5);
  }, [currentWord]);

  const handleAnswer = (answer: string) => {
    if (isAnswered) return;
    setSelectedAnswer(answer);
    setIsAnswered(true);
    const correct = answer === currentWord.meaning_bn;
    if (correct) {
        setScore(s => s + 1);
    }
  };

  const nextQuestion = () => {
    if (currentQuestion < sessionWords.length - 1) {
      setCurrentQuestion(q => q + 1);
      setIsAnswered(false);
      setSelectedAnswer(null);
    } else {
      setQuizFinished(true);
      onFinished(selectedAnswer === currentWord.meaning_bn ? score + 1 : score);
    }
  };

  const restart = () => {
    setCurrentQuestion(0);
    setIsAnswered(false);
    setSelectedAnswer(null);
    setScore(0);
    setQuizFinished(false);
  };

  if (quizFinished) {
    return (
      <div className="glass-card p-10 text-center flex flex-col items-center">
        <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center text-amber-500 mb-6">
          <Trophy size={40} />
        </div>
        <h3 className="text-3xl font-bold mb-2">Quiz Finished!</h3>
        <p className="text-slate-500 mb-6">You got {score} out of {sessionWords.length} correct.</p>
        
        <div className="w-full space-y-2 mb-8 max-h-48 overflow-y-auto pr-2 scrollbar-thin">
           <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Review Words</h4>
           {sessionWords.map((word) => (
             <div key={word.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <div className="text-left">
                   <p className="text-sm font-bold">{word.word}</p>
                   <p className="text-[10px] text-slate-400">{word.meaning_bn}</p>
                </div>
                <button 
                  onClick={() => {
                    const utterance = new SpeechSynthesisUtterance(word.word);
                    window.speechSynthesis.speak(utterance);
                  }}
                  className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                >
                   <Volume2 size={14} />
                </button>
             </div>
           ))}
        </div>

        <button onClick={restart} className="btn-primary w-full max-w-xs flex items-center justify-center gap-2">
          <RefreshCcw size={18} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentQuestion}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="glass-card p-6"
      >
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
             <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Question {currentQuestion + 1}/5</span>
             <button 
              onClick={() => setIsListeningMode(!isListeningMode)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                isListeningMode 
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400 shadow-inner' 
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
              }`}
             >
               <Ear size={12} />
               {isListeningMode ? 'Listening Mode On' : 'Standard Mode'}
             </button>
          </div>
          <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-indigo-600"
              initial={{ width: 0 }}
              animate={{ width: `${((currentQuestion + 1) / 5) * 100}%` }}
            />
          </div>
        </div>

        <div className="text-center mb-8">
          <p className="text-xs font-bold text-indigo-700 uppercase tracking-widest mb-2">
            {isListeningMode ? "Listen and identify" : "What is the meaning of"}
          </p>
          <div className="flex flex-col items-center gap-4">
             {isListeningMode ? (
               <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => speak(currentWord.word)}
                className="w-20 h-20 bg-indigo-600 text-white rounded-[2rem] flex items-center justify-center shadow-xl shadow-indigo-200 dark:shadow-none hover:bg-indigo-700 transition-colors"
               >
                 <Volume2 size={32} />
               </motion.button>
             ) : (
               <div className="flex items-center gap-3">
                 <h2 className="text-4xl font-bold text-slate-900 dark:text-white">{currentWord.word}</h2>
                 <button 
                   onClick={() => speak(currentWord.word)}
                   className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                   title="Pronounce"
                 >
                   <Volume2 size={24} />
                 </button>
               </div>
             )}
             
             {(!isListeningMode || isAnswered) && (
                <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-bold text-slate-600 uppercase italic">
                  {currentWord.part_of_speech}
                  {isListeningMode && isAnswered && ` (${currentWord.word})`}
                </span>
             )}
          </div>
        </div>

        <div className="grid gap-3">
          {options.map((option, idx) => {
            const isCorrect = option === currentWord.meaning_bn;
            const isSelected = selectedAnswer === option;
            let statusClasses = "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-950 dark:text-slate-300";
            
            if (isAnswered) {
              if (isCorrect) statusClasses = "bg-green-50 dark:bg-green-900/20 border-green-500 text-green-800 dark:text-green-400";
              else if (isSelected) statusClasses = "bg-red-50 dark:bg-red-900/20 border-red-500 text-red-800 dark:text-red-400";
              else statusClasses = "opacity-50 grayscale";
            } else {
              statusClasses += " hover:border-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 cursor-pointer";
            }

            return (
              <button
                key={idx}
                disabled={isAnswered}
                onClick={() => handleAnswer(option)}
                className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all text-lg font-medium ${statusClasses}`}
              >
                <span className="bn-text">{option}</span>
                {isAnswered && isCorrect && <Check size={20} className="text-green-500" />}
                {isAnswered && isSelected && !isCorrect && <X size={20} className="text-red-500" />}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={nextQuestion}
            className="btn-primary w-full mt-8 flex items-center justify-center gap-2"
          >
            {currentQuestion < sessionWords.length - 1 ? 'Next Question' : 'View Results'}
          </motion.button>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
