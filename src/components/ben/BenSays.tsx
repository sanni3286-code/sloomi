import { useEffect, useRef, useState } from 'react';
import { publicUrl } from '../../lib/publicUrl';

interface BenSaysProps {
  /** Ein Gedanke pro Sprechblase — mehrere werden nacheinander gezeigt (Tippen = weiter). */
  messages: string[];
  /** Ben lächelt breit (z. B. wenn alles gut passt) */
  happy?: boolean;
}

const FRAMES = ['', 'blink', 'talk', 'talk2', 'happy'];
const src = (v: string) => publicUrl(`ben/${v ? `bust-${v}` : 'bust'}.svg`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Ben als Brustbild mit Sprechblase: Mund bewegt sich, solange er „spricht“, danach blinzelt er ab und zu. */
export function BenSays({ messages, happy = false }: BenSaysProps) {
  const [index, setIndex] = useState(0);
  const [frame, setFrame] = useState('');
  const startX = useRef<number | null>(null);
  const key = messages.join('|');

  useEffect(() => setIndex(0), [key]);

  const text = messages[Math.min(index, messages.length - 1)] ?? '';
  const hasMore = index < messages.length - 1;
  const rest = happy ? 'happy' : '';

  useEffect(() => {
    let alive = true;
    const run = async () => {
      if (!reduced()) {
        // „Sprechen“: Dauer grob nach Textlänge
        const talkMs = Math.min(2600, 500 + text.length * 22);
        const end = Date.now() + talkMs;
        let i = 0;
        while (alive && Date.now() < end) {
          setFrame(i % 3 === 0 ? 'talk' : i % 3 === 1 ? 'talk2' : rest);
          i++;
          await sleep(140);
        }
      }
      if (!alive) return;
      setFrame(rest);
      if (reduced()) return;
      while (alive) {
        await sleep(3000 + Math.random() * 3000);
        if (!alive) return;
        setFrame('blink');
        await sleep(150);
        if (alive) setFrame(rest);
      }
    };
    void run();
    return () => {
      alive = false;
    };
  }, [text, rest]);

  return (
    <div className="flex items-end gap-2">
      <div className="relative shrink-0" style={{ width: 112 }}>
        {FRAMES.map((v) => (
          <img
            key={v || 'base'}
            src={src(v)}
            alt={v ? '' : 'Ben'}
            aria-hidden={v ? true : undefined}
            draggable={false}
            style={{ width: '100%', height: 'auto', display: 'block', position: v ? 'absolute' : 'relative', inset: v ? 0 : undefined, opacity: frame === v ? 1 : 0 }}
          />
        ))}
      </div>
      <div
        className="ben-bubble relative flex-1 mb-6 rounded-2xl bg-white border-2 border-[#303832] px-3.5 py-2.5 text-[15px] leading-snug text-[#303832] select-none touch-pan-y"
        aria-live="polite"
        key={text}
        onPointerDown={(e) => {
          startX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          const dx = e.clientX - startX.current;
          startX.current = null;
          if (dx < -35 && hasMore) setIndex((i) => i + 1);
          else if (dx > 35 && index > 0) setIndex((i) => i - 1);
        }}
      >
        {/* Zipfel zu Ben: weiße Fläche deckt den Rand ab, nur die beiden Außenkanten sind gezeichnet */}
        <svg width="14" height="20" viewBox="0 0 14 20" className="absolute" style={{ left: -12, bottom: 12 }} aria-hidden>
          <path d="M14 1 L1 10 L14 19 Z" fill="#fff" />
          <path d="M13 1.5 L1.5 10 L13 18.5" fill="none" stroke="#303832" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        {text}
        {messages.length > 1 && (
          <span className="flex items-center gap-1.5 mt-2">
            {messages.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                className="block rounded-full transition-all"
                style={{ height: 6, width: i === index ? 16 : 6, background: i === index ? '#303832' : '#CFC9BF' }}
                aria-label={`Satz ${i + 1} von ${messages.length}`}
              />
            ))}
            {hasMore && <span className="ml-auto text-[11px] text-[#A8A39A]" aria-hidden>wischen ›</span>}
          </span>
        )}
      </div>
    </div>
  );
}
