import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { motionTokens } from '../../ui/tokens';
import { useAppStore } from '../../store/useAppStore';
import { greetingOfVisit, useWelcome } from './welcome';

/** Classes shared with the header title of the main view, so that the greeting lands on it exactly. */
export const GREETING_TITLE_CLASS = 'text-[1.75rem] font-semibold leading-tight tracking-[-0.03em] text-brand sm:text-display';

// Timeline of Paulin's document, in seconds.
const WORDS_START = 0.4;
const WORDS_END = 1.4;
const WORD_DURATION = 0.55;
const SUBTITLE_START = 1.4;
const GLIDE_START = 2.2;
const END = 3;
const REDUCED_HOLD = 1.2;
const REDUCED_FADE = 0.3;
const SKIP_FADE = 0.2;
const ease = motionTokens.easeOut;

type Phase = 'words' | 'glide' | 'leave';
type Glide = { x: number; y: number };

/**
 * « Bonjour Paulin » (V3): the only staged animation of the site, once per opening, 3 s at most.
 * 0–0.4 s plain background; 0.4–1.4 s the greeting appears word by word (slight rise, blur that clears);
 * 1.4–2.2 s the sub-sentence, smaller and grey; 2.2–3 s the greeting shrinks and glides to its place in the
 * header (FLIP) while the dashboard shows through. A click or a key skips it; with « reduce motion », the
 * greeting simply fades out in 300 ms.
 */
export function WelcomeScreen() {
  const deadlines = useAppStore((s) => s.deadlines);
  const finish = useWelcome((s) => s.finish);
  const reduce = useReducedMotion() === true;
  const [greeting] = useState(() => greetingOfVisit(deadlines));
  const [phase, setPhase] = useState<Phase>('words');
  const [startScale, setStartScale] = useState(1);
  const [glide, setGlide] = useState<Glide | null>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  // Bigger than the header title, but always within the screen width.
  useLayoutEffect(() => {
    const width = titleRef.current?.offsetWidth ?? 0;
    const wanted = window.innerWidth >= 640 ? 1.6 : 1.3;
    if (width > 0) setStartScale(Math.max(1, Math.min(wanted, (window.innerWidth - 40) / width)));
  }, []);

  useEffect(() => {
    const later = (seconds: number, run: () => void) => timers.current.push(window.setTimeout(run, seconds * 1000));
    if (reduce) {
      later(REDUCED_HOLD, () => setPhase('leave'));
      later(REDUCED_HOLD + REDUCED_FADE, finish);
    } else {
      later(GLIDE_START, () => {
        const target = document.querySelector('[data-greeting-target]')?.getBoundingClientRect();
        const title = titleRef.current?.getBoundingClientRect();
        if (target && title && target.width > 0) {
          setGlide({
            x: target.left + target.width / 2 - (title.left + title.width / 2),
            y: target.top + target.height / 2 - (title.top + title.height / 2),
          });
        }
        setPhase('glide');
      });
      later(END, finish);
    }
    // Safety net: whatever happens, the site is never stuck behind the welcome screen.
    later(END + 1, finish);
    const skip = () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [window.setTimeout(finish, SKIP_FADE * 1000)];
      setPhase('leave');
    };
    window.addEventListener('keydown', skip);
    window.addEventListener('pointerdown', skip);
    const pending = timers;
    return () => {
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
      pending.current.forEach((id) => window.clearTimeout(id));
    };
  }, [finish, reduce]);

  const words = greeting.title.split(' ');
  const step = words.length > 1 ? (WORDS_END - WORD_DURATION - WORDS_START) / (words.length - 1) : 0;
  const leaving = phase === 'leave';
  const gliding = phase === 'glide';
  const fade = leaving ? (reduce ? REDUCED_FADE : SKIP_FADE) : END - GLIDE_START;

  return (
    <motion.div
      className="fixed inset-0 z-[70] flex cursor-default flex-col items-center justify-center px-5 pb-[8vh]"
      data-testid="welcome-screen"
      aria-hidden="true"
      initial={reduce ? { opacity: 0 } : false}
      animate={{ opacity: leaving || (gliding && !glide) ? 0 : 1 }}
      transition={{ duration: reduce && !leaving ? REDUCED_FADE : fade, ease }}
    >
      {/* The paper: it fades while the greeting glides, so the dashboard shows through. */}
      <motion.div
        className="absolute inset-0 bg-background"
        initial={false}
        animate={{ opacity: gliding ? 0 : 1 }}
        transition={{ duration: END - GLIDE_START, ease }}
      />
      <motion.div
        ref={titleRef}
        className={`relative whitespace-nowrap ${GREETING_TITLE_CLASS}`}
        initial={false}
        animate={gliding && glide ? { x: glide.x, y: glide.y, scale: 1 } : { x: 0, y: 0, scale: startScale }}
        transition={gliding ? { duration: END - GLIDE_START, ease } : { duration: 0 }}
      >
        {words.map((word, index) => (
          <span key={index}>
            {index > 0 && ' '}
            <motion.span
              className="inline-block"
              initial={reduce ? false : { opacity: 0, y: 14, filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: WORD_DURATION, ease, delay: WORDS_START + index * step }}
            >
              {word}
            </motion.span>
          </span>
        ))}
      </motion.div>
      <motion.p
        className="relative mt-5 max-w-md text-center text-base text-muted sm:text-lg"
        initial={reduce ? false : { opacity: 0, y: 6 }}
        animate={gliding ? { opacity: 0, y: 0 } : { opacity: 1, y: 0 }}
        transition={gliding ? { duration: 0.3, ease } : { duration: 0.5, ease, delay: SUBTITLE_START }}
      >
        {greeting.subtitle}
      </motion.p>
    </motion.div>
  );
}
