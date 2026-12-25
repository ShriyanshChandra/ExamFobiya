import React, { useEffect, useMemo, useRef, useState } from 'react';

const PERIOD_W = 480;
const PERIOD_H = 280;
const PERIOD_COLS = 6;
const PERIOD_ROWS = 4;
const COL_STEP = 80;
const ROW_STEP = 70;
const ICON_ANGLES = [-8, 6, -6, 7, -7, 6];
const SHUFFLE_INTERVAL_MS = 1600;

const ICON_IDS = [
  'ef-hero-icon-0',
  'ef-hero-icon-1',
  'ef-hero-icon-2',
  'ef-hero-icon-3',
  'ef-hero-icon-4',
  'ef-hero-icon-5',
];

const buildInitialPeriod = () => {
  const arr = [];
  for (let row = 0; row < PERIOD_ROWS; row += 1) {
    const baseIcon = row % 2 === 1 ? 3 : 0;
    for (let col = 0; col < PERIOD_COLS; col += 1) {
      arr.push(baseIcon + (col % 3));
    }
  }
  return arr;
};

const shufflePeriod = (prev) => {
  const next = prev.slice();
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
  }
  // Ensure every slot visibly changes icon when possible
  for (let i = 0; i < next.length; i += 1) {
    if (next[i] === prev[i]) {
      const swapIdx = (i + 1 + Math.floor(Math.random() * (next.length - 1))) % next.length;
      if (next[swapIdx] !== prev[i] && next[i] !== prev[swapIdx]) {
        const tmp = next[i];
        next[i] = next[swapIdx];
        next[swapIdx] = tmp;
      }
    }
  }
  return next;
};

const buildSlots = (width, height) => {
  const cols = Math.max(8, Math.ceil(width / COL_STEP) + 2);
  const rows = Math.max(6, Math.ceil(height / ROW_STEP) + 2);
  const slots = [];
  for (let row = 0; row < rows; row += 1) {
    const xOffset = row % 2 === 1 ? 60 : 20;
    for (let col = 0; col < cols; col += 1) {
      slots.push({
        key: `${row}-${col}`,
        x: col * COL_STEP + xOffset,
        y: row * ROW_STEP + 34,
        periodIdx: (row % PERIOD_ROWS) * PERIOD_COLS + (col % PERIOD_COLS),
      });
    }
  }
  return slots;
};

const RedesignHeroPattern = () => {
  const hostRef = useRef(null);
  const [size, setSize] = useState({ width: 1440 + PERIOD_W, height: 540 + PERIOD_H });
  const [periodIcons, setPeriodIcons] = useState(buildInitialPeriod);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return undefined;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize((prev) =>
          Math.abs(prev.width - rect.width) > 40 || Math.abs(prev.height - rect.height) > 40
            ? { width: Math.ceil(rect.width), height: Math.ceil(rect.height) }
            : prev
        );
      }
    };

    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const intervalId = window.setInterval(() => {
      if (document.hidden) return;
      setPeriodIcons((prev) => shufflePeriod(prev));
    }, SHUFFLE_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, []);

  const slots = useMemo(() => buildSlots(size.width, size.height), [size.width, size.height]);

  return (
    <div ref={hostRef} className="ef-hero-dots" aria-hidden="true">
      <svg
        className="ef-hero-pattern-svg"
        width="100%"
        height="100%"
        viewBox={`0 0 ${size.width} ${size.height}`}
        preserveAspectRatio="xMinYMin slice"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <g id={ICON_IDS[0]}>
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </g>
          <g id={ICON_IDS[1]}>
            <polyline points="8 7 3 12 8 17" />
            <polyline points="16 7 21 12 16 17" />
            <line x1="13.5" y1="5" x2="10.5" y2="19" />
          </g>
          <g id={ICON_IDS[2]}>
            <path d="M8 4C5.5 4 5.5 7 5.5 9c0 1.4-1 2.5-2.5 3 1.5.5 2.5 1.6 2.5 3 0 2 0 5 2.5 5" />
            <path d="M16 4c2.5 0 2.5 3 2.5 5 0 1.4 1 2.5 2.5 3-1.5.5-2.5 1.6-2.5 3 0 2 0 5-2.5 5" />
          </g>
          <g id={ICON_IDS[3]}>
            <polyline points="4 7 10 12 4 17" />
            <line x1="12" y1="17" x2="20" y2="17" />
          </g>
          <g id={ICON_IDS[4]}>
            <path d="M2 5h7a3 3 0 0 1 3 3v11a2.5 2.5 0 0 0-2.5-2.5H2z" />
            <path d="M22 5h-7a3 3 0 0 0-3 3v11a2.5 2.5 0 0 1 2.5-2.5H22z" />
          </g>
          <g id={ICON_IDS[5]}>
            <ellipse cx="12" cy="6" rx="7" ry="3" />
            <path d="M5 6v12c0 1.66 3.13 3 7 3s7-1.34 7-3V6" />
            <path d="M5 12c0 1.66 3.13 3 7 3s7-1.34 7-3" />
          </g>
        </defs>

        {slots.map((slot) => {
          const iconIdx = periodIcons[slot.periodIdx];
          return (
            <g
              key={slot.key}
              transform={`translate(${slot.x} ${slot.y}) rotate(${ICON_ANGLES[iconIdx]}) translate(-12 -12)`}
            >
              <use href={`#${ICON_IDS[iconIdx]}`} />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default RedesignHeroPattern;
