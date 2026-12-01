import React, { useRef, useEffect, useMemo, useCallback } from 'react';
import BookCard from './BookCard';

const SCROLL_SPEED = 55;

const MarqueeShelf = ({ books, direction = 'ltr', ariaLabel, className = '' }) => {
  const containerRef = useRef(null);
  const firstGroupRef = useRef(null);
  const rafRef = useRef(null);
  const isHoveredRef = useRef(false);
  const isTouchingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const isInViewportRef = useRef(true);
  const lastTimestampRef = useRef(null);
  const halfWidthRef = useRef(0);
  const virtualScrollRef = useRef(0);
  const dragStartXRef = useRef(0);
  const dragStartScrollLeftRef = useRef(0);
  const prefersReducedMotion = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const items = useMemo(() => {
    if (!books || books.length === 0) return [];
    let arr = [...books];
    while (arr.length < 8) arr = [...arr, ...books];
    return arr;
  }, [books]);

  // Measure group width only on mount/resize instead of reading el.scrollWidth every RAF frame
  useEffect(() => {
    const el = containerRef.current;
    if (!el || items.length === 0) return undefined;

    const measure = () => {
      const half = el.scrollWidth / 2;
      if (half > 0) {
        halfWidthRef.current = half;
      }
    };

    measure();
    if (!prefersReducedMotion.current && halfWidthRef.current > 0) {
      const initialPos = direction === 'ltr' ? halfWidthRef.current : 0;
      el.scrollLeft = initialPos;
      virtualScrollRef.current = initialPos;
    }

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      if (firstGroupRef.current) observer.observe(firstGroupRef.current);
      return () => observer.disconnect();
    }
    return undefined;
  }, [direction, items]);

  // Only tick RAF when shelf is visible in viewport and tab is active
  useEffect(() => {
    if (prefersReducedMotion.current || items.length === 0) return undefined;
    const el = containerRef.current;
    if (!el) return undefined;

    let intersectionObserver = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        ([entry]) => {
          isInViewportRef.current = Boolean(entry?.isIntersecting);
          if (!isInViewportRef.current) {
            lastTimestampRef.current = null;
          } else {
            virtualScrollRef.current = el.scrollLeft;
          }
        },
        { rootMargin: '100px 0px' }
      );
      intersectionObserver.observe(el);
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        lastTimestampRef.current = null;
      } else {
        virtualScrollRef.current = el.scrollLeft;
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const tick = (timestamp) => {
      if (
        isInViewportRef.current &&
        !document.hidden &&
        !isHoveredRef.current &&
        !isTouchingRef.current &&
        !isDraggingRef.current
      ) {
        if (!lastTimestampRef.current) {
          lastTimestampRef.current = timestamp;
          virtualScrollRef.current = el.scrollLeft;
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        const dt = Math.min((timestamp - lastTimestampRef.current) / 1000, 0.05);
        lastTimestampRef.current = timestamp;
        const step = SCROLL_SPEED * dt;
        const half = halfWidthRef.current;
        if (half > 0) {
          let nextPos = virtualScrollRef.current;
          if (direction === 'ltr') {
            nextPos -= step;
            if (nextPos <= 0) nextPos += half;
          } else {
            nextPos += step;
            if (nextPos >= half) nextPos -= half;
          }
          virtualScrollRef.current = nextPos;
          el.scrollLeft = nextPos;
        }
      } else {
        lastTimestampRef.current = null;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (intersectionObserver) intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [direction, items]);

  const handleMouseEnter = useCallback(() => { isHoveredRef.current = true; }, []);

  const handleMouseLeave = useCallback(() => {
    isHoveredRef.current = false;
    isDraggingRef.current = false;
    lastTimestampRef.current = null;
    if (containerRef.current) {
      containerRef.current.style.cursor = '';
      virtualScrollRef.current = containerRef.current.scrollLeft;
    }
  }, []);

  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0 || !containerRef.current) return;
    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartScrollLeftRef.current = containerRef.current.scrollLeft;
    containerRef.current.style.cursor = 'grabbing';
    e.preventDefault();
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (!isDraggingRef.current || !containerRef.current) return;
    const dx = e.clientX - dragStartXRef.current;
    const nextScroll = dragStartScrollLeftRef.current - dx;
    containerRef.current.scrollLeft = nextScroll;
    virtualScrollRef.current = nextScroll;
    e.preventDefault();
  }, []);

  const handleMouseUp = useCallback(() => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (containerRef.current) {
      containerRef.current.style.cursor = '';
      virtualScrollRef.current = containerRef.current.scrollLeft;
    }
  }, []);

  const handleTouchStart = useCallback(() => { isTouchingRef.current = true; lastTimestampRef.current = null; }, []);
  const handleTouchEnd = useCallback(() => {
    isTouchingRef.current = false;
    lastTimestampRef.current = null;
    if (containerRef.current) {
      virtualScrollRef.current = containerRef.current.scrollLeft;
    }
  }, []);

  if (!books || books.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className={`home-marquee-shelf ${className}`.trim()}
      aria-label={ariaLabel}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div className="home-marquee-group" ref={firstGroupRef}>
        {items.map((book, i) => (
          <BookCard key={`g1-${book.id}-${i}`} book={book} index={i} isMarquee={true} />
        ))}
      </div>
      <div className="home-marquee-group" aria-hidden="true">
        {items.map((book, i) => (
          <BookCard key={`g2-${book.id}-${i}`} book={book} index={i} isMarquee={true} isDuplicate={true} />
        ))}
      </div>
    </div>
  );
};

export default React.memo(MarqueeShelf);
