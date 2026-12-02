import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Play, X } from 'lucide-react';
import { browseHash } from '../lib/hash';

const EASE = [0.16, 1, 0.3, 1];

/* Five stops on one long scroll. The car plate is the camera's subject: it
   drifts, tilts and settles as the page moves, and the photograph changes
   angle underneath the same frame, the way a turntable shot would. */

const SECTIONS = [
  {
    id: 'intro',
    kind: 'intro',
    label: 'Rolls-Royce',
    title: 'Silence,\nengineered.',
    body:
      'The Spectre is the first Rolls-Royce drawn as an electric car from the first line. Scroll to walk around it.',
    image: '/marques/rolls-1.avif',
    alt: 'A pale blue Rolls-Royce Spectre from the front three-quarter',
    focus: '58% 54%',
    zoom: 1.08,
    stat: 'Spectre · Goodwood, England',
  },
  {
    id: 'face',
    kind: 'chapter',
    index: '01',
    label: 'The face',
    title: 'The Pantheon, lit',
    body:
      'The grille is the oldest logo in the business — upright, polished, and now lit from within. At more than two metres wide it is read from across a hall before anything else is noticed.',
    image: '/marques/rolls-royce-3.avif',
    alt: 'A dark blue Rolls-Royce Spectre from the front',
    focus: '50% 58%',
    zoom: 1.24,
    stats: [
      ['Grille', 'Illuminated Pantheon'],
      ['Presence', '2.08 m wide'],
    ],
  },
  {
    id: 'line',
    kind: 'chapter',
    index: '02',
    label: 'The line',
    title: 'One unbroken arc',
    body:
      'From the A-pillar over the cabin and down to the tail, the roof is drawn as a single stroke. There is no seam to find because none was drawn: the surface is left to do the work.',
    image: '/marques/rolls-2.avif',
    alt: 'A pale blue Rolls-Royce Spectre in profile',
    focus: '50% 56%',
    zoom: 1.06,
    stats: [
      ['Drag', '0.25 Cd'],
      ['Length', '5,453 mm'],
    ],
  },
  {
    id: 'ride',
    kind: 'chapter',
    index: '03',
    label: 'The ride',
    title: 'The magic carpet, measured',
    body:
      'Planar suspension reads the road ahead and decouples each wheel from the body. The wheels move; the car does not. It is an expensive way to hide a bump, and the reason the cabin stays level at any speed.',
    image: '/marques/rolls-1.avif',
    alt: 'A pale blue Rolls-Royce Spectre from the front three-quarter',
    focus: '64% 62%',
    zoom: 1.14,
    stats: [
      ['Power', '577 hp'],
      ['0–62', '4.5 s'],
      ['Range', '530 km'],
    ],
  },
  {
    id: 'outro',
    kind: 'outro',
    label: 'The verdict',
    title: 'Nothing\nhurries.',
    body:
      'A Rolls-Royce does not ask to be driven quickly. It asks to be understood — a body that keeps its calm, a cabin built from one idea, and a grille you can see coming.',
    image: '/marques/rolls-royce-3.avif',
    alt: 'A dark blue Rolls-Royce Spectre from the front',
    focus: '50% 58%',
    zoom: 1.24,
    stat: 'The end of the film',
  },
];

const TOTAL = SECTIONS.length;

/* One photograph per stop; the two neighbours cross-dissolve so the car seems
   to turn under a fixed camera rather than cut between pictures. */
function SceneImage({ section, index, progress }) {
  const opacity = useTransform(progress, (value) => {
    const position = value * (TOTAL - 1);
    return Math.max(0, 1 - Math.abs(position - index));
  });

  return (
    <motion.div style={{ opacity }} className="absolute inset-0">
      <img
        src={section.image}
        alt={section.alt}
        loading={index <= 1 ? 'eager' : 'lazy'}
        decoding="async"
        style={{ objectPosition: section.focus, transform: `scale(${section.zoom ?? 1})` }}
        className="rrf-photo h-full w-full object-cover"
      />
    </motion.div>
  );
}

