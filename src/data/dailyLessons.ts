import type { DailyLesson, GuideLessonContent, VocabCard } from '../types';
import { orderUnseenCards, STAGE2_SPIRAL_ROTATION } from './curriculum';
import { MINI_DIALOGUES, type MiniDialogue } from './dialogues';
import { MINI_DIALOGUES_LEVEL1 } from './dialoguesLevel1';
import { GRAMMAR_LESSONS } from './grammar';
import { GRAMMAR_LEVEL1_LESSONS } from './grammarLevel1';
import { REAL_KOREAN_LESSONS } from './realKorean';
import { LEVEL1_VOCAB } from './vocabLevel1';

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

function buildStage1SpecialQueue(): DailyLesson[] {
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

function buildStage2SpecialQueue(): DailyLesson[] {
  const gQueue = GRAMMAR_LEVEL1_LESSONS.map((g) => guideToLesson('grammar', g));
  const dQueue = MINI_DIALOGUES_LEVEL1.map((d) => dialogueToLesson(d));

  const combined: DailyLesson[] = [];
  const maxLen = Math.max(gQueue.length, dQueue.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (gQueue[i]) combined.push(gQueue[i]);
    if (dQueue[i]) combined.push(dQueue[i]);
  }
  return combined;
}

export function getSpecialLessons(): DailyLesson[] {
  return [...buildStage1SpecialQueue(), ...buildStage2SpecialQueue()];
}

/**
 * Build the unified TOPIK I Level 1 curriculum (853 built-in lessons):
 * 1. Custom user words first
 * 2. Exact original Stage 1 sequence (228 lessons: 200 words + 12 grammar + 10 dialogues + 6 real Korean)
 * 3. Appended Stage 2 sequence (625 lessons: 600 spiral words + 15 grammar + 10 dialogues/readings)
 */
export function buildDailyCurriculum(
  builtInVocab: VocabCard[],
  customCards: VocabCard[],
): DailyLesson[] {
  const customLessons = customCards.map(wordToLesson);

  // Stage 1: preserve exact original 228-lesson order (zero disruption)
  const stage1SpiralWords = orderUnseenCards(builtInVocab, 'spiral', null).map(wordToLesson);
  const stage1Specials = buildStage1SpecialQueue();

  const stage1Merged: DailyLesson[] = [];
  let wordIdx = 0;
  let specialIdx = 0;

  while (wordIdx < stage1SpiralWords.length || specialIdx < stage1Specials.length) {
    const gap = specialIdx < 12 ? 3 : 6;
    for (let i = 0; i < gap && wordIdx < stage1SpiralWords.length; i += 1) {
      stage1Merged.push(stage1SpiralWords[wordIdx]);
      wordIdx += 1;
    }
    if (specialIdx < stage1Specials.length) {
      stage1Merged.push(stage1Specials[specialIdx]);
      specialIdx += 1;
    }
  }

  // Stage 2: weave 600 Level 1 words with 15 grammar + 10 dialogues
  const stage2SpiralWords = orderUnseenCards(
    LEVEL1_VOCAB,
    'spiral',
    null,
    STAGE2_SPIRAL_ROTATION,
  ).map(wordToLesson);
  const stage2Specials = buildStage2SpecialQueue();

  const stage2Merged: DailyLesson[] = [];
  let s2WordIdx = 0;
  let s2SpecialIdx = 0;
  const s2Gap = Math.max(1, Math.floor(stage2SpiralWords.length / (stage2Specials.length + 1)));

  while (s2WordIdx < stage2SpiralWords.length || s2SpecialIdx < stage2Specials.length) {
    for (let i = 0; i < s2Gap && s2WordIdx < stage2SpiralWords.length; i += 1) {
      stage2Merged.push(stage2SpiralWords[s2WordIdx]);
      s2WordIdx += 1;
    }
    if (s2SpecialIdx < stage2Specials.length) {
      stage2Merged.push(stage2Specials[s2SpecialIdx]);
      s2SpecialIdx += 1;
    }
  }

  return [...customLessons, ...stage1Merged, ...stage2Merged];
}
