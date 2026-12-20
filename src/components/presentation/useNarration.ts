import { useCallback, useEffect, useRef, useState } from 'react';

export type NarrationStatus = 'loading' | 'ready' | 'blocked' | 'unavailable';

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

// Only on-device voices: cloud voices send the narration text to a third-party server.
function pickLocalVoice(): SpeechSynthesisVoice | null {
  const local = (synth?.getVoices() ?? []).filter((v) => v.localService && v.lang.toLowerCase().startsWith('en'));
  return local.find((v) => v.lang === 'en-US') ?? local.find((v) => v.lang === 'en-GB') ?? local[0] ?? null;
}

function useLocalVoice() {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(() => pickLocalVoice());
  const [searched, setSearched] = useState(!synth);

  useEffect(() => {
    if (!synth) return;
    const update = () => setVoice(pickLocalVoice());
    synth.addEventListener('voiceschanged', update);
    const timer = setTimeout(() => {
      update();
      setSearched(true);
    }, 1500);
    return () => {
      synth.removeEventListener('voiceschanged', update);
      clearTimeout(timer);
    };
  }, []);

  return { voice, searched };
}

export function useNarration({ scripts, index, playing, enabled }: { scripts: string[]; index: number; playing: boolean; enabled: boolean }) {
  const { voice, searched } = useLocalVoice();
  const [blocked, setBlocked] = useState(false);
  const pending = useRef<number | null>(null);

  const speak = useCallback(
    (scene: number) => {
      if (!synth || !voice) return;
      synth.cancel();
      synth.resume();
      const u = new SpeechSynthesisUtterance(scripts[scene]);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 1;
      u.onerror = (e) => {
        if (e.error !== 'not-allowed') return;
        pending.current = scene;
        setBlocked(true);
      };
      synth.speak(u);
    },
    [scripts, voice],
  );

  useEffect(() => {
    synth?.cancel();
    pending.current = enabled && voice ? index : null;
  }, [index, enabled, voice]);

  useEffect(() => {
    if (!synth) return;
    if (!playing) {
      synth.pause();
      return;
    }
    if (blocked) return;
    if (pending.current !== null) {
      const scene = pending.current;
      pending.current = null;
      speak(scene);
    } else {
      synth.resume();
    }
  }, [playing, index, enabled, voice, blocked, speak]);

  useEffect(() => {
    if (!blocked) return;
    const unlock = () => {
      setBlocked(false);
      if (pending.current !== null && playing) {
        const scene = pending.current;
        pending.current = null;
        speak(scene);
      }
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [blocked, playing, speak]);

  useEffect(() => () => synth?.cancel(), []);

  const status: NarrationStatus = voice ? (blocked ? 'blocked' : 'ready') : searched ? 'unavailable' : 'loading';
  return { status, voiceName: voice?.name ?? null };
}
