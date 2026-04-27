export type PartOfSpeech = 'noun' | 'verb' | 'adjective' | 'adverb' | 'preposition' | 'conjunction' | 'pronoun' | 'interjection';

export interface WordEntry {
  id: string;
  word: string;
  part_of_speech: PartOfSpeech;
  category?: 'reading' | 'writing' | 'speaking' | 'listening';
  meaning_bn: string;
  definition_en: string;
  synonyms: string[];
  antonyms: string[];
  examples: string[];
}

export interface IdiomEntry {
  id: string;
  expression: string;
  meaning: string;
  meaning_bn: string;
  examples: string[];
}

export interface UserProgress {
  bookmarkedIds: string[];
  learnedIds: string[];
  customWords: WordEntry[];
  learningJourney: {
    [wordId: string]: {
      status: 'learning' | 'practicing' | 'mastered';
      lastPracticed?: string;
      confidence: number; // 0 to 100
    }
  };
  quizStats: {
    totalTaken: number;
    correctAnswers: number;
    history: { date: string; score: number }[];
  };
  streak: {
    current: number;
    lastActive: string; // ISO date string
    highest: number;
  };
}