function Title({ text }) {
  return (
    <span className="block">
      {text.split('\n').map((line, index) => (
        <span key={index} className="block overflow-hidden pb-[0.06em]">
          <motion.span
            className="block"
            initial={{ y: '108%' }}
            animate={{ y: '0%' }}
            exit={{ y: '-108%' }}
            transition={{ duration: 0.85, ease: EASE, delay: 0.06 + index * 0.06 }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/* The film only mounts while it is open: the scroll hook needs its container
   and track to exist on that first render, or it never starts measuring. */
export default function RollsScrollFilm({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return <FilmStage onClose={onClose} />;
}

function FilmStage({ onClose }) {
  const scrollRef = useRef(null);
  const trackRef = useRef(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);

  const { scrollYProgress } = useScroll({
    container: scrollRef,
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  const smooth = useSpring(scrollYProgress, { stiffness: 130, damping: 30, mass: 0.4 });

  const rotateY = useTransform(smooth, [0, 1], [-13, 13]);
  const rotateX = useTransform(smooth, [0, 1], [6, -5]);
  const plateScale = useTransform(smooth, [0, 1], [1.07, 0.99]);
  const plateZ = useTransform(smooth, [0, 1], [60, -40]);
  const plateX = useTransform(smooth, [0, 1], ['-0.9%', '0.9%']);
  const wordX = useTransform(smooth, [0, 1], ['7%', '-9%']);
  const wordZ = useTransform(smooth, [0, 1], [-260, -120]);
  const percentage = useTransform(smooth, (value) =>
    String(Math.round(value * 100)).padStart(2, '0'),
  );

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    const next = Math.min(TOTAL - 1, Math.max(0, Math.round(value * (TOTAL - 1))));
    setActive((current) => (current === next ? current : next));
  });

  useEffect(() => {
    SECTIONS.forEach((section) => {
      const img = new Image();
      img.src = section.image;
    });
  }, []);

  const goto = useCallback((index) => {
    const scroll = scrollRef.current;
    const track = trackRef.current;
    if (!scroll || !track) return;
    const distance = track.offsetHeight - scroll.clientHeight;
    scroll.scrollTo({ top: (index / (TOTAL - 1)) * distance, behavior: 'smooth' });
  }, []);

  const section = SECTIONS[active];
  const progressScale = scrollYProgress;
  const plateStyle = reduced
    ? {}
    : { rotateY, rotateX, scale: plateScale, z: plateZ, x: plateX };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="rrf-root fixed inset-0 z-[90]"
      role="dialog"
      aria-modal="true"
      aria-label="Rolls-Royce Spectre scroll film"
    >
      <div
        ref={scrollRef}
        className="rrf-scroll absolute inset-0 overflow-y-auto overflow-x-hidden"
      >
        <div ref={trackRef} style={{ height: `${TOTAL * 100}svh` }}>
          <div className="sticky top-0 h-[100svh] overflow-hidden">
            {/* Ground: a deep room with one warm light pooled behind the car. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(78%_62%_at_50%_42%,#1a222c_0%,#0b0e12_46%,#040506_100%)]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-[#040506] via-[#040506]/70 to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[26%] bg-gradient-to-b from-[#040506] via-[#040506]/55 to-transparent"
            />
            <div aria-hidden="true" className="rrf-grid absolute inset-0" />

            {/* The camera rig: three depth planes on one perspective stage. */}
            <div className="rrf-stage absolute inset-0 flex items-center justify-center px-5 pt-[62px] pb-[38svh] sm:px-8 sm:pt-[72px] sm:pb-[40svh]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <motion.span
                  style={reduced ? undefined : { x: wordX, z: wordZ }}
                  className="rrf-word whitespace-nowrap text-[clamp(5rem,21vw,19rem)] leading-none"
                >
                  SPECTRE
                </motion.span>
              </div>

              <motion.div
                style={plateStyle}
                className="rrf-plate relative h-[clamp(200px,32svh,320px)] w-[min(1040px,92vw)] overflow-hidden border border-[#f4f1ea]/15 bg-[#07080a] sm:h-[clamp(270px,42svh,510px)]"
              >
                <div className="absolute inset-0 overflow-hidden">
                  {SECTIONS.map((item, index) => (
                    <SceneImage
                      key={`${item.id}-${item.image}`}
                      section={item}
                      index={index}
                      progress={scrollYProgress}
                    />
                  ))}
                </div>

                {/* Film grade: the pictures keep their own colour, the edges
                    sink into the frame so the car reads as the subject. */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(86%_74%_at_50%_46%,transparent_38%,rgba(4,5,6,0.72)_100%)]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-[#040506] via-[#040506]/55 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#040506]/55 via-transparent to-[#040506]/45"
                />

                <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4 sm:p-6">
                  <span className="sc-kicker !text-[9px] !tracking-[0.24em] !text-[#f4f1ea]/70">
                    {section.kind === 'chapter' ? `${section.index} — ${section.label}` : 'Spectre'}
                  </span>
                  <span className="sc-kicker hidden !text-[9px] !tracking-[0.24em] !text-[#f4f1ea]/70 sm:block">
                    {section.stat}
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="h-[1px] w-8 bg-[#c9a15a]/80" aria-hidden="true" />
                    <span className="sc-kicker !text-[9px] !tracking-[0.24em] !text-[#f4f1ea]/70">
                      Goodwood · 2023
                    </span>
                  </div>
                </div>

                {/* Plate corner ticks, the way a frame is marked on a set. */}
                <span aria-hidden="true" className="rrf-tick rrf-tick-tl" />
                <span aria-hidden="true" className="rrf-tick rrf-tick-tr" />
                <span aria-hidden="true" className="rrf-tick rrf-tick-bl" />
                <span aria-hidden="true" className="rrf-tick rrf-tick-br" />
              </motion.div>
            </div>

            {/* Copy, pinned to the floor of the stage. */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-5 pb-14 sm:px-8 sm:pb-16">
              <div className="mx-auto flex w-full max-w-[1600px] items-end justify-between gap-8">
                <div className="pointer-events-auto min-w-0 max-w-[680px]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={section.id}
                      initial={{ opacity: 0, y: reduced ? 0 : 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: reduced ? 0 : -12 }}
                      transition={{ duration: 0.5, ease: EASE }}
                    >
                      <p className="sc-kicker !text-[9.5px] !tracking-[0.28em]">
                        {section.kind === 'chapter' ? section.label : 'A film in three movements'}
                      </p>
                      <h2 className="sc-serif mt-3 text-[clamp(2rem,5.4vw,4.2rem)] leading-[0.98] text-[#faf7f1]">
                        <Title text={section.title} />
                      </h2>
                      <p className="mt-4 max-w-[560px] text-[clamp(0.92rem,1.15vw,1.05rem)] leading-[1.7] text-[#f4f1ea]/70">
                        {section.body}
                      </p>

                      {section.stats && (
                        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 border-t border-[#f4f1ea]/15 pt-4">
                          {section.stats.map(([label, value]) => (
                            <div key={label}>
                              <dt className="sc-kicker !text-[8.5px] !tracking-[0.22em]">{label}</dt>
                              <dd className="mt-1 font-lemon text-[13px] tracking-[0.1em] text-[#f4f1ea]/90">
                                {value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      )}

                      {section.kind === 'outro' && (
                        <div className="mt-6 flex flex-wrap items-center gap-3">
                          <button type="button" onClick={onClose} className="sc-btn !h-11 !px-6 !text-[10px]">
                            Back to the index
                            <ArrowUpRight size={13} aria-hidden="true" />
                          </button>
                          <a
                            href={browseHash()}
                            onClick={onClose}
                            className="sc-btn sc-btn-quiet !h-11 !text-[10px]"
                          >
                            See it in the showroom
                            <ArrowUpRight size={13} aria-hidden="true" />
                          </a>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="hidden shrink-0 flex-col items-end gap-3 md:flex">
                  <span className="font-lemon text-[clamp(2rem,3.4vw,3rem)] leading-none tracking-[0.04em] text-[#f4f1ea]/85">
                    <motion.span>{percentage}</motion.span>
                    <span className="text-[#f4f1ea]/30">%</span>
                  </span>
                  <div className="flex items-center gap-2">
                    {SECTIONS.map((item, index) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => goto(index)}
                        aria-label={`Go to ${item.label}, stop ${index + 1}`}
                        aria-current={index === active ? 'true' : undefined}
                        className={`h-[2px] transition-all duration-500 ${
                          index === active
                            ? 'w-9 bg-[#c9a15a]'
                            : 'w-5 bg-[#f4f1ea]/25 hover:bg-[#f4f1ea]/60'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Chrome. */}
            <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-5">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="group flex items-center gap-2 text-[#f4f1ea]/70 transition-colors duration-300 hover:text-[#ffffff]"
                >
                  <ArrowLeft size={15} aria-hidden="true" className="transition-transform duration-500 group-hover:-translate-x-1" />
                  <span className="sc-kicker !text-[9.5px] !tracking-[0.26em]">The index</span>
                </button>
              </div>

              <p className="font-brand text-[17px] leading-none text-[#f4f1ea]/85 sm:text-[19px]">
                Rolls-Royce
                <span className="ml-3 hidden font-sans text-[9px] tracking-[0.3em] text-[#f4f1ea]/40 uppercase sm:inline">
                  The scroll film
                </span>
              </p>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close the film"
                className="flex h-9 w-9 items-center justify-center border border-[#f4f1ea]/25 text-[#f4f1ea]/75 transition-colors duration-300 hover:border-[#f4f1ea]/70 hover:text-[#ffffff]"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            <div className="absolute inset-x-0 bottom-0 z-20 h-[2px] bg-[#f4f1ea]/10">
              <motion.div
                style={{ scaleX: progressScale }}
                className="h-full origin-left bg-[#c9a15a]/80"
              />
            </div>

            {active === 0 && (
              <button
                type="button"
                onClick={() => goto(1)}
                className="absolute bottom-3 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center gap-2 text-[#f4f1ea]/55 transition-colors duration-300 hover:text-[#f4f1ea] sm:flex"
              >
                <span className="sc-kicker !text-[8.5px] !tracking-[0.3em]">Scroll</span>
                <span className="sc-cue-line !h-8" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* A hint of the button that opened this, so the way back is never lost. */}
      <div className="pointer-events-none absolute bottom-6 right-6 hidden items-center gap-2 text-[#f4f1ea]/35 lg:flex">
        <Play size={10} aria-hidden="true" />
        <span className="sc-kicker !text-[8px] !tracking-[0.28em]">Esc to close</span>
      </div>
    </motion.div>
  );
}
