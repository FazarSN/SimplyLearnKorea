import { describe, expect, it } from 'vitest';
import { BUILT_IN_VOCAB } from '../data/vocab';
import { ALL_BUILT_IN_VOCAB } from '../data/vocabLevel1';
import { orderUnseenCards } from '../data/curriculum';
import { GRAMMAR_LESSONS } from '../data/grammar';
import { GRAMMAR_LEVEL1_LESSONS } from '../data/grammarLevel1';
import { MINI_DIALOGUES } from '../data/dialogues';
import { MINI_DIALOGUES_LEVEL1 } from '../data/dialoguesLevel1';
import { REAL_KOREAN_LESSONS } from '../data/realKorean';
import { buildDailyCurriculum } from '../data/dailyLessons';
import {
  analyzeSentence,
  buildSentenceCloze,
  conjugatePredicate,
  diffKoreanAnswer,
  getPronunciationGuide,
} from './korean';
import { buildDailyPlan, normalizeState } from './storage';

describe('predicate conjugation', () => {
  it('handles regular verbs, contractions, 하다, ㅡ-drop, and 있다 compounds', () => {
    expect(conjugatePredicate('먹다', 'verb')).toMatchObject({
      presentPolite: '먹어요',
      pastPolite: '먹었어요',
    });
    expect(conjugatePredicate('가다', 'verb')).toMatchObject({
      presentPolite: '가요',
      pastPolite: '갔어요',
    });
    expect(conjugatePredicate('오다', 'verb')).toMatchObject({
      presentPolite: '와요',
      pastPolite: '왔어요',
    });
    expect(conjugatePredicate('주다', 'verb')).toMatchObject({
      presentPolite: '줘요',
      pastPolite: '줬어요',
    });
    expect(conjugatePredicate('마시다', 'verb')).toMatchObject({
      presentPolite: '마셔요',
      pastPolite: '마셨어요',
    });
    expect(conjugatePredicate('공부하다', 'verb')).toMatchObject({
      presentPolite: '공부해요',
      pastPolite: '공부했어요',
    });
    expect(conjugatePredicate('쓰다', 'verb')).toMatchObject({
      presentPolite: '써요',
      pastPolite: '썼어요',
    });
    expect(conjugatePredicate('나쁘다', 'adjective')).toMatchObject({
      presentPolite: '나빠요',
      pastPolite: '나빴어요',
    });
    expect(conjugatePredicate('맛있다', 'adjective')).toMatchObject({
      presentPolite: '맛있어요',
      pastPolite: '맛있었어요',
    });
    expect(conjugatePredicate('밥', 'noun')).toBeNull();
  });

  it('handles ㅂ, ㄷ, and 르 irregulars', () => {
    expect(conjugatePredicate('춥다', 'adjective')).toMatchObject({
      presentPolite: '추워요',
      pastPolite: '추웠어요',
    });
    expect(conjugatePredicate('듣다', 'verb')).toMatchObject({
      presentPolite: '들어요',
      pastPolite: '들었어요',
    });
    expect(conjugatePredicate('모르다', 'verb')).toMatchObject({
      presentPolite: '몰라요',
      pastPolite: '몰랐어요',
    });
    expect(conjugatePredicate('빠르다', 'adjective')).toMatchObject({
      presentPolite: '빨라요',
      pastPolite: '빨랐어요',
    });
    expect(conjugatePredicate('얇다', 'adjective')).toMatchObject({
      presentPolite: '얇아요',
      pastPolite: '얇았어요',
    });
    expect(conjugatePredicate('오래되다', 'verb')).toMatchObject({
      presentPolite: '오래돼요',
      pastPolite: '오래됐어요',
    });
  });
});

describe('pure-Hangul pronunciation guide', () => {
  it('captures liaison, nasalization, silent ㅎ, aspiration, palatalization, and 맛있어요', () => {
    expect(getPronunciationGuide('먹어요')).toMatchObject({ pronounced: '머거요', hasShift: true });
    expect(getPronunciationGuide('감사합니다')).toMatchObject({ pronounced: '감사함니다', hasShift: true });
    expect(getPronunciationGuide('좋아요')).toMatchObject({ pronounced: '조아요', hasShift: true });
    expect(getPronunciationGuide('좋다')).toMatchObject({ pronounced: '조타', hasShift: true });
    expect(getPronunciationGuide('어떻게')).toMatchObject({ pronounced: '어떠케', hasShift: true });
    expect(getPronunciationGuide('같이')).toMatchObject({ pronounced: '가치', hasShift: true });
    expect(getPronunciationGuide('맛있어요')).toMatchObject({ pronounced: '마시써요', hasShift: true });
    expect(getPronunciationGuide('한국어')).toMatchObject({ pronounced: '한구거', hasShift: true });
    expect(getPronunciationGuide('사과')).toMatchObject({ pronounced: '사과', hasShift: false });
    expect(getPronunciationGuide('멋있다')).toMatchObject({ pronounced: '머딛따', hasShift: true });
    expect(getPronunciationGuide('깨끗하다')).toMatchObject({ pronounced: '깨끄타다', hasShift: true });
    expect(getPronunciationGuide('넓다')).toMatchObject({ pronounced: '널따', hasShift: true });
    expect(getPronunciationGuide('편리하다')).toMatchObject({ pronounced: '펼리하다', hasShift: true });
    expect(getPronunciationGuide('정류장')).toMatchObject({ pronounced: '정뉴장', hasShift: true });
    expect(getPronunciationGuide('꽃집')).toMatchObject({ pronounced: '꼳찝', hasShift: true });
    expect(getPronunciationGuide('햇빛')).toMatchObject({ pronounced: '핻삗', hasShift: true });
  });
});

