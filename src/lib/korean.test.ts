import { describe, expect, it } from 'vitest';
import { BUILT_IN_VOCAB } from '../data/vocab';
import { orderUnseenCards } from '../data/curriculum';
import { GRAMMAR_CARDS } from '../data/grammar';
import { MINI_DIALOGUES } from '../data/dialogues';
import {
  analyzeSentence,
  buildSentenceCloze,
  conjugatePredicate,
  diffKoreanAnswer,
  getPronunciationGuide,
} from './korean';
import { normalizeState } from './storage';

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
  it('builds a valid exact-reconstruction cloze prompt for ALL 200 built-in cards', () => {
    const failures: string[] = [];
    for (const card of BUILT_IN_VOCAB) {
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

describe('spiral curriculum & v1->v2 state migration', () => {
  it('interleaves topics in spiral mode, pins requested topic, and prioritizes custom cards', () => {
    const spiral = orderUnseenCards(BUILT_IN_VOCAB, 'spiral', null);
    const firstFiveTopics = spiral.slice(0, 5).map((c) => c.topic);
    expect(firstFiveTopics).toEqual(['greetings', 'pronouns', 'verbs', 'food', 'adjectives']);

    const pinned = orderUnseenCards(BUILT_IN_VOCAB, 'spiral', 'food');
    expect(pinned[0].topic).toBe('food');
    expect(pinned[19].topic).toBe('food');

    const withCustom = orderUnseenCards(
      [
        ...BUILT_IN_VOCAB,
        {
          id: 'c1',
          korean: '산책',
          english: 'Walk',
          topic: 'custom',
          partOfSpeech: 'noun',
          exampleKo: '산책해요.',
          exampleEn: 'I take a walk.',
          isCustom: true,
        },
      ],
      'spiral',
      null,
    );
    expect(withCustom[0].id).toBe('c1');
  });

  it('upgrades v1 backups cleanly with safe defaults', () => {
    const upgraded = normalizeState({
      version: 1,
      settings: {
        dailyNewGoal: 2,
        theme: 'dark',
        showExampleOnFront: false,
        autoPlayAudio: true,
      } as never,
      reviews: {},
      activity: {},
      customCards: [],
    });
    expect(upgraded.version).toBe(2);
    expect(upgraded.settings.curriculumOrder).toBe('spiral');
    expect(upgraded.settings.pinnedTopic).toBeNull();
    expect(upgraded.settings.includeClozeInWrittenTest).toBe(true);
    expect(upgraded.completedDialogues).toEqual([]);
    expect(upgraded.readGrammarIds).toEqual([]);
  });

  it('includes 12 grammar cards and 10 mini-dialogues', () => {
    expect(GRAMMAR_CARDS.length).toBe(12);
    expect(MINI_DIALOGUES.length).toBe(10);
  });
});
