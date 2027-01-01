import type { VocabCard } from '../types';
import { BUILT_IN_VOCAB } from './vocab';
import { LEVEL1_VOCAB_A } from './vocabLevel1A';
import { LEVEL1_VOCAB_B } from './vocabLevel1B';

export const LEVEL1_VOCAB: VocabCard[] = [...LEVEL1_VOCAB_A, ...LEVEL1_VOCAB_B];

export const ALL_BUILT_IN_VOCAB: VocabCard[] = [...BUILT_IN_VOCAB, ...LEVEL1_VOCAB];
