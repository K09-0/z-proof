import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { ChevronLeft, ChevronRight, Circle, Maximize, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useDemoData } from '@/components/presentation/demoData';
import { AddressScene, AuditScene, CertificateScene, InvoiceScene, VerifyScene } from '@/components/presentation/scenesDemo';
import { OutroScene, ProblemScene, SolutionScene, TechScene, TitleScene } from '@/components/presentation/scenesStory';
import type { SceneProps } from '@/components/presentation/stage';
import { useTabRecorder } from '@/components/presentation/useTabRecorder';

const W = 1920;
const H = 1080;

const SCENES: { id: string; duration: number; Scene: ComponentType<SceneProps> }[] = [
  { id: 'Title', duration: 6500, Scene: TitleScene },
  { id: 'Problem', duration: 9000, Scene: ProblemScene },
  { id: 'Solution', duration: 8500, Scene: SolutionScene },
  { id: 'Address', duration: 10000, Scene: AddressScene },
  { id: 'Invoice', duration: 10000, Scene: InvoiceScene },
  { id: 'Verify', duration: 8500, Scene: VerifyScene },
  { id: 'Audit', duration: 10500, Scene: AuditScene },
  { id: 'Certificate', duration: 10000, Scene: CertificateScene },
  { id: 'Tech', duration: 9000, Scene: TechScene },
  { id: 'Outro', duration: 9000, Scene: OutroScene },
];

const LAST = SCENES.length - 1;

function useStageScale() {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return scale;
}

