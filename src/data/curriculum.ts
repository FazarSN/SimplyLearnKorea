import type { TopicId, VocabCard } from '../types';

export const SPIRAL_TOPIC_ROTATION: TopicId[] = [
  'greetings',
  'pronouns',
  'verbs',
  'food',
  'adjectives',
  'places',
  'time',
  'everyday',
  'numbers',
  'family',
];

export const STAGE2_SPIRAL_ROTATION: TopicId[] = [
  'verbs',
  'adjectives',
  'food',
  'places',
  'time',
  'health',
  'transport',
  'nature',
  'study',
  'hobbies',
  'expressions',
  'family',
  'everyday',
  'numbers',
];

function buildSpiralSequence(
  cards: VocabCard[],
  rotation: TopicId[] = SPIRAL_TOPIC_ROTATION,
): VocabCard[] {
  const buckets = new Map<TopicId, VocabCard[]>();
  for (const topic of rotation) {
    buckets.set(topic, []);
  }
  const extras: VocabCard[] = [];

  for (const card of cards) {
    const bucket = buckets.get(card.topic);
    if (bucket) {
      bucket.push(card);
    } else {
      extras.push(card);
    }
  }

  const ordered: VocabCard[] = [];
  let maxLen = 0;
  for (const bucket of buckets.values()) {
    if (bucket.length > maxLen) maxLen = bucket.length;
  }

  for (let i = 0; i < maxLen; i += 1) {
    for (const topic of rotation) {
      const card = buckets.get(topic)?.[i];
      if (card) ordered.push(card);
    }
  }

  return [...ordered, ...extras];
}

export function orderUnseenCards(
  unseenCards: VocabCard[],
  order: 'spiral' | 'topic',
  pinnedTopic: TopicId | null,
  rotation: TopicId[] = SPIRAL_TOPIC_ROTATION,
): VocabCard[] {
  const customCards = unseenCards.filter((c) => c.topic === 'custom' || c.isCustom);
  const builtInCards = unseenCards.filter((c) => !(c.topic === 'custom' || c.isCustom));
  const orderedBuiltIn =
    order === 'spiral' ? buildSpiralSequence(builtInCards, rotation) : [...builtInCards];

  if (pinnedTopic) {
    if (pinnedTopic === 'custom') {
      return [...customCards, ...orderedBuiltIn];
    }
    const pinnedBuiltIn = orderedBuiltIn.filter((c) => c.topic === pinnedTopic);
    const restBuiltIn = orderedBuiltIn.filter((c) => c.topic !== pinnedTopic);
    return [...pinnedBuiltIn, ...customCards, ...restBuiltIn];
  }

  return [...customCards, ...orderedBuiltIn];
}
