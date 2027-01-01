export interface GrammarExample {
  ko: string;
  en: string;
  highlight: string;
}

export interface GrammarCard {
  id: string;
  title: string;
  patternKo: string;
  unlockAtWords: number;
  summary: string;
  points: string[];
  examples: GrammarExample[];
}

export const GRAMMAR_CARDS: GrammarCard[] = [
  {
    id: 'gr01',
    title: 'Korean Sentence Order (SOV)',
    patternKo: '주어 + 목적어 + 동사',
    unlockAtWords: 0,
    summary: 'In Korean, the verb or adjective always comes at the very end of the sentence.',
    points: [
      'English uses Subject–Verb–Object ("I eat bread"). Korean puts the action last ("I bread eat").',
      'Particles stick to nouns to mark each role, so word order before the verb is flexible.',
      'Polite everyday sentences usually end with -요.',
    ],
    examples: [
      { ko: '저는 빵을 먹어요.', en: 'I eat bread.', highlight: '먹어요' },
      { ko: '오늘 날씨가 좋아요.', en: 'The weather is nice today.', highlight: '좋아요' },
    ],
  },
  {
    id: 'gr02',
    title: 'Polite Present Tense',
    patternKo: '-아요 / -어요 / 해요',
    unlockAtWords: 2,
    summary: 'Drop -다 from any verb or adjective, look at the last vowel, and attach -아요 or -어요.',
    points: [
      'Bright vowels (ㅏ, ㅗ) take -아요 (e.g., 알다 → 알아요, 좋다 → 좋아요).',
      'All other vowels take -어요 (e.g., 먹다 → 먹어요, 읽다 → 읽어요).',
      'All 하다 verbs/adjectives contract to 해요 (공부하다 → 공부해요).',
    ],
    examples: [
      { ko: '아침에 커피를 마셔요.', en: 'I drink coffee in the morning.', highlight: '마셔요' },
      { ko: '도서관에서 공부해요.', en: 'I study at the library.', highlight: '공부해요' },
    ],
  },
  {
    id: 'gr03',
    title: 'Topic vs Subject Markers',
    patternKo: '-은/는 vs -이/가',
    unlockAtWords: 4,
    summary: 'Both point to a noun before the verb, with slightly different focus.',
    points: [
      '-은 (after batchim) / -는 (after vowel) sets the topic or makes a contrast ("As for...").',
      '-이 (after batchim) / -가 (after vowel) highlights the specific subject or new information.',
      'Use -이/가 with 있어요 / 없어요 (to exist / not exist) and adjectives like 좋아요 / 맛있어요.',
    ],
    examples: [
      { ko: '저는 학생이에요.', en: 'As for me, I am a student.', highlight: '저는' },
      { ko: '시간이 있어요.', en: 'I have time (time exists).', highlight: '시간이' },
    ],
  },
  {
    id: 'gr04',
    title: 'Object Marker',
    patternKo: '-을 / -를',
    unlockAtWords: 6,
    summary: 'Attach -을 or -를 to the noun that receives an action verb.',
    points: [
      'After a final consonant (batchim): use -을 (책을, 빵을, 물을).',
      'After a vowel: use -를 (커피를, 영화를, 한국어를).',
      'In casual speech Koreans sometimes drop it when context is clear, though keeping it builds precision.',
    ],
    examples: [
      { ko: '밤에 책을 읽어요.', en: 'I read a book at night.', highlight: '책을' },
      { ko: '주말에 영화를 봐요.', en: 'I watch a movie on the weekend.', highlight: '영화를' },
    ],
  },
  {
    id: 'gr05',
    title: 'Place & Time Markers',
    patternKo: '-에 vs -에서',
    unlockAtWords: 10,
    summary: 'Use -에 for time and destinations, and -에서 for where an action happens.',
    points: [
      '-에 marks a destination (집에 가요), static location (집에 있어요), or clock/day time (일곱 시에).',
      '-에서 marks the place where you do an activity (카페에서 읽어요, 식당에서 먹어요).',
      'Time words like 오늘, 어제, 내일, 지금 do NOT take -에.',
    ],
    examples: [
      { ko: '내일 공원에 가요.', en: 'I am going to the park tomorrow.', highlight: '공원에' },
      { ko: '카페에서 친구를 만나요.', en: 'I meet a friend at the cafe.', highlight: '카페에서' },
    ],
  },
  {
    id: 'gr06',
    title: 'Hangul Sound Linking & Shifts',
    patternKo: '연음 · 비음화 · ㅎ 탈락',
    unlockAtWords: 14,
    summary: 'Spoken Korean glides consonants smoothly instead of pausing at every block.',
    points: [
      'Liaison (연음): a final consonant slides into an empty ㅇ on the next syllable (먹어요 → 머거요, 한국어 → 한구거).',
      'Nasalization: ㅂ before ㄴ sounds like ㅁ (감사합니다 → 감사함니다).',
      'Silent ㅎ: ㅎ fades softly before a vowel (좋아요 → 조아요, 많이 → 마니).',
    ],
    examples: [
      { ko: '한국어를 많이 공부해요.', en: 'I study Korean a lot.', highlight: '한국어를' },
      { ko: '오늘 날씨가 좋아요.', en: 'The weather is nice today.', highlight: '좋아요' },
    ],
  },
  {
    id: 'gr07',
    title: 'Saying "Is / Am / Are"',
    patternKo: '-이에요 / -예요',
    unlockAtWords: 18,
    summary: 'Korean attaches the polite copula directly to the noun with no space.',
    points: [
      'After a final consonant (batchim): add -이에요 (책이에요, 학생이에요).',
      'After a vowel: add -예요 (친구예요, 카페예요, 사과예요).',
      'In questions, keep the same spelling and simply raise your voice at the end (뭐예요?).',
    ],
    examples: [
      { ko: '이것은 제 책이에요.', en: 'This is my book.', highlight: '책이에요' },
      { ko: '저 사람은 제 친구예요.', en: 'That person is my friend.', highlight: '친구예요' },
    ],
  },
  {
    id: 'gr08',
    title: 'Polite Past Tense',
    patternKo: '-았어요 / -었어요 / 했어요',
    unlockAtWords: 24,
    summary: 'Swap the final -요 of the present polite form for -ㅆ어요.',
    points: [
      'Take present polite (먹어요, 봐요, 공부해요), drop -요, attach batchim ㅆ + 어요.',
      '먹어요 → 먹었어요, 가요 → 갔어요, 마셔요 → 마셨어요, 공부해요 → 공부했어요.',
      'Pair it with 어제 (yesterday) to start telling simple stories about your day.',
    ],
    examples: [
      { ko: '어제 시장에서 과일을 샀어요.', en: 'I bought fruit at the market yesterday.', highlight: '샀어요' },
      { ko: '어제 일찍 잤어요.', en: 'I went to bed early yesterday.', highlight: '잤어요' },
    ],
  },
  {
    id: 'gr09',
    title: 'Polite Requests',
    patternKo: '-(으)세요 · 주세요',
    unlockAtWords: 30,
    summary: 'Ask politely for actions or items in restaurants, cafes, and everyday life.',
    points: [
      'Noun + 주세요 means "Please give me [noun]" (물 주세요, 커피 하나 주세요).',
      'Verb stem + -세요 (vowel/ㄹ) or -으세요 (batchim) makes a polite request (여기에 앉으세요, 먼저 가세요).',
      'Verb (-아/어) + 주세요 asks someone to do something for you (천천히 말해 주세요).',
    ],
    examples: [
      { ko: '물 한 잔 주세요.', en: 'Please give me one glass of water.', highlight: '주세요' },
      { ko: '천천히 말해 주세요.', en: 'Please speak slowly.', highlight: '말해 주세요' },
    ],
  },
  {
    id: 'gr10',
    title: 'Two Korean Number Systems',
    patternKo: '하나/둘/셋 vs 일/이/삼',
    unlockAtWords: 38,
    summary: 'Korean uses Native numbers for counting & hours, and Sino-Korean for minutes, dates & money.',
    points: [
      'Native Korean (하나, 둘, 셋, 넷…): counters (개, 명, 번) and hours (세 시). Before counters they shorten to 한, 두, 세, 네.',
      'Sino-Korean (일, 이, 삼, 백, 천, 만): money (천 원), minutes (오 분), dates (일 월 일 일), floors (이 층).',
      'Telling time mixes both: 세 시 오 분 (3:05).',
    ],
    examples: [
      { ko: '빵 두 개 주세요.', en: 'Please give me two breads.', highlight: '두 개' },
      { ko: '오 분만 기다려 주세요.', en: 'Please wait just five minutes.', highlight: '오 분' },
    ],
  },
  {
    id: 'gr11',
    title: 'Common Irregular Verbs & Adjectives',
    patternKo: 'ㅂ · ㄷ · 르 · ㅡ',
    unlockAtWords: 46,
    summary: 'Four small sound-change families explain almost every beginner irregular.',
    points: [
      'ㅂ irregular: ㅂ drops and becomes 우 + 어요 → 워요 (춥다 → 추워요, 쉽다 → 쉬워요, 어렵다 → 어려워요).',
      'ㄷ irregular: ㄷ turns into ㄹ before a vowel (듣다 → 들어요).',
      '르 irregular: 르 adds ㄹ to the previous block + 라/러요 (모르다 → 몰라요, 빠르다 → 빨라요).',
      'ㅡ drop: drop ㅡ and check the vowel before it (크다 → 커요, 바쁘다 → 바빠요).',
    ],
    examples: [
      { ko: '오늘 날씨가 정말 추워요.', en: 'The weather is really cold today.', highlight: '추워요' },
      { ko: '지하철이 아주 빨라요.', en: 'The subway is very fast.', highlight: '빨라요' },
    ],
  },
  {
    id: 'gr12',
    title: 'Desires & Ongoing Actions',
    patternKo: '-고 싶어요 · -고 있어요',
    unlockAtWords: 55,
    summary: 'Two simple patterns that attach straight to the dictionary verb stem (no irregular changes!).',
    points: [
      'Verb stem + -고 싶어요 = "want to [verb]" (가고 싶어요, 먹고 싶어요, 배우고 싶어요).',
      'Verb stem + -고 있어요 = "am [verb]ing right now" (읽고 있어요, 가고 있어요).',
      'Attach straight to -다 stripped stem — even for ㅂ, ㄷ, or 르 verbs!',
    ],
    examples: [
      { ko: '여름에 바다에 가고 싶어요.', en: 'I want to go to the sea in summer.', highlight: '가고 싶어요' },
      { ko: '재미있는 책을 읽고 있어요.', en: 'I am reading an interesting book.', highlight: '읽고 있어요' },
    ],
  },
];
