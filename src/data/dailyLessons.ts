import type { DailyLesson, GuideLessonContent, VocabCard } from '../types';
import { orderUnseenCards } from './curriculum';
import { MINI_DIALOGUES, type MiniDialogue } from './dialogues';
import { GRAMMAR_LESSONS } from './grammar';
import { REAL_KOREAN_LESSONS } from './realKorean';

function wordToLesson(card: VocabCard): DailyLesson {
  return {
    id: `word:${card.id}`,
    kind: 'word',
    title: card.korean,
    subtitle: card.english,
    wordCard: card,
    writingTarget: {
      id: `word:${card.id}`,
      korean: card.korean,
      english: card.english,
      partOfSpeech: card.partOfSpeech,
      exampleKo: card.exampleKo,
      exampleEn: card.exampleEn,
    },
  };
}

function guideToLesson(
  kind: 'grammar' | 'real_korean',
  guide: GuideLessonContent,
): DailyLesson {
  return {
    id: `${kind}:${guide.id}`,
    kind,
    title: guide.title,
    subtitle: guide.patternKo,
    guide,
    writingTarget: guide.writingTarget,
  };
}

function dialogueToLesson(dialogue: MiniDialogue): DailyLesson {
  return {
    id: `immersive:${dialogue.id}`,
    kind: 'immersive',
    title: dialogue.titleEn,
    subtitle: dialogue.titleKo,
    dialogue: {
      id: dialogue.id,
      titleEn: dialogue.titleEn,
      titleKo: dialogue.titleKo,
      situation: dialogue.situation,
      lines: dialogue.lines,
      quiz: dialogue.quiz,
    },
    writingTarget: dialogue.writingTarget,
  };
}

function buildSpecialLessonQueue(): DailyLesson[] {
  const gQueue = GRAMMAR_LESSONS.map((g) => guideToLesson('grammar', g));
  const dQueue = MINI_DIALOGUES.map((d) => dialogueToLesson(d));
  const rQueue = REAL_KOREAN_LESSONS.map((r) => guideToLesson('real_korean', r));

  const combined: DailyLesson[] = [];
  const maxLen = Math.max(gQueue.length, dQueue.length, rQueue.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (gQueue[i]) combined.push(gQueue[i]);
    if (dQueue[i]) combined.push(dQueue[i]);
    if (rQueue[i]) combined.push(rQueue[i]);
  }
  return combined;
}

export function getSpecialLessons(): DailyLesson[] {
  return buildSpecialLessonQueue();
}

/**
 * Build the single calm unified curriculum:
 * Custom words first, then 200 spiral TOPIK 1 words woven naturally with
 * 12 Grammar, 10 Mini-Dialogue, and 6 Real-Korean lessons (228 built-in lessons).
 */
export function buildDailyCurriculum(
  builtInVocab: VocabCard[],
  customCards: VocabCard[],
): DailyLesson[] {
  const customLessons = customCards.map(wordToLesson);
  const spiralWords = orderUnseenCards(builtInVocab, 'spiral', null).map(wordToLesson);
  const specials = buildSpecialLessonQueue();

  const merged: DailyLesson[] = [];
  let wordIdx = 0;
  let specialIdx = 0;

  // First 12 special lessons: 1 special after every 3 words (Days 4, 8, 12, ...)
  // Remaining 16 special lessons: 1 special after every 6 words.
  while (wordIdx < spiralWords.length || specialIdx < specials.length) {
    const gap = specialIdx < 12 ? 3 : 6;
    for (let i = 0; i < gap && wordIdx < spiralWords.length; i += 1) {
      merged.push(spiralWords[wordIdx]);
      wordIdx += 1;
    }
    if (specialIdx < specials.length) {
      merged.push(specials[specialIdx]);
      specialIdx += 1;
    }
  }

  return [...customLessons, ...merged];
}
