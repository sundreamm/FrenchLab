export interface Word {
  id: string;
  word: string;
  ipa: string;
  translation?: string;
  attribute?: string;
  category?: string;
  originalData?: Word;
  lastMistakeAt?: number;
}

export type ViewType = 'practice' | 'mistakes' | 'admin' | 'listening' | 'learned';
export type ActiveMode = 'vocabulary' | 'listening';
export type TestMode = 'all' | 'focused' | 'review';
export type VocabPracticeType = 'ipa' | 'meaning';
