import type { GuideLessonContent } from '../types';

export const REAL_KOREAN_LESSONS: GuideLessonContent[] = [
  {
    id: 'rk01',
    title: 'Polite Speech: -요 vs -습니다',
    patternKo: '-요 · -습니다',
    summary: 'Most daily Korean uses friendly polite -요. Formal -습니다 sounds crisp and respectful.',
    points: [
      'Use -요 (고마워요, 미안해요) with friends, coworkers, cafes, and everyday conversations.',
      'Use -습니다 (감사합니다, 죄송합니다) with elders, strangers, or in announcements.',
      'Remember ㅂ before ㄴ sounds like ㅁ: 감사합니다 sounds like [감사함니다].',
    ],
    examples: [
      { ko: '도와주셔서 감사합니다.', en: 'Thank you for helping me. (formal)' },
      { ko: '선물 정말 고마워요.', en: 'Thank you so much for the gift. (polite)' },
    ],
    quiz: {
      question: 'Which ending sounds warmer for everyday cafe & friend conversations?',
      options: ['-요', '-습니다', '-다'],
      correctIndex: 0,
    },
    writingTarget: {
      id: 'rk:rk01',
      korean: '감사합니다',
      english: 'Thank you (formal)',
      partOfSpeech: 'phrase',
      exampleKo: '도와주셔서 감사합니다.',
      exampleEn: 'Thank you for helping me.',
    },
  },
  {
    id: 'rk02',
    title: 'Smooth Sound Linking (연음)',
    patternKo: '먹어요 → [머거요]',
    summary: 'Koreans glide a final consonant smoothly into an empty ㅇ on the next syllable.',
    points: [
      'When a block ends with a consonant (받침) and the next starts with ㅇ, the sound carries over.',
      '한국어 glides into [한구거], and 먹어요 glides into [머거요].',
      'With 맛있어요, the final ㅆ links directly into 어 → [마시써요].',
    ],
    examples: [
      { ko: '이 음식이 정말 맛있어요.', en: 'This food is really delicious.' },
      { ko: '한국어를 매일 공부해요.', en: 'I study Korean every day.' },
    ],
    quiz: {
      question: 'How does 먹어요 naturally sound when spoken aloud?',
      options: ['[먹어요] with a hard pause', '[머거요] smoothly linked', '[머꺼요]'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'rk:rk02',
      korean: '맛있어요',
      english: 'It is delicious (polite)',
      partOfSpeech: 'phrase',
      exampleKo: '이 음식이 정말 맛있어요.',
      exampleEn: 'This food is really delicious.',
    },
  },
  {
    id: 'rk03',
    title: 'The Magic Word: 괜찮아요',
    patternKo: '괜찮아요',
    summary: 'One soft phrase handles "It’s okay", "No thank you", and "Are you alright?"',
    points: [
      'Decline politely without sounding blunt: when offered more food or help, smile and say 괜찮아요.',
      'Reassure someone who says sorry: 네, 괜찮아요 ("Yes, it’s totally fine").',
      'Raise your voice at the end to ask "Are you okay?": 괜찮아요?',
    ],
    examples: [
      { ko: '걱정하지 마세요, 괜찮아요.', en: "Don't worry, it is okay." },
      { ko: '괜찮아요, 감사합니다.', en: 'No thank you, I am fine.' },
    ],
    quiz: {
      question: 'How do Koreans politely say "No thank you" in a shop or restaurant?',
      options: ['괜찮아요', '나쁘다', '모르겠어요'],
      correctIndex: 0,
    },
    writingTarget: {
      id: 'rk:rk03',
      korean: '괜찮아요',
      english: 'It is okay / No thanks',
      partOfSpeech: 'phrase',
      exampleKo: '걱정하지 마세요, 괜찮아요.',
      exampleEn: "Don't worry, it is okay.",
    },
  },
  {
    id: 'rk04',
    title: 'Ordering Anything Politely',
    patternKo: '명사 + 주세요',
    summary: 'Point or name any item and add 주세요 to order smoothly anywhere in Korea.',
    points: [
      'Get a server’s attention politely with 저기요 ("Excuse me!").',
      'Say the item + 주세요: 물 주세요, 커피 주세요, 김치 주세요.',
      'Add a count in between for exact orders: 물 한 잔 주세요 (one glass of water).',
    ],
    examples: [
      { ko: '저기요, 물 주세요.', en: 'Excuse me, water please.' },
      { ko: '커피 하나 주세요.', en: 'Please give me one coffee.' },
    ],
    quiz: {
      question: 'How do you politely ask for water?',
      options: ['물 가요', '물 주세요', '물 먹어요'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'rk:rk04',
      korean: '물 주세요',
      english: 'Water, please',
      partOfSpeech: 'phrase',
      exampleKo: '저기요, 물 주세요.',
      exampleEn: 'Excuse me, water please.',
    },
  },
  {
    id: 'rk05',
    title: 'Counting Items Naturally',
    patternKo: '한 개 · 두 개 · 세 개',
    summary: 'Native Korean numbers 1–4 shorten slightly right before a counter like 개, 명, or 시.',
    points: [
      '하나 → 한 (한 개), 둘 → 두 (두 개), 셋 → 세 (세 개), 넷 → 네 (네 개).',
      'Put the noun first, then the number, then the counter: 빵 두 개 (two pieces of bread).',
      'Use 명 for people (두 명) and 시 for clock hours (세 시).',
    ],
    examples: [
      { ko: '빵 두 개 주세요.', en: 'Please give me two pieces of bread.' },
      { ko: '세 명이 왔어요.', en: 'Three people came.' },
    ],
    quiz: {
      question: 'How does 둘 (two) change right before the counter 개?',
      options: ['둘 개', '두 개', '이 개'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'rk:rk05',
      korean: '빵 두 개',
      english: 'Two pieces of bread',
      partOfSpeech: 'phrase',
      exampleKo: '빵 두 개 주세요.',
      exampleEn: 'Please give me two pieces of bread.',
    },
  },
  {
    id: 'rk06',
    title: 'Korean Meal Greetings',
    patternKo: '잘 먹겠습니다 · 잘 먹었습니다',
    summary: 'Two warm expressions bookend every shared meal in Korea.',
    points: [
      'Before eating, say 잘 먹겠습니다 ("I will eat well / Thank you for the meal").',
      'After finishing, say 잘 먹었습니다 ("I ate well / I enjoyed the meal").',
      'Notice the shift from future -겠- (will eat) to past -었- (ate).',
    ],
    examples: [
      { ko: '맛있어 보여요. 잘 먹겠습니다!', en: 'It looks delicious. Thank you for the meal!' },
      { ko: '정말 맛있었어요. 잘 먹었습니다.', en: 'It was really delicious. I enjoyed the meal.' },
    ],
    quiz: {
      question: 'Which phrase do you say BEFORE starting a meal?',
      options: ['잘 먹겠습니다', '잘 먹었습니다', '안녕히 계세요'],
      correctIndex: 0,
    },
    writingTarget: {
      id: 'rk:rk06',
      korean: '잘 먹겠습니다',
      english: 'Thank you for the meal (before eating)',
      partOfSpeech: 'phrase',
      exampleKo: '맛있어 보여요. 잘 먹겠습니다!',
      exampleEn: 'It looks delicious. Thank you for the meal!',
    },
  },
];
