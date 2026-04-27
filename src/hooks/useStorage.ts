import { useState, useEffect } from 'react';
import { UserProgress, WordEntry } from '../types';

const STORAGE_KEY = 'lexicon_500_progress';

const initialProgress: UserProgress = {
  bookmarkedIds: [],
  learnedIds: [],
  customWords: [],
  learningJourney: {},
  quizStats: {
    totalTaken: 0,
    correctAnswers: 0,
    history: []
  },
  streak: {
    current: 0,
    lastActive: new Date().toISOString(),
    highest: 0
  }
};

export function useStorage() {
  const [progress, setProgress] = useState<UserProgress>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return initialProgress;
    try {
      const parsed = JSON.parse(saved);
      return {
        ...initialProgress,
        ...parsed,
        quizStats: { ...initialProgress.quizStats, ...parsed.quizStats },
        learningJourney: parsed.learningJourney || {},
        streak: parsed.streak || initialProgress.streak,
        customWords: parsed.customWords || []
      };
    } catch (e) {
      return initialProgress;
    }
  });

  useEffect(() => {
    // Check for streak update on session start
    const today = new Date().toDateString();
    const last = new Date(progress.streak.lastActive).toDateString();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayString = yesterday.toDateString();

    if (today !== last) {
      setProgress(prev => {
        let newCurrent = prev.streak.current;
        if (last === yesterdayString) {
          newCurrent += 1;
        } else if (last !== today) {
          newCurrent = 1; // Started new streak or just started today
        }
        
        return {
          ...prev,
          streak: {
            ...prev.streak,
            current: newCurrent,
            lastActive: new Date().toISOString(),
            highest: Math.max(prev.streak.highest, newCurrent)
          }
        };
      });
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  const addCustomWord = (word: WordEntry) => {
    setProgress(prev => ({
      ...prev,
      customWords: [word, ...(prev.customWords || [])]
    }));
  };

  const toggleBookmark = (id: string) => {
    setProgress(prev => ({
      ...prev,
      bookmarkedIds: prev.bookmarkedIds.includes(id)
        ? prev.bookmarkedIds.filter(i => i !== id)
        : [...prev.bookmarkedIds, id]
    }));
  };

  const toggleLearned = (id: string) => {
    setProgress(prev => {
      const isMarkingLearned = !prev.learnedIds.includes(id);
      return {
        ...prev,
        learnedIds: isMarkingLearned
          ? [...prev.learnedIds, id]
          : prev.learnedIds.filter(i => i !== id),
        learningJourney: {
          ...prev.learningJourney,
          [id]: {
            status: isMarkingLearned ? 'mastered' : 'learning',
            confidence: isMarkingLearned ? 100 : 0,
            lastPracticed: new Date().toISOString()
          }
        }
      };
    });
  };

  const updateJourney = (id: string, status: 'learning' | 'practicing' | 'mastered', confidenceDelta: number) => {
    setProgress(prev => {
      const current = prev.learningJourney[id] || { status: 'learning', confidence: 0 };
      const newConfidence = Math.max(0, Math.min(100, current.confidence + confidenceDelta));
      return {
        ...prev,
        learningJourney: {
          ...prev.learningJourney,
          [id]: {
            status,
            confidence: newConfidence,
            lastPracticed: new Date().toISOString()
          }
        }
      };
    });
  };

  const updateQuizStats = (correct: number, total: number = 5) => {
    setProgress(prev => ({
      ...prev,
      quizStats: {
        totalTaken: prev.quizStats.totalTaken + 1,
        correctAnswers: prev.quizStats.correctAnswers + correct,
        history: [...(prev.quizStats.history || []), { date: new Date().toISOString(), score: (correct / total) * 100 }]
      }
    }));
  };

  return { progress, toggleBookmark, toggleLearned, updateQuizStats, updateJourney, addCustomWord };
}
