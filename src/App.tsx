import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  BookOpen, 
  Heart, 
  BrainCircuit, 
  Star,
  X,
  Trophy,
  Zap,
  BarChart3,
  Calendar,
  Loader2,
  Volume2,
  Sparkles,
  Info,
  LayoutGrid,
  ChevronLeft,
  Menu,
  Languages,
  CheckCircle2,
  Target,
  ArrowRight,
  Shuffle
} from 'lucide-react';
import { words as initialWords } from './data/words';
import { allIdioms } from './data/idioms';
import { WordEntry, PartOfSpeech, IdiomEntry } from './types';
import { useStorage } from './hooks/useStorage';
import WordCard from './components/WordCard';
import IdiomCard from './components/IdiomCard';
import Flashcard from './components/Flashcard';
import Quiz from './components/Quiz';
import { fetchWordDefinition } from './services/geminiService';

type View = 'dashboard' | 'explore' | 'practice' | 'journey' | 'bookmarks' | 'about' | 'categories' | 'idioms' | 'flashcards';

export default function App() {
  const [view, setView] = useState<View>('dashboard');
  const [isFlashcardMode, setIsFlashcardMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPos, setSelectedPos] = useState<PartOfSpeech | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<'reading' | 'writing' | 'speaking' | 'listening' | 'all'>('all');
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleKey, setShuffleKey] = useState(0);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  const { progress, toggleBookmark, toggleLearned, updateQuizStats, updateJourney, addCustomWord } = useStorage();

  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
             (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  const allWords = useMemo(() => {
    const combined = [...initialWords, ...(progress.customWords || [])];
    const unique = new Map();
    combined.forEach(w => unique.set(w.id, w));
    return Array.from(unique.values()) as WordEntry[];
  }, [progress.customWords]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const motivation = useMemo(() => {
    const quotes = [
      "The limits of my language mean the limits of my world.",
      "One language sets you in a corridor for life. Two languages open every door along the way.",
      "Learning is a treasure that will follow its owner everywhere.",
      "A different language is a different vision of life.",
      "Language is the road map of a culture. It tells you where its people come from and where they are going."
    ];
    return quotes[new Date().getDate() % quotes.length];
  }, []);

  const skillOfTheDay = useMemo(() => {
    const skills = [
      {
        title: "Effective Communication",
        desc: "Use words like \"Orchestrate\" and \"Eloquent\" to sound more professional in meetings."
      },
      {
        title: "Academic Writing",
        desc: "Master transitional phrases like \"Furthermore\" and \"Consequently\" for better flow."
      },
      {
        title: "Public Speaking",
        desc: "Focus on clarity and emphasis using powerful verbs like \"Advocate\" and \"Implement\"."
      },
      {
        title: "Critical Thinking",
        desc: "Enhance your analysis by using words like \"Scrutinize\" and \"Evaluate\" in your reports."
      }
    ];
    return skills[new Date().getDate() % skills.length];
  }, []);

  const dailyDiscoveries = useMemo(() => {
    const daySeed = new Date().toDateString();
    // A simple hash function to seed the random selection
    let hash = 0;
    for (let i = 0; i < daySeed.length; i++) {
        hash = ((hash << 5) - hash) + daySeed.charCodeAt(i);
        hash |= 0;
    }
    
    // Pick 4 random words that are NOT learned yet
    const unlearned = allWords.filter(w => !progress.learnedIds.includes(w.id));
    const pool = unlearned.length > 0 ? unlearned : allWords;
    
    const selected: WordEntry[] = [];
    const poolCopy = [...pool];
    
    for (let i = 0; i < 4 && poolCopy.length > 0; i++) {
        const index = Math.abs(hash + i) % poolCopy.length;
        selected.push(poolCopy.splice(index, 1)[0]);
    }
    
    return selected;
  }, [allWords, progress.learnedIds]);

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  // Dark Mode side effect
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  // Word of the Day
  const wordOfTheDay = useMemo(() => {
    const day = new Date().getDate();
    return allWords[day % allWords.length];
  }, [allWords]);

  // Journey Recommendation
  const journeyWords = useMemo(() => {
    const unlearned = allWords.filter(w => !progress.learnedIds.includes(w.id));
    return unlearned.slice(0, 3);
  }, [progress.learnedIds, allWords]);

  // Filtered lists
  const filteredWords = useMemo(() => {
    setCurrentPage(1); // Reset page on filter change
    let list = allWords;
    if (view === 'bookmarks') {
      list = allWords.filter(w => progress.bookmarkedIds.includes(w.id));
    } else if (view === 'journey') {
        list = journeyWords;
    }
    
    let result = list.filter(w => {
      const matchesSearch = w.word.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           w.meaning_bn.includes(searchQuery);
      const matchesPos = selectedPos === 'all' || w.part_of_speech === selectedPos;
      const matchesCategory = selectedCategory === 'all' || w.category === selectedCategory;
      return matchesSearch && matchesPos && matchesCategory;
    });

    if (isShuffled && !searchQuery) {
      result = [...result].sort(() => 0.5 - Math.random());
    }

    return result;
  }, [searchQuery, selectedPos, selectedCategory, view, progress.bookmarkedIds, journeyWords, allWords, isShuffled, shuffleKey]);

  const filteredIdioms = useMemo(() => {
    return allIdioms.filter(idiom => 
      idiom.expression.toLowerCase().includes(searchQuery.toLowerCase()) || 
      idiom.meaning_bn.includes(searchQuery)
    );
  }, [searchQuery]);

  const handleAiLookup = async () => {
    if (!searchQuery.trim()) return;
    
    setIsAiLoading(true);
    try {
      const response = await fetchWordDefinition(searchQuery);
      setIsAiLoading(false);
      
      if (response) {
        const newWord: WordEntry = {
          id: `ai-${Date.now()}`,
          word: searchQuery,
          part_of_speech: response.part_of_speech as any,
          meaning_bn: response.meaning_bn,
          definition_en: response.definition_en,
          synonyms: response.synonyms,
          antonyms: response.antonyms,
          examples: response.examples,
          category: 'writing'
        };
        
        // Check if word already exists to avoid duplicates
        if (!allWords.some(w => w.word.toLowerCase() === newWord.word.toLowerCase())) {
          addCustomWord(newWord);
          setSearchQuery('');
        }
      }
    } catch (error) {
      setIsAiLoading(false);
      console.error('AI Lookup failed:', error);
    }
  };

  const navigateTo = (newView: View) => {
    if (newView === 'explore') {
      setIsShuffled(true);
      setShuffleKey(prev => prev + 1);
    }
    setView(newView);
  };

  const posList: (PartOfSpeech | 'all')[] = ['all', 'noun', 'verb', 'adjective', 'adverb', 'preposition'];

  return (
    <div className="flex flex-col md:flex-row h-screen bg-slate-50 dark:bg-[#020617] text-slate-900 dark:text-slate-100 overflow-hidden transition-colors duration-300">
      {/* Sidebar - Desktop */}
      <aside className={`hidden md:flex ${isSidebarCollapsed ? 'lg:w-72 md:w-24' : 'w-72'} flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 transition-all duration-300 flex-shrink-0 overflow-hidden relative group`}>
        <div className={`flex ${isSidebarCollapsed ? 'md:flex-col lg:flex-row md:items-center' : 'items-center justify-between'} mb-10 px-2 transition-all gap-4`}>
          <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className={`lg:hidden w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 transition-colors ${isSidebarCollapsed ? 'order-first' : 'order-last'}`}
            title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isSidebarCollapsed ? <Menu size={16} /> : <ChevronLeft size={16} />}
          </button>

          <div className={`flex items-center gap-3 ${isSidebarCollapsed ? 'md:flex-col lg:flex-row' : ''}`}>
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex-shrink-0 flex items-center justify-center text-white shadow-lg shadow-indigo-100 dark:shadow-none">
              <span className="font-bold text-xl font-sans">SAR</span>
            </div>
            {!isSidebarCollapsed && (
              <motion.h1 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap"
              >
                LEXICON
              </motion.h1>
            )}
            {isSidebarCollapsed && (
               <motion.h1 
               initial={{ opacity: 0 }} 
               animate={{ opacity: 1 }}
               className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap lg:block md:hidden"
             >
               LEXICON
             </motion.h1>
            )}
          </div>
        </div>

        <nav className="space-y-1 mb-8">
          {[
            { id: 'dashboard', icon: LayoutGrid, label: 'Dashboard', count: null },
            { id: 'explore', icon: BookOpen, label: 'Vocabulary Explorer', count: allWords.length },
            { id: 'flashcards', icon: Languages, label: 'Memory Flashcards', count: null },
            { id: 'idioms', icon: Sparkles, label: 'Idioms & Phrases', count: allIdioms.length },
            { id: 'categories', icon: LayoutGrid, label: 'Skill Categories', count: null },
            { id: 'journey', icon: Zap, label: 'Learning Journey', count: null },
            { id: 'practice', icon: BrainCircuit, label: 'Smart Quiz', count: null },
            { id: 'bookmarks', icon: Heart, label: 'My Favorites', count: progress.bookmarkedIds.length },
            { id: 'about', icon: Info, label: 'About SAR Lexicon', count: null },
          ].map(item => (
            <button
              key={item.id}
              onClick={() => navigateTo(item.id as any)}
              className={`w-full flex items-center ${isSidebarCollapsed ? 'lg:justify-between md:justify-center' : 'justify-between'} px-3 py-3.5 rounded-xl transition-all ${
                view === item.id 
                ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 font-bold shadow-sm' 
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
              title={isSidebarCollapsed ? item.label : ""}
            >
              <div className="flex items-center gap-3">
                <item.icon size={20} fill={view === item.id ? 'currentColor' : 'none'} fillOpacity={0.1} className="flex-shrink-0" />
                <span className={`text-sm whitespace-nowrap ${isSidebarCollapsed ? 'lg:block md:hidden' : 'block'}`}>{item.label}</span>
              </div>
              {!isSidebarCollapsed && item.count !== null && (
                <span className="text-[10px] opacity-60 font-bold bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                  {item.count}
                </span>
              )}
              {isSidebarCollapsed && item.count !== null && (
                <span className="lg:block md:hidden text-[10px] opacity-60 font-bold bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                    {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        {(!isSidebarCollapsed || (isSidebarCollapsed && true)) && (
          <section className={`mt-auto space-y-4 ${isSidebarCollapsed ? 'lg:block md:hidden' : 'block'}`}>
            <div className="bg-gradient-to-br from-slate-800 to-slate-950 dark:from-indigo-600 dark:to-indigo-800 rounded-2xl p-5 text-white shadow-xl">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-[10px] font-bold uppercase tracking-widest opacity-70">Knowledge Mastery</h3>
                <Trophy size={14} className="text-amber-400" />
              </div>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-3xl font-bold">{progress.learnedIds.length}</span>
                <span className="text-xs opacity-60">/ {allWords.length} words</span>
              </div>
              <div className="w-full bg-white/20 h-2 rounded-full mt-3 overflow-hidden">
                <motion.div 
                  className="bg-white h-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${(progress.learnedIds.length / allWords.length) * 100}%` }}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
               <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl">
                 <span className="block text-[8px] uppercase tracking-widest text-slate-400 font-bold mb-1">Quizzes</span>
                 <span className="text-lg font-bold text-indigo-600">{progress.quizStats.totalTaken}</span>
               </div>
               <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl">
                 <span className="block text-[8px] uppercase tracking-widest text-slate-400 font-bold mb-1">Score</span>
                 <span className="text-lg font-bold text-emerald-500">
                  {progress.quizStats.totalTaken > 0 
                    ? Math.round((progress.quizStats.correctAnswers / (progress.quizStats.totalTaken * 5)) * 100)
                    : 0}%
                 </span>
               </div>
            </div>
          </section>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50 dark:bg-[#020617] overflow-hidden">
        {/* Header - Fixed Top */}
        <header className="h-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 md:px-10 shrink-0 z-40 sticky top-0 backdrop-blur-md bg-white/90 dark:bg-slate-900/90">
          <div className="md:hidden flex items-center gap-3">
             <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
               <span className="font-bold text-sm">SAR</span>
             </div>
             <h1 className="text-lg font-bold dark:text-white">LEXICON</h1>
          </div>

          <div className="flex-1 max-w-xl md:ml-0 md:mr-8 mx-4">
             <div className="relative group">
               <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={18} />
               <input 
                 type="text" 
                 placeholder="Search words by English or Bangla..."
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 className="input-field pl-12 py-3 text-sm text-slate-900 dark:text-white"
               />
               {searchQuery && (
                 <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600"
                 >
                   <X size={18} />
                 </button>
               )}
             </div>
          </div>

          <div className="flex items-center gap-3">
          </div>
        </header>

        {/* content body scrollable */}
        <main className="flex-1 overflow-y-auto p-6 md:p-10 space-y-10 scroll-smooth pb-32 md:pb-12 bg-slate-50 dark:bg-[#020617]">
          <AnimatePresence mode="wait">
            {view === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-7xl mx-auto space-y-12"
              >
                {/* Hero / Streak Section */}
                <div className="relative overflow-hidden bg-slate-900 rounded-3xl md:rounded-[3rem] p-6 md:p-16 text-white shadow-2xl">
                  <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/30 blur-[120px] -mr-40 -mt-40 transition-colors" />
                  <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 items-center">
                    <div>
                      <div className="flex items-center gap-3 mb-6 md:mb-8">
                        <div className="flex -space-x-3">
                          {[1,2,3,4].map(i => (
                            <div key={i} className="w-8 h-8 md:w-10 md:h-10 rounded-full border-2 md:border-4 border-slate-900 bg-slate-800 flex items-center justify-center overflow-hidden">
                              <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 10}`} alt="avatar" />
                            </div>
                          ))}
                        </div>
                        <p className="text-slate-400 font-bold text-[10px] md:text-sm tracking-widest uppercase">Join 12k+ Learners</p>
                      </div>
                      <h1 className="text-4xl md:text-7xl font-black mb-6 md:mb-8 leading-[1.05] tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-slate-400">
                        {greeting}, <span className="text-indigo-400">Learner!</span><br />Ready for today?
                      </h1>
                      <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                        <button 
                          onClick={() => navigateTo('explore')}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 md:px-8 py-3.5 md:py-5 rounded-xl md:rounded-2xl font-black text-base md:text-lg transition-all shadow-xl shadow-indigo-500/20 active:scale-95 text-center"
                        >
                          Continue Explorer
                        </button>
                        <button 
                          onClick={() => navigateTo('practice')}
                          className="bg-white/10 hover:bg-white/20 backdrop-blur-xl text-white px-6 md:px-8 py-3.5 md:py-5 rounded-xl md:rounded-2xl font-black text-base md:text-lg transition-all active:scale-95 text-center"
                        >
                          Daily Quiz
                        </button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 md:gap-6">
                      <div className="bg-white/5 backdrop-blur-3xl border border-white/10 p-5 md:p-8 rounded-2xl md:rounded-[2.5rem] flex flex-col items-center justify-center text-center group hover:bg-white/10 transition-all cursor-default">
                        <div className="w-10 h-10 md:w-14 md:h-14 bg-amber-400/20 rounded-xl md:rounded-2xl flex items-center justify-center text-amber-400 mb-2 md:mb-4 group-hover:scale-110 transition-transform">
                          <Zap size={20} className="md:w-7 md:h-7" fill="currentColor" />
                        </div>
                        <span className="text-2xl md:text-4xl font-black text-white mb-1">{progress.streak.current}</span>
                        <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest opacity-60">Day Streak</span>
                      </div>
                      
                      <div className="bg-white/5 backdrop-blur-3xl border border-white/10 p-5 md:p-8 rounded-2xl md:rounded-[2.5rem] flex flex-col items-center justify-center text-center group hover:bg-white/10 transition-all cursor-default">
                        <div className="w-10 h-10 md:w-14 md:h-14 bg-emerald-400/20 rounded-xl md:rounded-2xl flex items-center justify-center text-emerald-400 mb-2 md:mb-4 group-hover:scale-110 transition-transform">
                          <CheckCircle2 size={20} className="md:w-7 md:h-7" />
                        </div>
                        <span className="text-2xl md:text-4xl font-black text-white mb-1">{progress.learnedIds.length}</span>
                        <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest opacity-60">Mastered</span>
                      </div>
                      
                      <div className="bg-white/5 backdrop-blur-3xl border border-white/10 p-5 md:p-8 rounded-2xl md:rounded-[2.5rem] flex flex-col items-center justify-center text-center group hover:bg-white/10 transition-all cursor-default">
                        <div className="w-10 h-10 md:w-14 md:h-14 bg-indigo-400/20 rounded-xl md:rounded-2xl flex items-center justify-center text-indigo-400 mb-2 md:mb-4 group-hover:scale-110 transition-transform">
                          <BookOpen size={20} className="md:w-7 md:h-7" />
                        </div>
                        <span className="text-2xl md:text-4xl font-black text-white mb-1">{allWords.length}</span>
                        <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest opacity-60">Words Total</span>
                      </div>
                      
                      <div className="bg-white/5 backdrop-blur-3xl border border-white/10 p-5 md:p-8 rounded-2xl md:rounded-[2.5rem] flex flex-col items-center justify-center text-center group hover:bg-white/10 transition-all cursor-default">
                        <div className="w-10 h-10 md:w-14 md:h-14 bg-rose-400/20 rounded-xl md:rounded-2xl flex items-center justify-center text-rose-400 mb-2 md:mb-4 group-hover:scale-110 transition-transform">
                          <Target size={20} className="md:w-7 md:h-7" />
                        </div>
                        <span className="text-2xl md:text-4xl font-black text-white mb-1">
                          {Math.round((progress.learnedIds.length / allWords.length) * 100)}%
                        </span>
                        <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest opacity-60">Goal Progress</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                  <div className="lg:col-span-2 space-y-8 md:space-y-10">
                    <section>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-8">
                        <h3 className="text-xl md:text-2xl font-black tracking-tight text-slate-900 dark:text-white italic">Recently <span className="text-indigo-600 not-italic">Learned</span></h3>
                        <button onClick={() => navigateTo('explore')} className="text-indigo-600 font-bold text-sm hover:underline self-start sm:self-auto">View All</button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 md:gap-6">
                        {progress.learnedIds.slice(-4).reverse().map(id => {
                          const word = allWords.find(w => w.id === id);
                          if (!word) return null;
                          return (
                            <WordCard 
                              key={word.id} 
                              word={word}
                              isBookmarked={progress.bookmarkedIds.includes(word.id)}
                              isLearned={progress.learnedIds.includes(word.id)}
                              onBookmark={() => toggleBookmark(word.id)}
                              onLearned={() => toggleLearned(word.id)}
                            />
                          );
                        })}
                        {progress.learnedIds.length === 0 && (
                          <div className="col-span-full bg-slate-100 dark:bg-slate-900/50 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl md:rounded-[2.5rem] p-8 md:p-12 text-center">
                            <p className="text-slate-500 font-medium text-sm">You haven't mastered any words yet. Start exploring!</p>
                          </div>
                        )}
                      </div>
                    </section>

                    <section className="pt-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-8">
                        <div className="space-y-1">
                          <h3 className="text-xl md:text-2xl font-black tracking-tight text-slate-900 dark:text-white italic">Daily <span className="text-indigo-600 not-italic">Discoveries</span></h3>
                          <p className="text-xs text-slate-500 font-medium">Curated words for you to explore today</p>
                        </div>
                        <button onClick={() => navigateTo('explore')} className="text-indigo-600 font-bold text-sm hover:underline self-start sm:self-auto shrink-0">Explore More</button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 md:gap-6">
                        {dailyDiscoveries.map(word => (
                          <WordCard 
                            key={word.id} 
                            word={word}
                            isBookmarked={progress.bookmarkedIds.includes(word.id)}
                            isLearned={progress.learnedIds.includes(word.id)}
                            onBookmark={() => toggleBookmark(word.id)}
                            onLearned={() => toggleLearned(word.id)}
                          />
                        ))}
                      </div>
                    </section>
                  </div>

                  <aside className="space-y-10">
                    <section className="bg-indigo-600 rounded-[2.5rem] p-8 text-white relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 blur-[50px] -mr-10 -mt-10 group-hover:bg-white/30 transition-colors" />
                      <div className="relative z-10">
                         <div className="flex items-center gap-2 mb-6">
                            <Sparkles size={16} />
                            <span className="text-[10px] font-bold uppercase tracking-widest">Skill of the Day</span>
                         </div>
                         <h4 className="text-2xl font-black mb-4 leading-tight italic">{skillOfTheDay.title}</h4>
                         <p className="text-indigo-100 text-sm leading-relaxed mb-6 opacity-80">{skillOfTheDay.desc}</p>
                         <button onClick={() => navigateTo('explore')} className="bg-white text-indigo-600 w-full py-4 rounded-2xl font-bold text-sm shadow-xl active:scale-95 transition-transform">Explore Skill Cards</button>
                      </div>
                    </section>

                    <section className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-8">
                       <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-4">Daily Motivation</h4>
                       <p className="text-slate-700 dark:text-slate-300 font-medium italic border-l-4 border-indigo-600 pl-4 py-2 leading-relaxed">
                          "{motivation}"
                       </p>
                    </section>

                    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
                      <h4 className="text-xl font-black mb-6 italic">Daily <span className="text-indigo-600 not-italic">Idiom</span></h4>
                      <IdiomCard idiom={allIdioms[Math.floor(Date.now() / 86400000) % allIdioms.length]} />
                    </section>
                  </aside>
                </div>
              </motion.div>
            )}

            {view === 'flashcards' && (
              <motion.div 
                key="flashcards" 
                initial={{ opacity: 0, scale: 0.95 }} 
                animate={{ opacity: 1, scale: 1 }} 
                exit={{ opacity: 0, scale: 0.95 }}
                className="max-w-4xl mx-auto space-y-12"
              >
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-full text-xs font-black uppercase tracking-widest">
                    <BrainCircuit size={14} />
                    <span>Memory Mode</span>
                  </div>
                  <h2 className="text-5xl font-black text-slate-900 dark:text-white tracking-tight italic">Memory <span className="text-indigo-600 not-italic">Flashcards</span></h2>
                  <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto">Flip cards to test your knowledge. Focus on the Bengali meaning first, then reveal the word.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {allWords.slice(0, 12).map((word) => (
                    <Flashcard key={word.id} word={word} />
                  ))}
                </div>
                
                <div className="flex justify-center pb-20">
                   <button 
                    onClick={() => setView('explore')}
                    className="flex items-center gap-3 px-10 py-5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-[2rem] font-black tracking-tight hover:scale-105 transition-transform shadow-2xl"
                   >
                     Explore More Words
                     <ArrowRight size={20} />
                   </button>
                </div>
              </motion.div>
            )}

            {view === 'idioms' && (
              <motion.div key="idioms" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-10 max-w-7xl mx-auto">
                <div className="bg-slate-900 rounded-[3rem] p-12 text-white relative overflow-hidden">
                   <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/20 blur-[100px] -mr-20 -mt-20" />
                   <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
                      <div className="max-w-2xl">
                         <div className="flex items-center gap-2 mb-6">
                            <Sparkles size={16} className="text-amber-400" />
                            <span className="text-[10px] uppercase tracking-[0.3em] font-bold opacity-70">Enrich Your Speech</span>
                         </div>
                         <h2 className="text-5xl md:text-6xl font-black mb-6 tracking-tight leading-tight italic">Daily Useful <span className="text-indigo-400 font-sans not-italic">Idioms</span> & Phrases</h2>
                         <p className="text-slate-400 text-lg md:text-xl leading-relaxed">Master 100 essential English idiomatic expressions with Bengali meanings and real-life usage examples to speak more naturally like a native speaker.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-8 flex flex-col items-center justify-center text-center min-w-[200px]">
                         <span className="text-4xl font-black text-indigo-400 mb-1">{allIdioms.length}</span>
                         <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Expressions</span>
                      </div>
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 pb-20">
                  {filteredIdioms.map((idiom) => (
                    <IdiomCard key={idiom.id} idiom={idiom} />
                  ))}
                </div>
                {filteredIdioms.length === 0 && (
                  <div className="py-24 text-center bg-white dark:bg-slate-900 rounded-[3rem] border border-dashed border-slate-200 dark:border-slate-800 px-6">
                    <div className="text-7xl mb-8">🔍</div>
                    <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">No idioms match your search</h3>
                    <p className="text-slate-500 italic max-w-sm mx-auto mb-10">We couldn't find any idioms matching "{searchQuery}". Try clearing your search for more results.</p>
                    <button onClick={() => setSearchQuery('')} className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold transition-all hover:bg-indigo-700">Clear Search</button>
                  </div>
                )}
              </motion.div>
            )}

            {view === 'explore' && (
              <motion.div key="explore" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-10 max-w-7xl mx-auto">
                {!searchQuery && (
                   <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                     <div className="lg:col-span-8 bg-gradient-to-br from-indigo-600 to-blue-700 rounded-[2.5rem] p-10 text-white relative overflow-hidden min-h-[320px] flex flex-col justify-between">
                        <div className="relative z-10">
                           <div className="flex items-center gap-2 mb-6">
                              <Star size={16} fill="currentColor" className="text-amber-400" />
                              <span className="text-[10px] uppercase tracking-[0.3em] font-bold opacity-80">Flash Discovery</span>
                           </div>
                           <h2 className="text-6xl md:text-7xl font-black mb-4 tracking-tighter truncate">{wordOfTheDay.word}</h2>
                           <span className="inline-block px-4 py-1.5 bg-white/20 backdrop-blur-xl rounded-xl text-xs font-bold uppercase tracking-widest mb-8 border border-white/10">{wordOfTheDay.part_of_speech}</span>
                           <p className="bn-text text-5xl md:text-6xl font-bold leading-tight truncate">{wordOfTheDay.meaning_bn}</p>
                        </div>
                     </div>

                     <div className="lg:col-span-4 flex flex-col gap-6">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-8 flex-1 flex flex-col shadow-sm">
                           <div className="flex items-center gap-2 mb-4 text-slate-500">
                             <Calendar size={14} />
                             <span className="text-[10px] font-bold uppercase tracking-widest">Meaning</span>
                           </div>
                           <p className="text-slate-900 dark:text-slate-200 italic text-xl leading-relaxed font-semibold mb-6 flex-1 line-clamp-4">"{wordOfTheDay.definition_en}"</p>
                           <div className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/40 px-3 py-1 rounded-lg uppercase">Synonym</span>
                                <span className="text-xs text-slate-500 font-medium truncate ml-2">{wordOfTheDay.synonyms[0]}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 dark:bg-rose-900/40 px-3 py-1 rounded-lg uppercase">Antonym</span>
                                <span className="text-xs text-slate-500 font-medium truncate ml-2">{wordOfTheDay.antonyms[0]}</span>
                              </div>
                           </div>
                           {wordOfTheDay.examples && wordOfTheDay.examples.length > 0 && (
                             <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3">
                               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Usage Example</span>
                               <div className="group/ex flex items-start justify-between gap-3 text-[11px] text-slate-600 dark:text-slate-300 pl-3 border-l-2 border-indigo-500 italic leading-relaxed py-1 bg-slate-50 dark:bg-slate-800/50 rounded-r-xl">
                                 <span className="flex-1">"{wordOfTheDay.examples[0]}"</span>
                                 <button 
                                   onClick={() => speak(wordOfTheDay.examples[0])}
                                   className="p-1 text-slate-400 hover:text-indigo-600 transition-colors shrink-0"
                                   title="Pronounce"
                                 >
                                   <Volume2 size={12} />
                                 </button>
                               </div>
                             </div>
                           )}
                        </div>
                        <div className="bg-indigo-600/5 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl p-6 flex items-center justify-between text-indigo-600 dark:text-indigo-400">
                           <div className="flex items-center gap-3">
                             <BarChart3 size={20} />
                             <span className="text-sm font-bold">Progress</span>
                           </div>
                           <span className="text-xs font-bold px-2 py-1 bg-white dark:bg-slate-800 rounded-lg shadow-sm">{progress.learnedIds.length}/{allWords.length}</span>
                        </div>
                     </div>
                   </section>
                )}

                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4 overflow-x-auto scrollbar-none pb-2">
                    <div className="flex items-center gap-3">
                      {posList.map(pos => (
                        <button
                          key={pos}
                          onClick={() => setSelectedPos(pos)}
                          className={`whitespace-nowrap px-6 py-2.5 rounded-2xl text-[11px] font-bold uppercase tracking-[0.1em] transition-all border ${
                            selectedPos === pos 
                            ? 'bg-slate-900 dark:bg-indigo-600 border-slate-900 dark:border-indigo-600 text-white shadow-xl shadow-slate-200 dark:shadow-none' 
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          {pos}
                        </button>
                      ))}
                      <button
                        onClick={() => setIsShuffled(!isShuffled)}
                        className={`whitespace-nowrap px-6 py-2.5 rounded-2xl text-[11px] font-bold uppercase tracking-[0.1em] transition-all border flex items-center gap-2 ${
                          isShuffled 
                          ? 'bg-amber-500 border-amber-500 text-white shadow-xl shadow-amber-200 dark:shadow-none' 
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                        title="Shuffle words"
                      >
                        <Shuffle size={14} />
                        {isShuffled ? 'Shuffled' : 'Shuffle'}
                      </button>
                    </div>
                    <div className="hidden lg:flex items-center gap-2 text-slate-400 text-xs font-bold">
                       <span>{filteredWords.length} Words Matched</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredWords.slice(0, currentPage * itemsPerPage).map((word) => (
                      <WordCard 
                        key={word.id} 
                        word={word}
                        isBookmarked={progress.bookmarkedIds.includes(word.id)}
                        isLearned={progress.learnedIds.includes(word.id)}
                        onBookmark={() => toggleBookmark(word.id)}
                        onLearned={() => toggleLearned(word.id)}
                      />
                    ))}
                  </div>

                  {filteredWords.length > currentPage * itemsPerPage && (
                    <div className="flex justify-center pt-8">
                       <button 
                        onClick={() => setCurrentPage(prev => prev + 1)}
                        className="px-10 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl font-bold text-slate-600 dark:text-slate-400 hover:border-indigo-500 hover:text-indigo-600 transition-all shadow-sm"
                       >
                         Load More Words
                       </button>
                    </div>
                  )}
                  
                  {filteredWords.length === 0 && (
                    <div className="py-24 text-center bg-white dark:bg-slate-900 rounded-[3rem] border border-dashed border-slate-200 dark:border-slate-800 px-6">
                      <div className="text-7xl mb-8">🔭</div>
                      <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">No words found in orbit</h3>
                      <p className="text-slate-500 italic max-w-sm mx-auto mb-10">We couldn't find "{searchQuery}" in our local core. Would you like the AI to generate a definition for you?</p>
                      
                      <button 
                        onClick={handleAiLookup}
                        disabled={isAiLoading}
                        className="inline-flex items-center gap-3 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-sm shadow-xl shadow-indigo-200 dark:shadow-none transition-all disabled:opacity-50"
                      >
                        {isAiLoading ? (
                          <>
                            <Loader2 size={20} className="animate-spin" />
                            Analyzing with AI...
                          </>
                        ) : (
                          <>
                            <Sparkles size={20} />
                            Define "{searchQuery}" with AI
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {view === 'journey' && (
                <motion.div key="journey" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="max-w-5xl mx-auto space-y-12">
                   <header className="text-center space-y-4">
                      <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 font-bold rounded-full">
                         <Zap size={16} fill="currentColor" />
                         <span className="text-[10px] font-bold uppercase tracking-widest">Level 1: Novice Explorer</span>
                      </div>
                      <h2 className="text-5xl font-black tracking-tight text-slate-900 dark:text-white">Your Learning System</h2>
                      <p className="text-slate-600 dark:text-slate-400 text-lg max-w-xl mx-auto font-medium">Follow the "Word → Practice → Test → Review" sequence for maximum retention.</p>
                   </header>

                   <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      {[
                        { step: 'Word', desc: 'Discovery', icon: BookOpen, color: 'blue', action: 'Learn', target: 'explore' },
                        { step: 'Practice', desc: 'Memory', icon: BrainCircuit, color: 'amber', action: 'Drill', target: 'explore' },
                        { step: 'Test', desc: 'Recall', icon: Trophy, color: 'emerald', action: 'Verify', target: 'practice' },
                        { step: 'Review', desc: 'Spaced', icon: Calendar, color: 'purple', action: 'Repeat', target: 'bookmarks' }
                      ].map((item, idx) => (
                        <div key={idx} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col items-center text-center group hover:border-indigo-500 transition-all">
                           <div className={`w-12 h-12 bg-${item.color}-50 dark:bg-${item.color}-900/20 rounded-2xl flex items-center justify-center text-${item.color}-600 mb-4 group-hover:scale-110 transition-transform`}>
                              <item.icon size={24} />
                           </div>
                           <h3 className="text-lg font-bold mb-1">{item.step}</h3>
                           <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-6">{item.desc}</p>
                           <button onClick={() => setView(item.target as any)} className="w-full py-2 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-600 border border-slate-100 dark:border-slate-700 rounded-xl text-xs font-bold transition-all">{item.action}</button>
                        </div>
                      ))}
                   </div>

                   <section className="space-y-6">
                      <h3 className="text-2xl font-bold flex items-center gap-3">
                         <Star className="text-amber-400" size={20} fill="currentColor" />
                         Next Words to Master
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {journeyWords.map((word) => (
                          <WordCard 
                            key={word.id} 
                            word={word}
                            isBookmarked={progress.bookmarkedIds.includes(word.id)}
                            isLearned={progress.learnedIds.includes(word.id)}
                            onBookmark={() => toggleBookmark(word.id)}
                            onLearned={() => toggleLearned(word.id)}
                          />
                        ))}
                      </div>
                   </section>

                   <section className="bg-slate-900 text-white p-10 rounded-[3rem] relative overflow-hidden">
                      <div className="relative z-10">
                         <h3 className="text-2xl font-bold mb-2">Ready for your Test?</h3>
                         <p className="text-slate-400 mb-8 italic">Challenge yourself with a randomized 5-word quiz to increase your mastery score.</p>
                         <button onClick={() => navigateTo('practice')} className="btn-primary !bg-white !text-slate-900 hover:!bg-slate-100 !px-10">Start Smart Test</button>
                      </div>
                      <Zap size={140} className="absolute -right-6 -bottom-6 text-white/5 rotate-12" />
                   </section>
                </motion.div>
            )}

            {view === 'categories' && (
              <motion.div key="categories" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-10 max-w-7xl mx-auto">
                <header className="space-y-4">
                  <h2 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">Vocabulary by Skill</h2>
                  <p className="text-slate-500 dark:text-slate-400">Master terminology specifically tailored for different IELTS communication modules.</p>
                </header>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[
                    { id: 'listening', label: 'Listening', icon: Volume2, color: 'rose', desc: 'Focus on phonetics and auditory memory' },
                    { id: 'reading', label: 'Reading', icon: BookOpen, color: 'blue', desc: 'Focus on comprehension and context' },
                    { id: 'writing', label: 'Writing', icon: Zap, color: 'indigo', desc: 'Enhance your formal and academic tone' },
                    { id: 'speaking', label: 'Speaking', icon: Volume2, label2: 'Speaking', color: 'emerald', desc: 'Natural expressions and fluency' }
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id as any)}
                      className={`relative group p-8 rounded-[2.5rem] border transition-all text-left overflow-hidden ${
                        selectedCategory === cat.id
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white hover:border-indigo-400'
                      }`}
                    >
                      <div className={`p-3 rounded-2xl w-fit mb-6 transition-colors ${
                        selectedCategory === cat.id ? 'bg-white/20' : 'bg-slate-50 dark:bg-slate-800'
                      }`}>
                        <cat.icon size={24} className={selectedCategory === cat.id ? 'text-white' : `text-${cat.color}-600`} />
                      </div>
                      <h3 className="text-2xl font-bold mb-2">{cat.label}</h3>
                      <p className={`text-sm leading-relaxed ${selectedCategory === cat.id ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>
                        {cat.desc}
                      </p>
                      <div className="mt-6 flex items-center justify-between">
                         <span className={`text-[10px] font-bold uppercase tracking-widest ${selectedCategory === cat.id ? 'text-white/60' : 'text-slate-400'}`}>
                            {allWords.filter(w => w.category === cat.id).length} Words
                         </span>
                         {selectedCategory === cat.id && <div className="w-2 h-2 bg-white rounded-full animate-pulse" />}
                      </div>
                    </button>
                  ))}
                </div>

                {selectedCategory !== 'all' && (
                  <div className="space-y-8 pt-10 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                       <h3 className="text-2xl font-bold capitalize">{selectedCategory} Bank</h3>
                       <button 
                        onClick={() => setSelectedCategory('all')}
                        className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                       >
                         <X size={14} /> Clear Filter
                       </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {filteredWords.slice(0, currentPage * itemsPerPage).map((word) => (
                        <WordCard 
                          key={word.id} 
                          word={word}
                          isBookmarked={progress.bookmarkedIds.includes(word.id)}
                          isLearned={progress.learnedIds.includes(word.id)}
                          onBookmark={() => toggleBookmark(word.id)}
                          onLearned={() => toggleLearned(word.id)}
                        />
                      ))}
                    </div>

                    {filteredWords.length > currentPage * itemsPerPage && (
                      <div className="flex justify-center pt-8">
                        <button 
                          onClick={() => setCurrentPage(prev => prev + 1)}
                          className="px-10 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl font-bold text-slate-600 dark:text-slate-400 hover:border-indigo-500 hover:text-indigo-600 transition-all shadow-sm"
                        >
                          Load More Words
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
            {view === 'practice' && (
              <motion.div key="practice" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="max-w-3xl mx-auto space-y-10 py-4">
                 <div className="text-center space-y-3">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 dark:bg-amber-900/20 text-amber-600 text-[10px] font-bold uppercase tracking-widest rounded-full">Active Recall Session</div>
                    <h2 className="text-4xl font-bold tracking-tight">Vocabulary Training</h2>
                    <p className="text-slate-500 dark:text-slate-400 italic">Select the correct matching for each common word.</p>
                 </div>
                 <Quiz onFinished={(score) => updateQuizStats(score, 5)} />
              </motion.div>
            )}

            {view === 'bookmarks' && (
              <motion.div key="bookmarks" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-10 max-w-7xl mx-auto">
                <div className="flex items-baseline gap-4">
                  <h2 className="text-5xl font-black flex items-center gap-4 dark:text-white">
                     Favorites
                  </h2>
                  <span className="text-slate-400 font-bold text-sm tracking-widest uppercase bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">{progress.bookmarkedIds.length} Saved</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                  {filteredWords.map((word) => (
                    <WordCard 
                      key={word.id} 
                      word={word}
                      isBookmarked={progress.bookmarkedIds.includes(word.id)}
                      isLearned={progress.learnedIds.includes(word.id)}
                      onBookmark={() => toggleBookmark(word.id)}
                      onLearned={() => toggleLearned(word.id)}
                    />
                  ))}
                </div>
                {filteredWords.length === 0 && (
                  <div className="py-40 text-center max-w-xl mx-auto border border-dashed border-slate-200 dark:border-slate-800 rounded-[3rem] bg-white dark:bg-slate-900">
                    <div className="w-24 h-24 bg-rose-50 dark:bg-rose-900/20 rounded-full flex items-center justify-center mx-auto text-rose-500 mb-8">
                      <Heart size={48} fill="currentColor" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-3">Your list is waiting...</h3>
                    <p className="text-slate-500 italic mb-10 text-lg leading-relaxed">Collect words that challenge you. They'll appear here for specialized study.</p>
                    <button onClick={() => navigateTo('explore')} className="btn-primary !px-10 !py-4 !rounded-2xl">Browse Dictionary</button>
                  </div>
                )}
              </motion.div>
            )}
            {view === 'about' && (
              <motion.div key="about" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="max-w-4xl mx-auto space-y-12 py-10">
                <header className="text-center space-y-6">
                  <div className="w-24 h-24 bg-indigo-600 rounded-[2rem] flex items-center justify-center text-white mx-auto mb-8">
                    <Sparkles size={48} />
                  </div>
                  <h2 className="text-6xl font-black tracking-tighter text-slate-900 dark:text-white leading-tight">
                    Words are the <span className="text-indigo-600">architects</span> of your imagination.
                  </h2>
                  <p className="text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
                    SAR Lexicon was built with a simple mission: to empower language learners by bridging the gap between complexity and clarity. 
                    Every word is a key that unlocks a new perspective of our world.
                  </p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border border-slate-200 dark:border-slate-800 space-y-6">
                    <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center text-emerald-600">
                      <Zap size={24} />
                    </div>
                    <h3 className="text-2xl font-bold">Smart Learning</h3>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      Using advanced AI-powered tools and spaced repetition concepts, we focus on high-impact vocabulary that transforms how you communicate.
                    </p>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border border-slate-200 dark:border-slate-800 space-y-6">
                    <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl flex items-center justify-center text-indigo-600">
                      <BookOpen size={24} />
                    </div>
                    <h3 className="text-2xl font-bold">Deep Context</h3>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      We believe meanings are best understood through usage. That's why we provide English and Bengali definitions, synonyms, and real-world examples.
                    </p>
                  </div>
                </div>

                <div className="text-center pt-8 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-slate-400 font-bold uppercase tracking-[0.4em] text-xs">
                    Crafted with passion by
                  </p>
                  <h4 className="text-3xl font-black text-slate-900 dark:text-white mt-4 italic">Reduan</h4>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="hidden lg:flex h-14 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 px-10 items-center justify-between text-[10px] text-slate-400 font-black uppercase tracking-[0.4em] shrink-0">
          <span>Master words, master your world.</span>
          <div className="flex gap-10">
            <span>Lexicon by Reduan</span>
          </div>
        </footer>
      </div>

      {/* Mobile Navigation Tabs */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-24 bg-white/95 dark:bg-slate-900/95 backdrop-blur-3xl border-t border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between z-50 rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.05)] overflow-x-auto">
        {[
          { id: 'dashboard', icon: LayoutGrid, label: 'Home' },
          { id: 'explore', icon: BookOpen, label: 'Words' },
          { id: 'about', icon: Info, label: 'About' },
          { id: 'idioms', icon: Languages, label: 'Idioms' },
          { id: 'practice', icon: BrainCircuit, label: 'Quiz' }
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => { navigateTo(item.id as any); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className={`flex flex-col items-center gap-2 transition-all p-2 rounded-2xl min-w-[70px] ${
              view === item.id 
                ? 'text-indigo-600 bg-indigo-50/50 dark:bg-indigo-900/20' 
                : 'text-slate-400'
            }`}
          >
            <item.icon size={22} fill={view === item.id ? 'currentColor' : 'none'} fillOpacity={0.1} />
            <span className="text-[10px] font-black uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
