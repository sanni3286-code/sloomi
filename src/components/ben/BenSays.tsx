import { useEffect, useState } from 'react';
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
      <button
        type="button"
        onClick={() => hasMore && setIndex((i) => i + 1)}
        className="ben-bubble relative flex-1 text-left mb-6 rounded-2xl rounded-bl-[4px] bg-white border-2 border-[#303832] px-3.5 py-2.5 text-[15px] leading-snug text-[#303832]"
        aria-live="polite"
        key={text}
      >
        {text}
        {messages.length > 1 && (
          <span className="flex items-center gap-1 mt-1.5" aria-hidden>
            {messages.map((_, i) => (
              <span key={i} className="block h-1.5 w-1.5 rounded-full" style={{ background: i === index ? '#303832' : '#CFC9BF' }} />
            ))}
            {hasMore && <span className="ml-auto text-[12px] text-[#8A867E]">weiter ›</span>}
          </span>
        )}
      </button>
    </div>
  );
}
