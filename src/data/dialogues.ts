import type { QuickQuestion, WritingTarget } from '../types';

export interface DialogueLine {
  speaker: 'A' | 'B';
  ko: string;
  en: string;
}

export interface MiniDialogue {
  id: string;
  titleEn: string;
  titleKo: string;
  situation: string;
  lines: DialogueLine[];
  quiz: QuickQuestion;
  writingTarget: WritingTarget;
}

export const MINI_DIALOGUES: MiniDialogue[] = [
  {
    id: 'dlg01',
    titleEn: 'First Hello',
    titleKo: '첫 인사',
    situation: 'Greeting someone you meet for the first time.',
    lines: [
      { speaker: 'A', ko: '안녕하세요! 반갑습니다.', en: 'Hello! Nice to meet you.' },
      { speaker: 'B', ko: '안녕하세요. 요즘 잘 지내요?', en: 'Hello. Have you been doing well lately?' },
      { speaker: 'A', ko: '네, 잘 지내요. 감사합니다!', en: 'Yes, I am doing well. Thank you!' },
    ],
    quiz: {
      question: 'How is Speaker A doing lately?',
      options: ['Doing well', 'A little tired', 'Going home'],
      correctIndex: 0,
    },
    writingTarget: {
      id: 'dlg:dlg01',
      korean: '반갑습니다',
      english: 'Nice to meet you',
      partOfSpeech: 'phrase',
      exampleKo: '안녕하세요! 반갑습니다.',
      exampleEn: 'Hello! Nice to meet you.',
    },
  },
  {
    id: 'dlg02',
    titleEn: 'At the Cafe',
    titleKo: '카페에서',
    situation: 'Ordering coffee and water politely.',
    lines: [
      { speaker: 'A', ko: '어서 오세요!', en: 'Welcome!' },
      { speaker: 'B', ko: '저기요, 커피 하나 주세요.', en: 'Excuse me, please give me one coffee.' },
      { speaker: 'A', ko: '네, 물도 있어요.', en: 'Yes, there is water too.' },
      { speaker: 'B', ko: '감사합니다. 잘 먹겠습니다!', en: 'Thank you. Thank you for the meal!' },
    ],
    quiz: {
      question: 'What did Speaker B order?',
      options: ['Tea', 'One coffee', 'Bread'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'dlg:dlg02',
      korean: '커피 하나',
      english: 'One coffee',
      partOfSpeech: 'phrase',
      exampleKo: '저기요, 커피 하나 주세요.',
      exampleEn: 'Excuse me, please give me one coffee.',
    },
  },
  {
    id: 'dlg03',
    titleEn: 'Making Plans Today',
    titleKo: '오늘 약속',
    situation: 'Checking in with a friend about lunch.',
    lines: [
      { speaker: 'A', ko: '오늘 시간 있어요?', en: 'Do you have time today?' },
      { speaker: 'B', ko: '네, 있어요. 점심 같이 먹어요!', en: 'Yes, I do. Let us eat lunch together!' },
      { speaker: 'A', ko: '좋아요! 어디에 갈까요?', en: 'Sounds good! Where shall we go?' },
      { speaker: 'B', ko: '카페 옆 식당에 가요.', en: 'Let us go to the restaurant next to the cafe.' },
    ],
    quiz: {
      question: 'What do they decide to do together?',
      options: ['Study at the library', 'Eat lunch at a restaurant', 'Watch a movie'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'dlg:dlg03',
      korean: '같이 먹어요',
      english: 'Let us eat together',
      partOfSpeech: 'phrase',
      exampleKo: '점심 같이 먹어요!',
      exampleEn: 'Let us eat lunch together!',
    },
  },
  {
    id: 'dlg04',
    titleEn: 'Finding the Restroom',
    titleKo: '화장실 어디예요?',
    situation: 'Asking for directions quickly.',
    lines: [
      { speaker: 'A', ko: '실례합니다, 화장실이 어디예요?', en: 'Excuse me, where is the restroom?' },
      { speaker: 'B', ko: '저기에 있어요. 오른쪽으로 가세요.', en: 'It is over there. Please go to the right.' },
      { speaker: 'A', ko: '네, 알겠습니다. 감사합니다!', en: 'Yes, got it. Thank you!' },
    ],
    quiz: {
      question: 'Which direction should Speaker A go?',
      options: ['Left', 'Right', 'Upstairs'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'dlg:dlg04',
      korean: '어디예요',
      english: 'Where is it? (polite)',
      partOfSpeech: 'phrase',
      exampleKo: '실례합니다, 화장실이 어디예요?',
      exampleEn: 'Excuse me, where is the restroom?',
    },
  },
  {
    id: 'dlg05',
    titleEn: 'Checking the Price',
    titleKo: '얼마예요?',
    situation: 'Buying apples at a local market.',
    lines: [
      { speaker: 'A', ko: '이 사과는 얼마예요?', en: 'How much is this apple?' },
      { speaker: 'B', ko: '천 원이에요. 아주 맛있어요.', en: 'It is one thousand won. It is very delicious.' },
      { speaker: 'A', ko: '그럼 사과 두 개 주세요.', en: 'Then please give me two apples.' },
      { speaker: 'B', ko: '네, 여기 있어요.', en: 'Yes, here you go.' },
    ],
    quiz: {
      question: 'How many apples does Speaker A buy?',
      options: ['One', 'Two', 'Three'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'dlg:dlg05',
      korean: '얼마예요',
      english: 'How much is it? (polite)',
      partOfSpeech: 'phrase',
      exampleKo: '이 사과는 얼마예요?',
      exampleEn: 'How much is this apple?',
    },
  },
  {
    id: 'dlg06',
    titleEn: 'Yesterday & Today',
    titleKo: '어제와 오늘',
    situation: 'Chatting about studying and the weather.',
    lines: [
      { speaker: 'A', ko: '어제 어디에 갔어요?', en: 'Where did you go yesterday?' },
      { speaker: 'B', ko: '도서관에서 한국어를 공부했어요.', en: 'I studied Korean at the library.' },
      { speaker: 'A', ko: '정말 좋아요! 오늘 날씨는 어때요?', en: 'That is really nice! How is the weather today?' },
      { speaker: 'B', ko: '오늘은 조금 추워요.', en: 'Today is a little cold.' },
    ],
    quiz: {
      question: 'What did Speaker B do at the library yesterday?',
      options: ['Met a doctor', 'Studied Korean', 'Bought bread'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'dlg:dlg06',
      korean: '공부했어요',
      english: 'Studied (polite past)',
      partOfSpeech: 'verb',
      exampleKo: '도서관에서 한국어를 공부했어요.',
      exampleEn: 'I studied Korean at the library.',
    },
  },
  {
    id: 'dlg07',
    titleEn: 'Talking About Family',
    titleKo: '가족 이야기',
    situation: 'Introducing a friend and older sibling.',
    lines: [
      { speaker: 'A', ko: '저 사람은 누구예요?', en: 'Who is that person over there?' },
      { speaker: 'B', ko: '제 언니예요. 회사에서 일해요.', en: 'That is my older sister. She works at a company.' },
      { speaker: 'A', ko: '아, 그렇군요! 아주 친절해 보여요.', en: 'Oh, I see! She looks very kind.' },
      { speaker: 'B', ko: '네, 가족이 다 친절해요.', en: 'Yes, my whole family is kind.' },
    ],
    quiz: {
      question: 'Who is the person over there?',
      options: ['Speaker B’s teacher', 'Speaker B’s older sister', 'Speaker B’s younger brother'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'dlg:dlg07',
      korean: '누구예요',
      english: 'Who is it? (polite)',
      partOfSpeech: 'phrase',
      exampleKo: '저 사람은 누구예요?',
      exampleEn: 'Who is that person over there?',
    },
  },
  {
    id: 'dlg08',
    titleEn: 'Taking the Subway',
    titleKo: '지하철 타기',
    situation: 'Meeting a friend on time across the city.',
    lines: [
      { speaker: 'A', ko: '지금 어디예요?', en: 'Where are you now?' },
      { speaker: 'B', ko: '지하철역에 있어요. 조금 늦었어요, 미안해요.', en: 'I am at the subway station. I am a little late, sorry.' },
      { speaker: 'A', ko: '괜찮아요. 지하철이 빨라요!', en: 'It is okay. The subway is fast!' },
      { speaker: 'B', ko: '오 분 안에 도착할게요.', en: 'I will arrive within five minutes.' },
    ],
    quiz: {
      question: 'When will Speaker B arrive?',
      options: ['In five minutes', 'Tomorrow', 'In one hour'],
      correctIndex: 0,
    },
    writingTarget: {
      id: 'dlg:dlg08',
      korean: '빨라요',
      english: 'It is fast (polite)',
      partOfSpeech: 'adjective',
      exampleKo: '지하철이 빨라요!',
      exampleEn: 'The subway is fast!',
    },
  },
  {
    id: 'dlg09',
    titleEn: 'Evening Dinner',
    titleKo: '저녁 식사',
    situation: 'Choosing what to eat after a busy day.',
    lines: [
      { speaker: 'A', ko: '오늘 하루도 수고했어요! 저녁에 뭐 먹을까요?', en: 'Good work today too! What shall we eat for dinner?' },
      { speaker: 'B', ko: '김치찌개 어때요? 아주 따뜻해요.', en: 'How about kimchi stew? It is very warm.' },
      { speaker: 'A', ko: '맛있어 보여요. 밥도 같이 먹어요.', en: 'It looks delicious. Let us eat rice with it too.' },
      { speaker: 'B', ko: '잘 먹겠습니다!', en: 'Thank you for the meal!' },
    ],
    quiz: {
      question: 'What warm dish does Speaker B suggest?',
      options: ['Bread', 'Kimchi stew', 'Cold noodles'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'dlg:dlg09',
      korean: '뭐 먹을까요',
      english: 'What shall we eat?',
      partOfSpeech: 'phrase',
      exampleKo: '저녁에 뭐 먹을까요?',
      exampleEn: 'What shall we eat for dinner?',
    },
  },
  {
    id: 'dlg10',
    titleEn: 'Weekend Plans',
    titleKo: '주말 계획',
    situation: 'Talking about a relaxing weekend ahead.',
    lines: [
      { speaker: 'A', ko: '주말에 무엇을 하고 싶어요?', en: 'What do you want to do on the weekend?' },
      { speaker: 'B', ko: '공원에서 산책하고 재미있는 책을 읽고 싶어요.', en: 'I want to take a walk in the park and read an interesting book.' },
      { speaker: 'A', ko: '저는 친구를 만나고 영화를 볼 거예요.', en: 'I am going to meet a friend and watch a movie.' },
      { speaker: 'B', ko: '주말 잘 보내세요!', en: 'Have a great weekend!' },
    ],
    quiz: {
      question: 'What does Speaker B want to read on the weekend?',
      options: ['A diary', 'An interesting book', 'Korean grammar notes'],
      correctIndex: 1,
    },
    writingTarget: {
      id: 'dlg:dlg10',
      korean: '읽고 싶어요',
      english: 'Want to read',
      partOfSpeech: 'phrase',
      exampleKo: '재미있는 책을 읽고 싶어요.',
      exampleEn: 'I want to read an interesting book.',
    },
  },
];
