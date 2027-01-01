export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakKorean(text: string, rate: number = 0.9): boolean {
  if (!isSpeechSupported()) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    utterance.rate = rate;
    utterance.pitch = 1;

    const voices = synth.getVoices();
    const koreanVoice = voices.find(
      (v) => v.lang.toLowerCase() === 'ko-kr' || v.lang.toLowerCase().startsWith('ko'),
    );
    if (koreanVoice) {
      utterance.voice = koreanVoice;
    }

    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function speakKoreanSlow(text: string): boolean {
  return speakKorean(text, 0.62);
}

/**
 * Play an array of Korean lines sequentially, calling onLineStart for each line.
 * Returns a cancel function to stop playback early.
 */
export function speakKoreanSequence(
  lines: string[],
  rate: number = 0.88,
  onLineStart?: (index: number) => void,
  onDone?: () => void,
): () => void {
  if (!isSpeechSupported() || lines.length === 0) {
    onDone?.();
    return () => {};
  }

  let cancelled = false;
  let timer: number | undefined;
  const synth = window.speechSynthesis;
  synth.cancel();

  const voices = synth.getVoices();
  const koreanVoice = voices.find(
    (v) => v.lang.toLowerCase() === 'ko-kr' || v.lang.toLowerCase().startsWith('ko'),
  );

  const playAt = (idx: number) => {
    if (cancelled || idx >= lines.length) {
      if (!cancelled) onDone?.();
      return;
    }
    onLineStart?.(idx);
    try {
      const utterance = new SpeechSynthesisUtterance(lines[idx]);
      utterance.lang = 'ko-KR';
      utterance.rate = rate;
      utterance.pitch = 1;
      if (koreanVoice) utterance.voice = koreanVoice;
      utterance.onend = () => {
        if (!cancelled) {
          timer = window.setTimeout(() => playAt(idx + 1), 380);
        }
      };
      utterance.onerror = () => {
        if (!cancelled) onDone?.();
      };
      synth.speak(utterance);
    } catch {
      if (!cancelled) onDone?.();
    }
  };

  playAt(0);

  return () => {
    cancelled = true;
    if (timer !== undefined) window.clearTimeout(timer);
    try {
      synth.cancel();
    } catch {
      // Ignore cancellation errors.
    }
  };
}
