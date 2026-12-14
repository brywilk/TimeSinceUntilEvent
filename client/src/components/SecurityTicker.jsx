import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './SecurityTicker.css';

const RESUME_AFTER_MS = 2500;   // auto-scroll resumes this long after the user stops interacting
const NUDGE_PX = 320;

export const DEFAULT_TICKER_TITLE = 'LATEST UPDATES'; // the install's own default comes from siteDefault('ticker_title')
export const MAX_TICKER_TITLE = 40;

export default function SecurityTicker({ title = DEFAULT_TICKER_TITLE }) {
  const [events, setEvents] = useState([]);
  const [tickerSpeed, setTickerSpeed] = useState(100);
  const scrollerRef = useRef(null);
  const pos = useRef(0);
  const hovering = useRef(false);
  const holdUntil = useRef(0);
  const drag = useRef(null);
  const speedRef = useRef(100);
  speedRef.current = tickerSpeed;

  useEffect(() => {
    const loadSettings = () => axios.get('/api/global-settings')
      .then(res => setTickerSpeed(res.data.ticker_speed || 100))
      .catch(() => {});
    loadSettings();
    const interval = setInterval(loadSettings, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const loadEvents = () => axios.get('/api/security-events')
      .then(res => { if (res.data?.length) setEvents(res.data); })
      .catch(err => console.error('Failed to load events:', err));
    loadEvents();
    const interval = setInterval(loadEvents, 60000);
    return () => clearInterval(interval);
  }, []);

  // The list is rendered twice; wrapping by half its width makes the loop seamless in both directions
  const wrap = (el) => {
    const half = el.scrollWidth / 2;
    if (half <= 0) return;
    if (pos.current >= half) pos.current -= half;
    if (pos.current < 0) pos.current += half;
    el.scrollLeft = pos.current;
  };

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = performance.now();
    let frame;
    const tick = (now) => {
      const dt = Math.min(now - last, 100);
      last = now;
      const holding = hovering.current || drag.current || now < holdUntil.current;
      if (!holding && !reduceMotion && !document.hidden) {
        pos.current += (60 * speedRef.current / 100) * dt / 1000;
        wrap(el);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [events.length]);

  const hold = () => { holdUntil.current = performance.now() + RESUME_AFTER_MS; };

  // Native scrolling (touch swipe, trackpad, scrollbar) – adopt wherever the user put it
  const onScroll = () => {
    const el = scrollerRef.current;
    if (Math.abs(el.scrollLeft - pos.current) > 1) {
      pos.current = el.scrollLeft;
      hold();
    }
  };

  // A plain mouse wheel scrolls the feed sideways
  const onWheel = (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    pos.current += e.deltaY;
    wrap(scrollerRef.current);
    hold();
  };

  // Click-and-drag with a mouse
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { x: e.clientX, start: pos.current, moved: false };
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 4) drag.current.moved = true;
    pos.current = drag.current.start - dx;
    wrap(scrollerRef.current);
  };
  const endDrag = () => {
    if (!drag.current) return;
    const moved = drag.current.moved;
    drag.current = null;
    hold();
    if (moved) {
      // Don't treat the end of a drag as a click on a headline
      const swallow = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
    }
  };

  const nudge = (dir) => {
    const el = scrollerRef.current;
    pos.current += dir * NUDGE_PX;
    wrap(el);
    hold();
  };

  const renderEvents = (prefix) => events.map((event, idx) => (
    event.severity === 'info' || !event.url ? (
      // Tips and other plain items: no alarm icon or severity, and no link
      <span key={`${prefix}-${idx}`} className={`ticker-event severity-${event.severity || 'info'}`} title={event.title}>
        📌 {event.title}{event.source ? ` · ${event.source}` : ''} |{' '}
      </span>
    ) : (
    <a
      key={`${prefix}-${idx}`}
      href={event.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`ticker-event severity-${event.severity}`}
      title={event.title}
      draggable={false}
    >
      🚨 {event.title} [{event.severity?.toUpperCase() || 'INFO'}] from {event.source} |{' '}
    </a>
    )
  ));

  return (
    <div className="security-ticker">
      <div className="ticker-label">
        <button className="ticker-nudge" onClick={() => nudge(-1)} aria-label="Scroll feed left">◄</button>
        <span className="ticker-title">{title}</span>
        <button className="ticker-nudge" onClick={() => nudge(1)} aria-label="Scroll feed right">►</button>
      </div>
      <div
        ref={scrollerRef}
        className={`ticker-content ${drag.current ? 'dragging' : ''}`}
        onMouseEnter={() => { hovering.current = true; }}
        onMouseLeave={() => { hovering.current = false; endDrag(); }}
        onTouchStart={hold}
        onTouchMove={hold}
        onScroll={onScroll}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        title="Hover to pause · drag or scroll to move"
      >
        <div className="ticker-text">
          {events.length === 0
            ? '[ INITIALIZING SECURITY FEED... ]'
            : <>{renderEvents('a')}{renderEvents('b')}</>}
        </div>
      </div>
    </div>
  );
}
