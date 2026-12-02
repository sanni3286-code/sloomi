import { useEffect, useState } from 'react';
import { publicUrl } from '../../lib/publicUrl';

export type BenPose = 'idle' | 'planning' | 'running' | 'paused' | 'completed' | 'routine';

interface BenProps {
  pose: BenPose;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
  /** Optionaler kurzer Spruch in einer Sprechblase über Ben. */
  say?: string | null;
  /** Meldet das aktuelle Einzelbild (z. B. damit die Arm-Ebene vor dem Timer mitwechselt). */
  onFrame?: (frame: string) => void;
}

const LABELS: Record<BenPose, string> = {
  idle: 'Ben döst auf dem Sofa',
  planning: 'Ben schreibt seine Liste',
  running: 'Ben schaut über den Timer',
  paused: 'Ben macht Pause mit einer Tasse',
  completed: 'Ben freut sich, alles erledigt',
  routine: 'Ben gießt eine Pflanze',
};

/** Varianten je Pose (Dateien public/ben/<pose>-<variante>.svg), '' = Grundbild. */
const VARIANTS: Record<BenPose, string[]> = {
  idle: ['', 'breath', 'nod'],
  planning: ['', 'write1', 'write2', 'scratch1', 'scratch2', 'blink', 'think', 'idea'],
  running: ['', 'blink', 'down', 'lean', 'lean-blink'],
  paused: ['', 'steam', 'lift', 'sip'],
  completed: ['', 'cheer'],
  routine: ['', 'drops', 'blink', 'rest'],
};

const src = (pose: BenPose, v: string) => publicUrl(`ben/${v ? `${pose}-${v}` : pose}.svg`);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Ben — die Figur aus den Kopf-trifft-Welt-Reels. Kleine, ruhige Bewegungen durch Bildwechsel
 * (blinzeln, nach unten schauen, mit dem Stift kratzen, Dampf). Bei „Bewegung reduzieren“ steht er still.
 * Rein begleitend, nie wichtiger als Aufgabe/Restzeit/Endzeit.
 */
export function Ben({ pose, size = 120, className = '', style, say, onFrame }: BenProps) {
  const [frame, setFrame] = useState('');
  useEffect(() => {
    onFrame?.(frame);
  }, [frame, onFrame]);

  useEffect(() => {
    setFrame('');
    if (prefersReducedMotion()) return;
    let alive = true;
    const show = async (v: string, ms: number) => {
      if (!alive) return;
      setFrame(v);
      await sleep(ms);
      if (alive) setFrame('');
    };
    const loop = async () => {
      let n = 0;
      while (alive) {
        n++;
        if (pose === 'running') {
          await sleep(rand(3500, 6000));
          if (n % 4 === 2) {
            // Kopf auf die Hand stützen, dabei einmal blinzeln
            setFrame('lean');
            await sleep(rand(2000, 3000));
            if (alive) setFrame('lean-blink');
            await sleep(150);
            if (alive) setFrame('lean');
            await sleep(rand(2000, 3000));
            if (alive) setFrame('');
            continue;
          }
          if (n % 4 === 0) {
            await show('down', rand(1400, 2200));
            await sleep(300);
          }
          await show('blink', 150);
        } else if (pose === 'planning') {
          // meistens schreibt er auf seiner Liste, zwischendurch überlegt er oder kratzt sich am Kopf
          const steps = Math.round(rand(6, 12));
          for (let i = 0; i < steps && alive; i++) {
            await show(i % 2 ? 'write2' : 'write1', rand(160, 260));
          }
          await sleep(rand(600, 1400));
          if (n % 4 === 1) {
            await show('think', rand(1400, 2000));
            await show('idea', 900);
          } else if (n % 4 === 3) {
            await show('scratch1', 300);
            for (let i = 0; i < 3 && alive; i++) {
              await show('scratch2', 160);
              await show('scratch1', 160);
            }
          } else {
            await show('blink', 150);
          }
        } else if (pose === 'paused') {
          // Dampf kräuselt sich, alle paar Sekunden ein Schluck Kaffee
          for (let i = 0; i < 3 && alive; i++) {
            await sleep(700);
            await show('steam', 700);
          }
          await show('lift', 280);
          await show('sip', rand(1200, 1700));
          await show('lift', 280);
        } else if (pose === 'routine') {
          // gießt in Ruhe, setzt ab, lächelt, gießt weiter
          for (let i = 0; i < 6 && alive; i++) {
            await show('drops', 300);
            await sleep(300);
          }
          await show('rest', rand(1800, 2600));
          await sleep(rand(800, 1500));
          await show('blink', 150);
        } else if (pose === 'idle') {
          // ruhiges Atmen, ab und zu nickt er weg
          await sleep(1400);
          await show(n % 5 === 0 ? 'nod' : 'breath', 1400);
        } else if (pose === 'completed') {
          // kurz jubeln, dann stehen bleiben
          if (n === 1) await sleep(1200);
          if (n > 4) return;
          await show('cheer', 260);
          await sleep(260);
        } else {
          return;
        }
      }
    };
    void loop();
    return () => {
      alive = false;
    };
  }, [pose]);

  return (
    <div className={`relative ${pose === 'completed' ? 'ben-hop' : ''} ${className}`} style={{ width: size, ...style }}>
      {VARIANTS[pose].map((v) => (
        <img
          key={v || 'base'}
          src={src(pose, v)}
          alt={v ? '' : LABELS[pose]}
          aria-hidden={v ? true : undefined}
          draggable={false}
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            position: v ? 'absolute' : 'relative',
            inset: v ? 0 : undefined,
            opacity: frame === v ? 1 : 0,
          }}
        />
      ))}
      {pose === 'idle' && (
        <div aria-hidden className="ben-zzz" style={{ position: 'absolute', left: '60%', top: '22%' }}>
          <span>z</span>
          <span>z</span>
          <span>z</span>
        </div>
      )}
      {say && (
        <div
          role="status"
          className="ben-say"
          style={{
            position: 'absolute',
            left: '62%',
            bottom: '86%',
            whiteSpace: 'nowrap',
          }}
        >
          {say}
        </div>
      )}
    </div>
  );
}