export function Presentation({ startScene = 0, onExit }: { startScene?: number; onExit: () => void }) {
  const { demo, certificate, certError } = useDemoData();
  const scale = useStageScale();
  const recorder = useTabRecorder('z-proof-presentation');
  const [pos, setPos] = useState({ index: Math.max(0, Math.min(LAST, startScene)), t: 0 });
  const [playing, setPlaying] = useState(true);
  const [idle, setIdle] = useState(false);
  const stopTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), 2500);
    };
    wake();
    window.addEventListener('pointermove', wake);
    window.addEventListener('keydown', wake);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', wake);
      window.removeEventListener('keydown', wake);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      setPos((p) => {
        const t = p.t + dt;
        if (t < SCENES[p.index].duration) return { index: p.index, t };
        return p.index < LAST ? { index: p.index + 1, t: 0 } : { index: p.index, t: SCENES[p.index].duration };
      });
    }, 1000 / 30);
    return () => clearInterval(timer);
  }, [playing]);

  const finished = pos.index === LAST && pos.t >= SCENES[LAST].duration;
  const { recording, stop } = recorder;

  useEffect(() => {
    if (!finished) return;
    setPlaying(false);
    if (recording) stopTimer.current = setTimeout(stop, 600);
  }, [finished, recording, stop]);

  useEffect(() => () => clearTimeout(stopTimer.current), []);

  const go = useCallback((index: number) => setPos({ index: Math.max(0, Math.min(LAST, index)), t: 0 }), []);

  const togglePlay = useCallback(() => {
    if (finished) {
      go(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  }, [finished, go]);

  const record = async () => {
    setPlaying(false);
    if (!(await recorder.start())) return;
    go(0);
    setTimeout(() => setPlaying(true), 700);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (recording) stop();
        else onExit();
      }
      if (recording) return;
      if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
      if (e.key === 'ArrowRight') go(pos.index + 1);
      if (e.key === 'ArrowLeft') go(pos.index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [recording, stop, onExit, togglePlay, go, pos.index]);

  const { Scene, duration } = SCENES[pos.index];
  const progress = Math.min(1, pos.t / duration);

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-ink text-paper ${recording || (idle && playing) ? 'cursor-none' : ''}`}>
      <div className="relative shrink-0 overflow-hidden" style={{ width: W * scale, height: H * scale }}>
        <div className="absolute left-0 top-0 origin-top-left bg-ink" style={{ width: W, height: H, transform: `scale(${scale})` }}>
          <div className="absolute inset-x-0 top-0 grid h-[6px]" style={{ gridTemplateColumns: `repeat(${SCENES.length}, 1fr)` }}>
            {SCENES.map((s, i) => (
              <div key={s.id} className="border-r-2 border-ink bg-paper/15">
                <div className="h-full bg-signal" style={{ width: `${i < pos.index ? 100 : i === pos.index ? progress * 100 : 0}%` }} />
              </div>
            ))}
          </div>
          <div className="absolute inset-0 px-[112px] pb-[124px] pt-[96px]">
            <Scene key={pos.index} t={pos.t} demo={demo} certificate={certificate} certError={certError} />
          </div>
          <div className="absolute inset-x-[112px] bottom-[48px] flex items-center justify-between border-t border-paper/20 pt-5 font-mono text-[18px] uppercase tracking-[0.2em] text-paper/50">
            <span>
              Z-PROOF <span className="text-signal">//</span> ZIP-321
            </span>
            <span>100% client-side · zero telemetry</span>
            <span className="text-paper">
              {String(pos.index + 1).padStart(2, '0')} <span className="text-paper/40">/ {String(SCENES.length).padStart(2, '0')}</span>
            </span>
          </div>
        </div>
      </div>

      {!recording && (
        <Controls
          visible={!idle || !playing || finished}
          playing={playing && !finished}
          index={pos.index}
          error={recorder.error}
          onPlay={togglePlay}
          onGo={go}
          onRestart={() => {
            go(0);
            setPlaying(true);
          }}
          onRecord={record}
          onExit={onExit}
        />
      )}
    </div>
  );
}

interface ControlsProps {
  visible: boolean;
  playing: boolean;
  index: number;
  error: string | null;
  onPlay: () => void;
  onGo: (index: number) => void;
  onRestart: () => void;
  onRecord: () => void;
  onExit: () => void;
}

function Controls({ visible, playing, index, error, onPlay, onGo, onRestart, onRecord, onExit }: ControlsProps) {
  const btn = 'flex h-11 items-center justify-center gap-2 border-l border-paper/30 px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-paper hover:text-ink';
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <div className={`absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-3 pb-3 transition-opacity duration-300 focus-within:opacity-100 ${visible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
      {error && <p className="border border-signal bg-ink px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-signal">{error}</p>}
      <div className="flex max-w-full flex-wrap items-stretch justify-center border border-paper/30 bg-ink">
        <button type="button" onClick={() => onGo(index - 1)} disabled={index === 0} aria-label="Previous scene" className={`${btn} border-l-0 disabled:opacity-30`}>
          <ChevronLeft size={16} />
        </button>
        <button type="button" onClick={onPlay} aria-label={playing ? 'Pause' : 'Play'} className={btn}>
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <button type="button" onClick={() => onGo(index + 1)} disabled={index === LAST} aria-label="Next scene" className={`${btn} disabled:opacity-30`}>
          <ChevronRight size={16} />
        </button>
        <div className="hidden items-center gap-1 border-l border-paper/30 px-4 sm:flex">
          {SCENES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onGo(i)}
              aria-label={`Scene ${i + 1}: ${s.id}`}
              className={`h-2.5 w-5 transition-colors ${i === index ? 'bg-signal' : 'bg-paper/25 hover:bg-paper/60'}`}
            />
          ))}
        </div>
        <button type="button" onClick={onRestart} aria-label="Restart" className={btn}>
          <RotateCcw size={14} />
        </button>
        <button type="button" onClick={fullscreen} aria-label="Fullscreen" className={btn}>
          <Maximize size={14} />
        </button>
        <button type="button" onClick={onRecord} className={`${btn} bg-signal text-paper`}>
          <Circle size={12} fill="currentColor" /> Record video
        </button>
        <button type="button" onClick={onExit} aria-label="Exit presentation" className={btn}>
          <X size={16} />
        </button>
      </div>
      <p className="hidden font-mono text-[10px] uppercase tracking-widest text-paper/50 sm:block">
        Space play / pause · ← → scenes · Esc exit · Record: choose “This tab”, playback restarts and the file downloads at the end
      </p>
    </div>
  );
}