describe('sentence X-Ray analyzer', () => {
  it('identifies common particles and endings without splitting protected standalone words', () => {
    const tokens = analyzeSentence('아침에 빵을 카페에서 먹어요.');
    expect(tokens.find((t) => t.clean === '아침에')).toMatchObject({ stem: '아침', affix: '에' });
    expect(tokens.find((t) => t.clean === '빵을')).toMatchObject({ stem: '빵', affix: '을' });
    expect(tokens.find((t) => t.clean === '카페에서')).toMatchObject({ stem: '카페', affix: '에서' });
    expect(tokens.find((t) => t.clean === '먹어요')).toMatchObject({ stem: '먹', affix: '어요' });

    const protectedTokens = analyzeSentence('사과 시간 우산');
    for (const tok of protectedTokens) {
      expect(tok.affix).toBeUndefined();
    }
  });
});

describe('syllable diff feedback', () => {
  it('reports match, close (batchim/vowel), wrong, and missing syllables', () => {
    const batchimDiff = diffKoreanAnswer('먹어', '먹언');
    expect(batchimDiff[0].status).toBe('match');
    expect(batchimDiff[1].status).toBe('close');
    expect(batchimDiff[1].hint).toContain('받침');

    const vowelDiff = diffKoreanAnswer('개', '게');
    expect(vowelDiff[0].status).toBe('close');
    expect(vowelDiff[0].hint).toContain('vowel');

    const missingDiff = diffKoreanAnswer('안', '안녕');
    expect(missingDiff[1].status).toBe('missing');

    const wrongDiff = diffKoreanAnswer('밥', '물');
    expect(wrongDiff[0].status).toBe('wrong');
  });
});

describe('sentence cloze builder', () => {
  it('builds a valid exact-reconstruction cloze prompt for ALL 800 built-in cards', () => {
    const failures: string[] = [];
    for (const card of ALL_BUILT_IN_VOCAB) {
      const cloze = buildSentenceCloze(card);
      if (!cloze) {
        failures.push(`${card.id} (${card.korean}) in "${card.exampleKo}" -> null`);
      } else if (`${cloze.before}${cloze.answer}${cloze.after}` !== card.exampleKo) {
        failures.push(`${card.id} reconstruction mismatch`);
      }
    }
    expect(failures).toEqual([]);
  });
});

describe('spiral curriculum & v1/v2 -> v3 state migration', () => {
  it('interleaves topics in spiral mode, pins requested topic, and prioritizes custom cards', () => {
    const spiral = orderUnseenCards(BUILT_IN_VOCAB, 'spiral', null);
    const firstFiveTopics = spiral.slice(0, 5).map((c) => c.topic);
    expect(firstFiveTopics).toEqual(['greetings', 'pronouns', 'verbs', 'food', 'adjectives']);

    const pinned = orderUnseenCards(BUILT_IN_VOCAB, 'spiral', 'food');
    expect(pinned[0].topic).toBe('food');
    expect(pinned[19].topic).toBe('food');
  });

  it('migrates v1/v2 state cleanly into v3 without losing reviews, grammar, dialogues, or writtenDone', () => {
    const today = '2027-01-01';
    const migrated = normalizeState({
      version: 2,
      settings: {
        dailyNewGoal: 1,
        theme: 'dark',
        autoPlayAudio: true,
      },
      reviews: {
        g01: {
          cardId: 'g01',
          reps: 1,
          interval: 1,
          ease: 2.5,
          lapses: 0,
          dueDate: '2027-01-02',
          lastReviewedAt: '2027-01-01T08:00:00.000Z',
          introducedDate: today,
        },
      },
      activity: {
        [today]: { reviews: 1, newWords: 1, writtenDone: ['g01'] },
      },
      readGrammarIds: ['gr01'],
      completedDialogues: ['dlg01'],
      customCards: [],
    });

    expect(migrated.version).toBe(3);
    expect(migrated.settings.theme).toBe('dark');
    expect(migrated.settings.autoPlayAudio).toBe(true);
    expect(migrated.completedLessons).toContain('word:g01');
    expect(migrated.completedLessons).toContain('grammar:gr01');
    expect(migrated.completedLessons).toContain('immersive:dlg01');

    // Mid-day upgrade honors legacy raw card ID 'g01' inside writtenDone
    const lessons = buildDailyCurriculum(BUILT_IN_VOCAB, []);
    const plan = buildDailyPlan(lessons, ALL_BUILT_IN_VOCAB, migrated, today);
    expect(plan.newLessons.length).toBe(0);
    expect(plan.writtenDoneToday).toBe(1);
    expect(plan.writtenPendingTargets.length).toBe(0);
  });

  it('includes 27 grammar lessons (12+15), 20 mini-dialogues (10+10), and 6 real Korean lessons', () => {
    expect(GRAMMAR_LESSONS.length).toBe(12);
    expect(GRAMMAR_LEVEL1_LESSONS.length).toBe(15);
    expect(MINI_DIALOGUES.length).toBe(10);
    expect(MINI_DIALOGUES_LEVEL1.length).toBe(10);
    expect(REAL_KOREAN_LESSONS.length).toBe(6);
  });
});
