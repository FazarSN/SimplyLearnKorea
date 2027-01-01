import { ALL_BUILT_IN_VOCAB } from '../data/vocabLevel1';
import type { VocabCard } from '../types';
import { normalizeKorean } from './storage';

const HANGUL_BASE = 0xac00;
const HANGUL_END = 0xd7a3;

const CHOSEONG = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

const JUNGSEONG = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ',
  'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ',
];

const JONGSEONG = [
  '', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ',
  'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

interface JamoParts {
  cho: number;
  jung: number;
  jong: number;
}

export function isHangulSyllable(ch: string): boolean {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return code >= HANGUL_BASE && code <= HANGUL_END;
}

export function decomposeHangul(ch: string): JamoParts | null {
  if (!isHangulSyllable(ch)) return null;
  const offset = ch.charCodeAt(0) - HANGUL_BASE;
  const cho = Math.floor(offset / 588);
  const jung = Math.floor((offset % 588) / 28);
  const jong = offset % 28;
  return { cho, jung, jong };
}

export function composeHangul(cho: number, jung: number, jong: number): string {
  return String.fromCharCode(HANGUL_BASE + cho * 588 + jung * 28 + jong);
}

function getJongIdx(jamo: string): number {
  return JONGSEONG.indexOf(jamo);
}

function getChoIdx(jamo: string): number {
  return CHOSEONG.indexOf(jamo);
}

function getJungIdx(jamo: string): number {
  return JUNGSEONG.indexOf(jamo);
}

function isBrightVowel(jung: number): boolean {
  // Korean vowel harmony counts bright vowels ㅏ(0), ㅑ(2), ㅗ(8), ㅘ(9), ㅛ(12).
  return jung === 0 || jung === 2 || jung === 8 || jung === 9 || jung === 12;
}

export interface ConjugationInfo {
  dictionary: string;
  presentPolite: string;
  pastPolite: string;
  ruleNote: string;
}

const IRREGULAR_CONJUGATIONS: Record<string, Omit<ConjugationInfo, 'dictionary'>> = {
  듣다: {
    presentPolite: '들어요',
    pastPolite: '들었어요',
    ruleNote: 'ㄷ irregular: ㄷ changes to ㄹ before a vowel',
  },
  걷다: {
    presentPolite: '걸어요',
    pastPolite: '걸었어요',
    ruleNote: 'ㄷ irregular: ㄷ changes to ㄹ before a vowel',
  },
  쉽다: {
    presentPolite: '쉬워요',
    pastPolite: '쉬웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  어렵다: {
    presentPolite: '어려워요',
    pastPolite: '어려웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  덥다: {
    presentPolite: '더워요',
    pastPolite: '더웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  춥다: {
    presentPolite: '추워요',
    pastPolite: '추웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  가깝다: {
    presentPolite: '가까워요',
    pastPolite: '가까웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  무겁다: {
    presentPolite: '무거워요',
    pastPolite: '무거웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  귀엽다: {
    presentPolite: '귀여워요',
    pastPolite: '귀여웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  반갑다: {
    presentPolite: '반가워요',
    pastPolite: '반가웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  아름답다: {
    presentPolite: '아름다워요',
    pastPolite: '아름다웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  모르다: {
    presentPolite: '몰라요',
    pastPolite: '몰랐어요',
    ruleNote: '르 irregular: 르 adds ㄹ to previous syllable + 아/어요',
  },
  빠르다: {
    presentPolite: '빨라요',
    pastPolite: '빨랐어요',
    ruleNote: '르 irregular: 르 adds ㄹ to previous syllable + 아/어요',
  },
  다르다: {
    presentPolite: '달라요',
    pastPolite: '달랐어요',
    ruleNote: '르 irregular: 르 adds ㄹ to previous syllable + 아/어요',
  },
  부르다: {
    presentPolite: '불러요',
    pastPolite: '불렀어요',
    ruleNote: '르 irregular: 르 adds ㄹ to previous syllable + 아/어요',
  },
  고르다: {
    presentPolite: '골라요',
    pastPolite: '골랐어요',
    ruleNote: '르 irregular: 르 adds ㄹ to previous syllable + 아/어요',
  },
  기르다: {
    presentPolite: '길러요',
    pastPolite: '길렀어요',
    ruleNote: '르 irregular: 르 adds ㄹ to previous syllable + 아/어요',
  },
  배부르다: {
    presentPolite: '배불러요',
    pastPolite: '배불렀어요',
    ruleNote: '르 irregular: 르 adds ㄹ to previous syllable + 아/어요',
  },
  목마르다: {
    presentPolite: '목말라요',
    pastPolite: '목말랐어요',
    ruleNote: '르 irregular: 르 adds ㄹ to previous syllable + 아/어요',
  },
  가볍다: {
    presentPolite: '가벼워요',
    pastPolite: '가벼웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  두껍다: {
    presentPolite: '두꺼워요',
    pastPolite: '두꺼웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  새롭다: {
    presentPolite: '새로워요',
    pastPolite: '새로웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  더럽다: {
    presentPolite: '더러워요',
    pastPolite: '더러웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  시끄럽다: {
    presentPolite: '시끄러워요',
    pastPolite: '시끄러웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  어둡다: {
    presentPolite: '어두워요',
    pastPolite: '어두웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  뜨겁다: {
    presentPolite: '뜨거워요',
    pastPolite: '뜨거웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  차갑다: {
    presentPolite: '차가워요',
    pastPolite: '차가웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  맵다: {
    presentPolite: '매워요',
    pastPolite: '매웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  싱겁다: {
    presentPolite: '싱거워요',
    pastPolite: '싱거웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
  무섭다: {
    presentPolite: '무서워요',
    pastPolite: '무서웠어요',
    ruleNote: 'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요',
  },
};

export function conjugatePredicate(
  korean: string,
  partOfSpeech: string,
): ConjugationInfo | null {
  const pos = partOfSpeech.toLowerCase();
  if (pos !== 'verb' && pos !== 'adjective') return null;

  const clean = normalizeKorean(korean);
  if (!clean.endsWith('다') || clean.length < 2) return null;

  if (IRREGULAR_CONJUGATIONS[clean]) {
    return {
      dictionary: clean,
      ...IRREGULAR_CONJUGATIONS[clean],
    };
  }

  const stem = clean.slice(0, -1);

  if (stem.endsWith('하')) {
    const prefix = stem.slice(0, -1);
    return {
      dictionary: clean,
      presentPolite: `${prefix}해요`,
      pastPolite: `${prefix}했어요`,
      ruleNote: '하다 contracts to 해요 / 했어요',
    };
  }

  const lastChar = stem[stem.length - 1];
  const parts = decomposeHangul(lastChar);
  if (!parts) return null;

  const prefix = stem.slice(0, -1);
  const { cho, jung, jong } = parts;

  // 있다 / 없다 compounds always take -어요 / -었어요.
  if (stem.endsWith('있') || stem.endsWith('없')) {
    return {
      dictionary: clean,
      presentPolite: `${stem}어요`,
      pastPolite: `${stem}었어요`,
      ruleNote: '있/없 stems always take -어요 / -었어요',
    };
  }

  // ㅡ drop (e.g. 쓰다 → 써요, 크다 → 커요, 나쁘다 → 나빠요, 예쁘다 → 예뻐요)
  if (jong === 0 && jung === getJungIdx('ㅡ')) {
    const prevChar = prefix.length > 0 ? prefix[prefix.length - 1] : '';
    const prevParts = decomposeHangul(prevChar);
    const bright = prevParts ? isBrightVowel(prevParts.jung) : false;
    const vowelIdx = getJungIdx(bright ? 'ㅏ' : 'ㅓ');
    const presentBase = composeHangul(cho, vowelIdx, 0);
    const pastBase = composeHangul(cho, vowelIdx, getJongIdx('ㅆ'));
    return {
      dictionary: clean,
      presentPolite: `${prefix}${presentBase}요`,
      pastPolite: `${prefix}${pastBase}어요`,
      ruleNote: 'ㅡ drop: drop ㅡ and follow the previous vowel',
    };
  }

  // With final consonant (batchim)
  if (jong > 0) {
    const bright = isBrightVowel(jung);
    return {
      dictionary: clean,
      presentPolite: `${stem}${bright ? '아요' : '어요'}`,
      pastPolite: `${stem}${bright ? '았어요' : '었어요'}`,
      ruleNote: bright
        ? 'Bright vowel (ㅏ/ㅗ) + batchim → -아요 / -았어요'
        : 'Dark vowel + batchim → -어요 / -었어요',
    };
  }

  // Open vowel contractions (jong === 0)
  if (jung === getJungIdx('ㅏ')) {
    const pastBase = composeHangul(cho, jung, getJongIdx('ㅆ'));
    return {
      dictionary: clean,
      presentPolite: `${stem}요`,
      pastPolite: `${prefix}${pastBase}어요`,
      ruleNote: 'Stem ends in ㅏ: simply add -요 (past -ㅆ어요)',
    };
  }
  if (
    jung === getJungIdx('ㅓ') ||
    jung === getJungIdx('ㅕ') ||
    jung === getJungIdx('ㅐ') ||
    jung === getJungIdx('ㅔ')
  ) {
    const pastBase = composeHangul(cho, jung, getJongIdx('ㅆ'));
    return {
      dictionary: clean,
      presentPolite: `${stem}요`,
      pastPolite: `${prefix}${pastBase}어요`,
      ruleNote: 'Open vowel merges with -어 → simply add -요',
    };
  }
  if (jung === getJungIdx('ㅗ')) {
    const waIdx = getJungIdx('ㅘ');
    return {
      dictionary: clean,
      presentPolite: `${prefix}${composeHangul(cho, waIdx, 0)}요`,
      pastPolite: `${prefix}${composeHangul(cho, waIdx, getJongIdx('ㅆ'))}어요`,
      ruleNote: 'ㅗ + 아 contracts to ㅘ (e.g. 오다 → 와요)',
    };
  }
  if (jung === getJungIdx('ㅜ')) {
    const woIdx = getJungIdx('ㅝ');
    return {
      dictionary: clean,
      presentPolite: `${prefix}${composeHangul(cho, woIdx, 0)}요`,
      pastPolite: `${prefix}${composeHangul(cho, woIdx, getJongIdx('ㅆ'))}어요`,
      ruleNote: 'ㅜ + 어 contracts to ㅝ (e.g. 주다 → 줘요)',
    };
  }
  if (jung === getJungIdx('ㅣ')) {
    const yeoIdx = getJungIdx('ㅕ');
    return {
      dictionary: clean,
      presentPolite: `${prefix}${composeHangul(cho, yeoIdx, 0)}요`,
      pastPolite: `${prefix}${composeHangul(cho, yeoIdx, getJongIdx('ㅆ'))}어요`,
      ruleNote: 'ㅣ + 어 contracts to ㅕ (e.g. 마시다 → 마셔요)',
    };
  }
  if (jung === getJungIdx('ㅚ')) {
    const waeIdx = getJungIdx('ㅙ');
    return {
      dictionary: clean,
      presentPolite: `${prefix}${composeHangul(cho, waeIdx, 0)}요`,
      pastPolite: `${prefix}${composeHangul(cho, waeIdx, getJongIdx('ㅆ'))}어요`,
      ruleNote: 'ㅚ + 어 contracts to ㅙ (e.g. 되다 → 돼요)',
    };
  }
  if (jung === getJungIdx('ㅟ')) {
    return {
      dictionary: clean,
      presentPolite: `${stem}어요`,
      pastPolite: `${stem}었어요`,
      ruleNote: 'ㅟ keeps vowel and adds -어요 / -었어요',
    };
  }

  return {
    dictionary: clean,
    presentPolite: `${stem}어요`,
    pastPolite: `${stem}었어요`,
    ruleNote: 'Polite present (-아요/-어요) and past (-았어요/-었어요)',
  };
}

export interface PronunciationGuide {
  pronounced: string;
  hasShift: boolean;
  note?: string;
}

const WORD_PRONUNCIATION_OVERRIDES: Record<string, { pronounced: string; note: string }> = {
  맛있다: { pronounced: '마싣따', note: 'Liaison + tensification (ㅅ + ㄷ → 싣따)' },
  맛있어요: { pronounced: '마시써요', note: 'Liaison: final ㅅ/ㅆ carry over to the next syllable' },
  맛없다: { pronounced: '마덥따', note: 'Coda shift + tensification (ㅅ → ㄷ, ㅄ → ㅂ + ㄸ)' },
  맛없어요: { pronounced: '마덥써요', note: 'Liaison: ㅅ becomes ㄷ before 없, ㅅ carries into 어' },
  여덟: { pronounced: '여덜', note: 'Double batchim ㄼ simplifies to ㄹ at word end' },
  읽다: { pronounced: '익따', note: 'Double batchim ㄺ sounds like ㄱ + tensifies ㄷ → ㄸ' },
  읽어요: { pronounced: '일거요', note: 'Double batchim ㄺ splits: ㄹ stays, ㄱ links to 어' },
  없다: { pronounced: '업따', note: 'Double batchim ㅄ sounds like ㅂ + tensifies ㄷ → ㄸ' },
  없어요: { pronounced: '업써요', note: 'Double batchim ㅄ splits: ㅂ stays, ㅆ links to 어' },
  있다: { pronounced: '읻따', note: 'Coda ㅆ simplifies to ㄷ and tensifies ㄷ → ㄸ' },
  있어요: { pronounced: '이써요', note: 'Liaison: ㅆ links smoothly to 어 → 써' },
  있습니다: { pronounced: '이씀니다', note: 'Liaison + nasalization (ㅂ + ㄴ → ㅁ + ㄴ)' },
  재미있다: { pronounced: '재미읻따', note: 'Coda ㅆ simplifies to ㄷ and tensifies ㄷ → ㄸ' },
  재미있어요: { pronounced: '재미이써요', note: 'Liaison: ㅆ links smoothly to 어 → 써' },
  멋있다: { pronounced: '머딛따', note: 'Coda ㅅ/ㅆ neutralize to ㄷ and tensify ㄷ → ㄸ' },
  멋있어요: { pronounced: '머디써요', note: 'Coda ㅅ neutralizes to ㄷ, ㅆ links smoothly to 어' },
  앉다: { pronounced: '안따', note: 'Double batchim ㄵ simplifies to ㄴ and tensifies ㄷ → ㄸ' },
  감사합니다: { pronounced: '감사함니다', note: 'Nasalization: ㅂ before ㄴ sounds like ㅁ' },
  반갑습니다: { pronounced: '반갑씀니다', note: 'Tensification (ㅅ→ㅆ) + nasalization (ㅂ→ㅁ)' },
  죄송합니다: { pronounced: '죄송함니다', note: 'Nasalization: ㅂ before ㄴ sounds like ㅁ' },
  실례합니다: { pronounced: '실례함니다', note: 'Nasalization: ㅂ before ㄴ sounds like ㅁ' },
  알겠습니다: { pronounced: '알겓씀니다', note: 'Tensification + nasalization (ㅂ + ㄴ → ㅁ + ㄴ)' },
  같이: { pronounced: '가치', note: 'Palatalization: ㅌ before 이 sounds like 치' },
  어떻게: { pronounced: '어떠케', note: 'ㅎ aspiration: ㅎ + ㄱ merges into ㅋ' },
  좋다: { pronounced: '조타', note: 'ㅎ aspiration: ㅎ + ㄷ merges into ㅌ' },
  좋아요: { pronounced: '조아요', note: 'Silent ㅎ: ㅎ drops softly before a vowel' },
  많다: { pronounced: '만타', note: 'ㅎ aspiration: ㅎ + ㄷ merges into ㅌ' },
  많이: { pronounced: '마니', note: 'Silent ㅎ + liaison: ㅎ drops, ㄴ links to 이' },
  많아요: { pronounced: '마나요', note: 'Silent ㅎ + liaison: ㅎ drops, ㄴ links to 아' },
  한국어: { pronounced: '한구거', note: 'Liaison: batchim ㄱ links smoothly to 어' },
  먹어요: { pronounced: '머거요', note: 'Liaison: batchim ㄱ links smoothly to 어' },
  음악을: { pronounced: '으마글', note: 'Liaison: batchim ㄱ links smoothly to 을' },
  식당: { pronounced: '식땅', note: 'Tensification: ㄱ before ㄷ tensifies ㄷ → ㄸ' },
  학교: { pronounced: '학꾜', note: 'Tensification: ㄱ before ㄱ tensifies ㄱ → ㄲ' },
  약국: { pronounced: '약꾹', note: 'Tensification: ㄱ before ㄱ tensifies ㄱ → ㄲ' },
  학생: { pronounced: '학쌩', note: 'Tensification: ㄱ before ㅅ tensifies ㅅ → ㅆ' },
  화장실: { pronounced: '화장실', note: '' },
};

const DOUBLE_BATCHIM_SPLIT: Record<string, [string, string]> = {
  ㄳ: ['ㄱ', 'ㅆ'],
  ㄵ: ['ㄴ', 'ㅈ'],
  ㄶ: ['ㄴ', 'ㅎ'],
  ㄺ: ['ㄹ', 'ㄱ'],
  ㄻ: ['ㄹ', 'ㅁ'],
  ㄼ: ['ㄹ', 'ㅂ'],
  ㄽ: ['ㄹ', 'ㅆ'],
  ㄾ: ['ㄹ', 'ㅌ'],
  ㄿ: ['ㄹ', 'ㅍ'],
  ㅀ: ['ㄹ', 'ㅎ'],
  ㅄ: ['ㅂ', 'ㅆ'],
};

const DOUBLE_BATCHIM_CODA: Record<string, string> = {
  ㄳ: 'ㄱ',
  ㄵ: 'ㄴ',
  ㄶ: 'ㄴ',
  ㄺ: 'ㄱ',
  ㄻ: 'ㅁ',
  ㄼ: 'ㄹ',
  ㄽ: 'ㄹ',
  ㄾ: 'ㄹ',
  ㄿ: 'ㅂ',
  ㅀ: 'ㄹ',
  ㅄ: 'ㅂ',
};

const DOUBLE_BATCHIM_TENSIFIES = new Set(['ㄵ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ']);

const ASPIRATION_MAP: Record<string, string> = {
  ㄱ: 'ㅋ',
  ㄷ: 'ㅌ',
  ㅂ: 'ㅍ',
  ㅈ: 'ㅊ',
};

const TENSE_MAP: Record<string, string> = {
  ㄱ: 'ㄲ',
  ㄷ: 'ㄸ',
  ㅂ: 'ㅃ',
  ㅅ: 'ㅆ',
  ㅈ: 'ㅉ',
};

const CODA_NEUTRAL: Record<string, string> = {
  ㄲ: 'ㄱ',
  ㅋ: 'ㄱ',
  ㅅ: 'ㄷ',
  ㅆ: 'ㄷ',
  ㅈ: 'ㄷ',
  ㅊ: 'ㄷ',
  ㅌ: 'ㄷ',
  ㅎ: 'ㄷ',
  ㅍ: 'ㅂ',
};

function applyWordPhonology(word: string): { pronounced: string; note?: string } {
  const override = WORD_PRONUNCIATION_OVERRIDES[word];
  if (override) {
    return {
      pronounced: override.pronounced,
      note: override.note || undefined,
    };
  }

  const chars = [...word];
  let primaryNote: string | undefined;

  for (let i = 0; i < chars.length - 1; i += 1) {
    const cur = decomposeHangul(chars[i]);
    const next = decomposeHangul(chars[i + 1]);
    if (!cur || !next || cur.jong === 0) continue;

    const jongJamo = JONGSEONG[cur.jong];
    const nextChoJamo = CHOSEONG[next.cho];
    const nextJungJamo = JUNGSEONG[next.jung];

    // 1. Palatalization: ㄷ/ㅌ + 이 → 지/치
    if ((jongJamo === 'ㄷ' || jongJamo === 'ㅌ') && nextChoJamo === 'ㅇ' && nextJungJamo === 'ㅣ') {
      const targetCho = jongJamo === 'ㄷ' ? 'ㅈ' : 'ㅊ';
      chars[i] = composeHangul(cur.cho, cur.jung, 0);
      chars[i + 1] = composeHangul(getChoIdx(targetCho), next.jung, next.jong);
      primaryNote = primaryNote ?? `Palatalization: ${jongJamo} before 이 sounds like ${targetCho}이`;
      continue;
    }

    // 2. ㅎ silent / aspiration when batchim is ㅎ/ㄶ/ㅀ
    if (jongJamo === 'ㅎ' || jongJamo === 'ㄶ' || jongJamo === 'ㅀ') {
      const remainJong = jongJamo === 'ㄶ' ? 'ㄴ' : jongJamo === 'ㅀ' ? 'ㄹ' : '';
      if (nextChoJamo === 'ㅇ') {
        if (remainJong) {
          chars[i] = composeHangul(cur.cho, cur.jung, 0);
          chars[i + 1] = composeHangul(getChoIdx(remainJong), next.jung, next.jong);
        } else {
          chars[i] = composeHangul(cur.cho, cur.jung, 0);
        }
        primaryNote = primaryNote ?? 'Silent ㅎ: ㅎ drops softly before a vowel';
        continue;
      }
      if (ASPIRATION_MAP[nextChoJamo]) {
        const aspirated = ASPIRATION_MAP[nextChoJamo];
        chars[i] = composeHangul(cur.cho, cur.jung, remainJong ? getJongIdx(remainJong) : 0);
        chars[i + 1] = composeHangul(getChoIdx(aspirated), next.jung, next.jong);
        primaryNote = primaryNote ?? `ㅎ aspiration: ㅎ + ${nextChoJamo} merges into ${aspirated}`;
        continue;
      }
    }

    // 2b. Obstruent + ㅎ aspiration (ㄱ/ㄷ/ㅂ/ㅈ + ㅎ → ㅋ/ㅌ/ㅍ/ㅊ, including neutralized codas)
    const neutralCoda = DOUBLE_BATCHIM_CODA[jongJamo] ?? CODA_NEUTRAL[jongJamo] ?? jongJamo;
    if (nextChoJamo === 'ㅎ') {
      const split = DOUBLE_BATCHIM_SPLIT[jongJamo];
      if (split && ASPIRATION_MAP[split[1]]) {
        const [stay, move] = split;
        const aspirated = ASPIRATION_MAP[move];
        chars[i] = composeHangul(cur.cho, cur.jung, getJongIdx(stay));
        chars[i + 1] = composeHangul(getChoIdx(aspirated), next.jung, next.jong);
        primaryNote = primaryNote ?? `Aspiration: ${move} + ㅎ merges into ${aspirated}`;
        continue;
      }
      if (ASPIRATION_MAP[neutralCoda]) {
        const aspirated = ASPIRATION_MAP[neutralCoda];
        chars[i] = composeHangul(cur.cho, cur.jung, 0);
        chars[i + 1] = composeHangul(getChoIdx(aspirated), next.jung, next.jong);
        primaryNote = primaryNote ?? `Aspiration: ${jongJamo} + ㅎ merges into ${aspirated}`;
        continue;
      }
    }

    // 3. Liaison (연음): non-ㅇ batchim before ㅇ vowel
    if (nextChoJamo === 'ㅇ' && jongJamo !== 'ㅇ') {
      if (DOUBLE_BATCHIM_SPLIT[jongJamo]) {
        const [stay, move] = DOUBLE_BATCHIM_SPLIT[jongJamo];
        chars[i] = composeHangul(cur.cho, cur.jung, getJongIdx(stay));
        chars[i + 1] = composeHangul(getChoIdx(move), next.jung, next.jong);
        primaryNote = primaryNote ?? `Liaison: double batchim splits (${move} carries over)`;
      } else if (getChoIdx(jongJamo) >= 0) {
        chars[i] = composeHangul(cur.cho, cur.jung, 0);
        chars[i + 1] = composeHangul(getChoIdx(jongJamo), next.jung, next.jong);
        primaryNote = primaryNote ?? `Liaison: final ${jongJamo} carries over to the next syllable`;
      }
      continue;
    }

    const coda = neutralCoda;

    // 4a. Liquidization (유음화): ㄴ+ㄹ or ㄹ+ㄴ → ㄹ+ㄹ
    if ((coda === 'ㄴ' && nextChoJamo === 'ㄹ') || (coda === 'ㄹ' && nextChoJamo === 'ㄴ')) {
      chars[i] = composeHangul(cur.cho, cur.jung, getJongIdx('ㄹ'));
      chars[i + 1] = composeHangul(getChoIdx('ㄹ'), next.jung, next.jong);
      primaryNote = primaryNote ?? `Liquidization: ${jongJamo} + ${nextChoJamo} blends smoothly into ㄹ + ㄹ`;
      continue;
    }

    // 4b. Obstruent/nasal + ㄹ → ㄴ (e.g. 동료 → [동뇨], 정류장 → [정뉴장])
    if (
      (coda === 'ㄱ' || coda === 'ㅂ' || coda === 'ㅁ' || coda === 'ㅇ') &&
      nextChoJamo === 'ㄹ'
    ) {
      if (coda === 'ㄱ') {
        chars[i] = composeHangul(cur.cho, cur.jung, getJongIdx('ㅇ'));
      } else if (coda === 'ㅂ') {
        chars[i] = composeHangul(cur.cho, cur.jung, getJongIdx('ㅁ'));
      }
      chars[i + 1] = composeHangul(getChoIdx('ㄴ'), next.jung, next.jong);
      primaryNote = primaryNote ?? `Nasalization: ㄹ after ${jongJamo} sounds like ㄴ`;
      continue;
    }

    // 4c. Nasalization (비음화): obstruent before ㄴ or ㅁ
    if (nextChoJamo === 'ㄴ' || nextChoJamo === 'ㅁ') {
      if (coda === 'ㄱ') {
        chars[i] = composeHangul(cur.cho, cur.jung, getJongIdx('ㅇ'));
        primaryNote = primaryNote ?? `Nasalization: ${jongJamo} before ${nextChoJamo} sounds like ㅇ`;
        continue;
      }
      if (coda === 'ㅂ') {
        chars[i] = composeHangul(cur.cho, cur.jung, getJongIdx('ㅁ'));
        primaryNote = primaryNote ?? `Nasalization: ${jongJamo} before ${nextChoJamo} sounds like ㅁ`;
        continue;
      }
      if (coda === 'ㄷ') {
        chars[i] = composeHangul(cur.cho, cur.jung, getJongIdx('ㄴ'));
        primaryNote = primaryNote ?? `Nasalization: ${jongJamo} before ${nextChoJamo} sounds like ㄴ`;
        continue;
      }
    }

    // 5. Coda simplification/neutralization + obstruent tensification before consonants
    if (coda !== jongJamo) {
      chars[i] = composeHangul(cur.cho, cur.jung, getJongIdx(coda));
      primaryNote = primaryNote ?? `Coda shift: final ${jongJamo} simplifies to ${coda}`;
    }
    if (
      (coda === 'ㄱ' || coda === 'ㄷ' || coda === 'ㅂ' || DOUBLE_BATCHIM_TENSIFIES.has(jongJamo)) &&
      TENSE_MAP[nextChoJamo]
    ) {
      const tense = TENSE_MAP[nextChoJamo];
      chars[i + 1] = composeHangul(getChoIdx(tense), next.jung, next.jong);
      primaryNote = primaryNote ?? `Tensification: ${jongJamo} before ${nextChoJamo} sharpens it to ${tense}`;
    }
  }

  // Word-final coda neutralization / double-batchim simplification
  if (chars.length > 0) {
    const lastIdx = chars.length - 1;
    const last = decomposeHangul(chars[lastIdx]);
    if (last && last.jong > 0) {
      const lastJong = JONGSEONG[last.jong];
      const finalCoda = DOUBLE_BATCHIM_CODA[lastJong] ?? CODA_NEUTRAL[lastJong];
      if (finalCoda && finalCoda !== lastJong) {
        chars[lastIdx] = composeHangul(last.cho, last.jung, getJongIdx(finalCoda));
        primaryNote = primaryNote ?? `Coda shift: final ${lastJong} simplifies to ${finalCoda}`;
      }
    }
  }

  return { pronounced: chars.join(''), note: primaryNote };
}

export function getPronunciationGuide(text: string): PronunciationGuide {
  const normalized = normalizeKorean(text);
  if (!normalized) {
    return { pronounced: '', hasShift: false };
  }

  const tokens = normalized.split(/(\s+)/);
  let primaryNote: string | undefined;

  const transformed = tokens.map((tok) => {
    if (/^\s+$/.test(tok)) return tok;
    const match = tok.match(/^([^가-힣]*)([가-힣]+)(.*)$/);
    if (!match) return tok;
    const [, lead, hangulPart, trail] = match;
    const { pronounced, note } = applyWordPhonology(hangulPart);
    if (note && !primaryNote) primaryNote = note;
    return `${lead}${pronounced}${trail}`;
  });

  const pronounced = transformed.join('');
  return {
    pronounced,
    hasShift: pronounced !== normalized,
    note: pronounced !== normalized ? primaryNote : undefined,
  };
}

export interface SentenceToken {
  raw: string;
  clean: string;
  stem: string;
  affix?: string;
  role?: string;
  isTarget: boolean;
}

const PROTECTED_WORDS = new Set<string>([
  ...ALL_BUILT_IN_VOCAB.map((c) => c.korean),
  '사과', '시간', '우산', '사진', '사람', '가게', '어제', '오늘', '내일', '지금',
  '여기', '거기', '저기', '어디', '언제', '우리', '나중에', '항상', '가끔', '매일',
  '조금', '많이', '아주', '정말', '같이', '함께', '천천히', '일찍', '늦게', '먼저',
  '다시', '아직', '너무', '참', '꼭', '더', '잘', '무슨', '몇', '어떤', '조심히',
  '주세요', '있어요', '없어요', '아니요', '안녕하세요', '감사합니다', '죄송합니다',
  '고마워요', '미안해요', '괜찮아요', '알겠습니다', '모르겠어요', '반갑습니다',
  '수고했어요', '어때요',
  '시계', '김치찌개', '고양이', '일기', '문법', '정답', '냉장고', '과일', '음식',
  '커피', '우유', '요리', '영화관', '화장실', '지하철', '편의점', '도서관', '대학교',
  '회사원', '생일', '현금', '출구', '오른쪽', '계세요', '가세요', '오세요',
]);

const MULTI_AFFIXES: { affix: string; role: string }[] = [
  { affix: '에는', role: 'time / location + topic focus' },
  { affix: '에서', role: 'location of action (at/in/from)' },
  { affix: '으로', role: 'direction / means (toward/by)' },
  { affix: '에게', role: 'to (a person)' },
  { affix: '한테', role: 'to (a person, spoken)' },
  { affix: '께서', role: 'honorific subject marker' },
  { affix: '마다', role: 'every / each' },
  { affix: '보다', role: 'than (comparison)' },
  { affix: '하고', role: 'and / with' },
  { affix: '부터', role: 'from (starting point)' },
  { affix: '까지', role: 'until / to' },
  { affix: '이에요', role: 'is / am / are (after batchim)' },
  { affix: '예요', role: 'is / am / are (after vowel)' },
  { affix: '으세요', role: 'polite honorific ending' },
  { affix: '세요', role: 'polite honorific ending' },
  { affix: '었어요', role: 'polite past tense' },
  { affix: '았어요', role: 'polite past tense' },
  { affix: '했어요', role: 'polite past tense (하다)' },
  { affix: '겠어요', role: 'polite intention / guess' },
  { affix: '할게요', role: 'promise / will do' },
  { affix: '갈게요', role: 'promise / will go' },
  { affix: '까요', role: 'suggestion / shall we?' },
  { affix: '니까', role: 'because / since' },
  { affix: '으면서', role: 'while doing' },
  { affix: '면서', role: 'while doing' },
  { affix: '아서', role: 'because / and then' },
  { affix: '어서', role: 'because / and then' },
  { affix: '어요', role: 'polite present ending' },
  { affix: '아요', role: 'polite present ending' },
  { affix: '해요', role: 'polite present ending (하다)' },
  { affix: '고', role: 'and / connecting ending' },
];

const SINGLE_PARTICLES: { affix: string; role: string; requires: 'batchim' | 'vowel' | 'vowelOrRieul' | 'any' }[] = [
  { affix: '은', role: 'topic marker (after batchim)', requires: 'batchim' },
  { affix: '는', role: 'topic marker (after vowel)', requires: 'vowel' },
  { affix: '이', role: 'subject marker (after batchim)', requires: 'batchim' },
  { affix: '가', role: 'subject marker (after vowel)', requires: 'vowel' },
  { affix: '을', role: 'object marker (after batchim)', requires: 'batchim' },
  { affix: '를', role: 'object marker (after vowel)', requires: 'vowel' },
  { affix: '과', role: 'and / with (after batchim)', requires: 'batchim' },
  { affix: '와', role: 'and / with (after vowel)', requires: 'vowel' },
  { affix: '로', role: 'direction / means', requires: 'vowelOrRieul' },
  { affix: '에', role: 'time / destination (at/to/in)', requires: 'any' },
  { affix: '도', role: 'also / too', requires: 'any' },
  { affix: '만', role: 'only / just', requires: 'any' },
  { affix: '의', role: 'possessive (of / ’s)', requires: 'any' },
  { affix: '께', role: 'to (honorific)', requires: 'any' },
  { affix: '씩', role: 'each / apiece', requires: 'any' },
];

function getTargetForms(card?: VocabCard): Set<string> {
  const forms = new Set<string>();
  if (!card) return forms;
  forms.add(normalizeKorean(card.korean));
  const conj = conjugatePredicate(card.korean, card.partOfSpeech);
  if (conj) {
    forms.add(conj.presentPolite);
    forms.add(conj.pastPolite);
    forms.add(conj.presentPolite.replace(/요$/, ''));
  }
  if (card.korean.endsWith('다')) {
    const stem = card.korean.slice(0, -1);
    if (stem.length >= 1) forms.add(stem);
    if (stem.endsWith('하')) forms.add(`${stem.slice(0, -1)}해`);
  }
  for (const form of EXPLICIT_CLOZE_SURFACE[card.id] ?? []) {
    forms.add(form);
  }
  return forms;
}

export function analyzeSentence(exampleKo: string, targetCard?: VocabCard): SentenceToken[] {
  const rawTokens = normalizeKorean(exampleKo).split(/\s+/).filter(Boolean);
  const targetForms = getTargetForms(targetCard);

  return rawTokens.map((raw) => {
    const clean = raw.replace(/[.,!?~"'()]/g, '');
    if (!clean) {
      return { raw, clean: raw, stem: raw, isTarget: false };
    }

    const isDirectTarget =
      Boolean(targetCard && (clean === targetCard.korean || targetForms.has(clean))) ||
      (targetCard && targetCard.korean.includes(' ') ? exampleKo.includes(targetCard.korean) && targetCard.korean.split(' ').includes(clean) : false);

    if (PROTECTED_WORDS.has(clean)) {
      return {
        raw,
        clean,
        stem: clean,
        isTarget: Boolean(isDirectTarget),
      };
    }

    // 1. Check multi-character affixes first
    for (const entry of MULTI_AFFIXES) {
      if (clean.endsWith(entry.affix) && clean.length > entry.affix.length) {
        const stem = clean.slice(0, -entry.affix.length);
        const matchesTarget =
          isDirectTarget ||
          Boolean(
            targetCard &&
              (stem === targetCard.korean ||
                targetForms.has(stem) ||
                targetForms.has(clean)),
          );
        return {
          raw,
          clean,
          stem,
          affix: entry.affix,
          role: entry.role,
          isTarget: matchesTarget,
        };
      }
    }

    // 2. Check single-character particles with strict batchim harmony
    if (clean.length >= 2) {
      const lastChar = clean[clean.length - 1];
      const stem = clean.slice(0, -1);
      const prevChar = stem[stem.length - 1];
      const prevParts = decomposeHangul(prevChar);

      if (prevParts) {
        const hasBatchim = prevParts.jong > 0;
        const isRieul = prevParts.jong === getJongIdx('ㄹ');

        for (const p of SINGLE_PARTICLES) {
          if (p.affix !== lastChar) continue;
          const valid =
            p.requires === 'any' ||
            (p.requires === 'batchim' && hasBatchim) ||
            (p.requires === 'vowel' && !hasBatchim) ||
            (p.requires === 'vowelOrRieul' && (!hasBatchim || isRieul));

          if (valid) {
            const matchesTarget =
              isDirectTarget ||
              Boolean(targetCard && (stem === targetCard.korean || targetForms.has(stem)));
            return {
              raw,
              clean,
              stem,
              affix: p.affix,
              role: p.role,
              isTarget: matchesTarget,
            };
          }
        }
      }
    }

    return {
      raw,
      clean,
      stem: clean,
      isTarget: Boolean(
        isDirectTarget ||
          (targetCard &&
            [...targetForms].some((f) => f.length >= 2 && clean.startsWith(f))),
      ),
    };
  });
}

export interface SyllableDiff {
  expectedChar: string;
  typedChar: string;
  status: 'match' | 'close' | 'wrong' | 'missing';
  hint?: string;
}

export function diffKoreanAnswer(typedRaw: string, expectedRaw: string): SyllableDiff[] {
  const typed = normalizeKorean(typedRaw);
  const expected = normalizeKorean(expectedRaw);
  const len = Math.max(typed.length, expected.length);
  const diffs: SyllableDiff[] = [];

  for (let i = 0; i < len; i += 1) {
    const exp = expected[i] ?? '';
    const typ = typed[i] ?? '';

    if (exp === typ) {
      diffs.push({ expectedChar: exp, typedChar: typ, status: 'match' });
      continue;
    }

    if (!typ) {
      diffs.push({
        expectedChar: exp,
        typedChar: '',
        status: 'missing',
        hint: 'Missing syllable',
      });
      continue;
    }

    if (!exp) {
      diffs.push({
        expectedChar: '',
        typedChar: typ,
        status: 'wrong',
        hint: 'Extra character',
      });
      continue;
    }

    const eParts = decomposeHangul(exp);
    const tParts = decomposeHangul(typ);

    if (eParts && tParts) {
      const choMatch = eParts.cho === tParts.cho;
      const jungMatch = eParts.jung === tParts.jung;
      const jongMatch = eParts.jong === tParts.jong;
      const matchCount = (choMatch ? 1 : 0) + (jungMatch ? 1 : 0) + (jongMatch ? 1 : 0);

      if (matchCount >= 2 || choMatch) {
        let hint = 'Check syllable spelling';
        if (choMatch && jungMatch && !jongMatch) {
          hint = 'Check final consonant (받침)';
        } else if (choMatch && !jungMatch) {
          hint = 'Check vowel';
        } else if (!choMatch && jungMatch && jongMatch) {
          hint = 'Check initial consonant';
        }
        diffs.push({
          expectedChar: exp,
          typedChar: typ,
          status: 'close',
          hint,
        });
        continue;
      }
    }

    diffs.push({
      expectedChar: exp,
      typedChar: typ,
      status: 'wrong',
    });
  }

  return diffs;
}

export interface ClozePrompt {
  before: string;
  answer: string;
  after: string;
  dictionaryForm: string;
  isInflected: boolean;
  hintNote?: string;
}

const EXPLICIT_CLOZE_SURFACE: Record<string, string[]> = {
  v08: ['들으면서'],
  v11: ['말해'],
  v17: ['주세요'],
  v18: ['알아요'],
  v19: ['몰라요'],
  v20: ['배우고'],
  a02: ['나쁘지'],
  a04: ['작은'],
  a10: ['싸고'],
  g07: ['네'],
  g08: ['아니요'],
  n11: ['일'],
  n12: ['이'],
  n13: ['삼'],
  l1_v50: ['계산할게요'],
  l1_v53: ['돌려줄게요'],
  l1_v60: ['전화할게요'],
  l1_v61: ['문자할게요'],
  l1_v62: ['소개할게요'],
  l1_a11: ['두꺼운'],
  l1_a13: ['새로운'],
  l1_a14: ['오래됐어요', '오래된'],
  l1_a22: ['시원한'],
  l1_a45: ['유명한'],
  l1_n09: ['스무'],
};

function findClozeSpan(exampleKo: string, candidate: string): { before: string; answer: string; after: string } | null {
  const idx = exampleKo.indexOf(candidate);
  if (idx < 0) return null;
  return {
    before: exampleKo.slice(0, idx),
    answer: candidate,
    after: exampleKo.slice(idx + candidate.length),
  };
}

export function buildSentenceCloze(card: VocabCard): ClozePrompt | null {
  const exampleKo = card.exampleKo;
  if (!exampleKo || !exampleKo.trim()) return null;

  const target = normalizeKorean(card.korean);

  // 1. Exact substring match first (handles nouns, phrases, counters, numbers)
  const exact = findClozeSpan(exampleKo, target);
  if (exact) {
    return {
      ...exact,
      dictionaryForm: target,
      isInflected: false,
    };
  }

  // 2. Explicit surface forms for tricky inflected examples
  const explicitList = EXPLICIT_CLOZE_SURFACE[card.id];
  if (explicitList) {
    for (const form of explicitList) {
      const span = findClozeSpan(exampleKo, form);
      if (span) {
        return {
          ...span,
          dictionaryForm: target,
          isInflected: form !== target,
          hintNote: form !== target ? `Conjugated form of ${target} used in this sentence` : undefined,
        };
      }
    }
  }

  // 3. Generated conjugated forms + stems for verbs/adjectives
  const candidates: string[] = [];
  const conj = conjugatePredicate(target, card.partOfSpeech);
  if (conj) {
    candidates.push(conj.presentPolite, conj.pastPolite);
    const presentStem = conj.presentPolite.replace(/요$/, '');
    if (presentStem.length >= 1) candidates.push(presentStem);
  }
  if (target.endsWith('다') && target.length >= 2) {
    const stem = target.slice(0, -1);
    if (stem.endsWith('하')) {
      const base = stem.slice(0, -1);
      candidates.push(`${base}해요`, `${base}했어요`, `${base}해`, `${base}해서`, `${base}하지`);
    }
    candidates.push(stem);
  }

  const tokens = exampleKo.split(/\s+/);
  for (const tok of tokens) {
    const cleanTok = tok.replace(/[.,!?~"'()]/g, '');
    if (!cleanTok) continue;
    for (const cand of candidates) {
      if (cleanTok === cand) {
        const span = findClozeSpan(exampleKo, cleanTok);
        if (span) {
          return {
            ...span,
            dictionaryForm: target,
            isInflected: cleanTok !== target,
            hintNote:
              cleanTok !== target ? `Conjugated form of ${target} used in this sentence` : undefined,
          };
        }
      }
    }
  }

  // 4. Token prefix match fallback for inflected stems (e.g. 가다 → 가고, 작다 → 작은)
  if (target.endsWith('다') && target.length >= 2) {
    const stem = target.slice(0, -1);
    for (const tok of tokens) {
      const cleanTok = tok.replace(/[.,!?~"'()]/g, '');
      if (!cleanTok) continue;
      if (cleanTok.startsWith(stem) && cleanTok.length >= stem.length) {
        const span = findClozeSpan(exampleKo, cleanTok);
        if (span) {
          return {
            ...span,
            dictionaryForm: target,
            isInflected: cleanTok !== target,
            hintNote:
              cleanTok !== target ? `Conjugated form of ${target} used in this sentence` : undefined,
          };
        }
      }
    }
  }

  return null;
}
