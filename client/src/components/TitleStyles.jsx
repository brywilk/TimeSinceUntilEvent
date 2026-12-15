import { useEffect, useState } from 'react';
import './TitleStyles.css';

// How the title wording moves. 'match' picks the style that suits the header effect.
export const TITLE_STYLES = [
  { id: 'match', label: 'Match Effect', group: 'Smart', hint: 'Picks the style that suits the header effect (neon surge with Lightning)' },
  { id: 'surge', label: 'Neon Surge', group: 'Neon', hint: 'A neon tube with a white-hot core that sputters, with a glitch jolt' },
  { id: 'broken', label: 'Broken Neon', group: 'Neon', hint: 'Letters short out one at a time' },
  { id: 'steady', label: 'Steady Glow', group: 'Neon', hint: 'A calm glow, no movement' },
  { id: 'glitch', label: 'Glitch', group: 'Tech', hint: 'Constant RGB tears and jitter' },
  { id: 'decrypt', label: 'Decrypt', group: 'Tech', hint: 'Scrambled characters resolve into the title, again and again' },
  { id: 'typewriter', label: 'Typewriter', group: 'Tech', hint: 'Types itself out with a blinking cursor' },
  { id: 'alarm', label: 'Red Alert', group: 'Tech', hint: 'Flashes to the danger color and shakes' },
  { id: 'wave', label: 'Wave', group: 'Fun', hint: 'Letters ripple up and down' },
  { id: 'bounce', label: 'Bounce', group: 'Fun', hint: 'Letters hop like an arcade title screen' },
  { id: 'heartbeat', label: 'Heartbeat', group: 'Fun', hint: 'Thumps like a pulse' },
  { id: 'shimmer', label: 'Theme Shimmer', group: 'Fun', hint: 'A sheen of the theme colors sweeps through the letters' },
  { id: 'chrome', label: 'Retro Chrome', group: 'Fun', hint: 'Shiny 80s chrome with a sweeping glint' },
  { id: 'burning', label: 'Burning', group: 'Elements', hint: 'Flames lick up from the letters' },
  { id: 'frozen', label: 'Frozen', group: 'Elements', hint: 'Icy glow with glinting frost' },
  { id: 'haunted', label: 'Haunted', group: 'Elements', hint: 'Letters fade and drift like ghosts' },
  { id: 'quake', label: 'Tremor', group: 'Elements', hint: 'Rumbles now and then' },
  { id: 'plain', label: 'Plain', group: 'Off', hint: 'No glow or movement' }
];
export const DEFAULT_TITLE_STYLE = 'match';

const STYLE_FOR_EFFECT = {
  lightning: 'surge', storm: 'surge', rain: 'steady', snow: 'frozen', aurora: 'shimmer', blizzard: 'frozen', hail: 'frozen',
  earthquake: 'quake', tornado: 'quake', volcano: 'burning', meteors: 'burning', tsunami: 'wave', sandstorm: 'haunted',
  blood: 'haunted', slime: 'broken', haunted: 'haunted', arcade: 'bounce', synthwave: 'chrome', warp: 'shimmer',
  football: 'heartbeat', basketball: 'bounce', soccer: 'bounce', baseball: 'heartbeat', hockey: 'frozen', stadium: 'heartbeat', racing: 'chrome',
  glitch: 'glitch', binary: 'decrypt', radar: 'typewriter', network: 'decrypt', firewall: 'burning',
  fireflies: 'steady', bubbles: 'wave', sakura: 'wave', leaves: 'wave', confetti: 'bounce', circus: 'bounce', beach: 'wave', pirates: 'wave', rockets: 'chrome', place: 'wave', fireworks: 'shimmer', none: 'steady',
  speedlines: 'surge', aura: 'burning', comic: 'bounce', lasers: 'chrome', ufo: 'shimmer',
  newyear: 'shimmer', lanterns: 'shimmer', hearts: 'heartbeat', shamrocks: 'bounce', eggs: 'bounce', sprouts: 'wave', rainbow: 'wave', flags: 'wave',
  pumpkins: 'haunted', marigolds: 'wave', diyas: 'shimmer', harvest: 'steady', menorah: 'shimmer', lights: 'shimmer', kinara: 'steady'
};
export const resolveTitleStyle = (style, effect) =>
  style && style !== 'match' && TITLE_STYLES.some(s => s.id === style) ? style : STYLE_FOR_EFFECT[effect] || 'surge';

// Title icons
export const TITLE_ICON_MODES = [
  { id: 'effect', label: 'Match Effect', group: 'Icons', hint: 'Icons on each side of the title follow the header effect' },
  { id: 'title', label: 'From the Title', group: 'Icons', hint: 'Uses any emoji at the start or end of the title text' },
  { id: 'none', label: 'None', group: 'Icons', hint: 'No icons beside the title' }
];
export const DEFAULT_TITLE_ICONS = 'effect';
const EFFECT_ICONS = {
  lightning: ['⚠️', '⚠️'], storm: ['⛈️', '⚡'], rain: ['🌧️', '☔'], snow: ['❄️', '⛄'], aurora: ['🌌', '✨'],
  earthquake: ['🏚️', '💥'], tornado: ['🌪️', '🌪️'], volcano: ['🌋', '🔥'], meteors: ['☄️', '💥'], tsunami: ['🌊', '🌊'],
  sandstorm: ['🏜️', '🌬️'], hail: ['🧊', '🌨️'], blizzard: ['🌨️', '❄️'],
  blood: ['🩸', '🔪'], slime: ['🧪', '☣️'], haunted: ['🦇', '👻'],
  arcade: ['👾', '🕹️'], synthwave: ['🌆', '📼'], warp: ['🚀', '🌠'],
  football: ['🏈', '🏆'], basketball: ['🏀', '🏆'], soccer: ['⚽', '🥅'], baseball: ['⚾', '🧢'], hockey: ['🏒', '🥅'],
  stadium: ['🏟️', '📣'], racing: ['🏁', '🏎️'],
  glitch: ['📟', '⚠️'], binary: ['💾', '🖥️'], radar: ['📡', '🛰️'], network: ['🌐', '🛡️'], firewall: ['🔥', '🧱'],
  fireflies: ['✨', '🌙'], bubbles: ['🫧', '🐠'], sakura: ['🌸', '🌸'], leaves: ['🍂', '🍁'],
  confetti: ['🎉', '🎊'], circus: ['🎪', '🤹'], beach: ['🏖️', '🌴'], pirates: ['☠️', '🦜'], rockets: ['🚀', '🧑‍🚀'], place: ['🚩', '✨'], fireworks: ['🎆', '🎇'], none: ['⚠️', '⚠️'],
  speedlines: ['💥', '⚡'], aura: ['🔥', '💪'], comic: ['💥', '🦸'], lasers: ['🛰️', '🌠'], ufo: ['🛸', '👽'],
  newyear: ['🥂', '🎆'], lanterns: ['🏮', '🧧'], hearts: ['💘', '💖'], shamrocks: ['☘️', '🍀'], eggs: ['🐣', '🌷'],
  sprouts: ['🌱', '🌍'], rainbow: ['🌈', '✨'], flags: ['🇺🇸', '⭐'], pumpkins: ['🎃', '🦇'], marigolds: ['💀', '🌼'], diyas: ['🪔', '✨'],
  harvest: ['🦃', '🍂'], menorah: ['🕎', '✨'], lights: ['🎄', '🎁'], kinara: ['🕯️', '🌽']
};
export const effectIcons = (effect) => EFFECT_ICONS[effect] || EFFECT_ICONS.lightning;

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const SCRAMBLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@!?<>/\\=+*';

// Text that types or decrypts itself on a loop
function useAnimatedText(text, mode) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    setShown(text);
    if (!['typewriter', 'decrypt'].includes(mode) || reduceMotion()) return;
    let timer, frame = 0, cancelled = false;
    const chars = [...text];
    const later = (fn, ms) => { timer = setTimeout(() => !cancelled && fn(), ms); };
    if (mode === 'typewriter') {
      const type = (n) => { setShown(chars.slice(0, n).join('')); n < chars.length ? later(() => type(n + 1), 70 + Math.random() * 90) : later(() => erase(n), 6000); };
      const erase = (n) => { setShown(chars.slice(0, n).join('')); n > 0 ? later(() => erase(n - 1), 30) : later(() => type(1), 600); };
      later(() => type(1), 300);
    } else {
      const run = () => {
        frame++;
        const solved = Math.floor(frame / 2);
        setShown(chars.map((ch, i) => (i < solved || ch === ' ' ? ch : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)])).join(''));
        solved <= chars.length ? later(run, 45) : (frame = 0, later(run, 7000));
      };
      later(run, 200);
    }
    return () => { cancelled = true; clearTimeout(timer); };
  }, [text, mode]);
  return shown;
}

const PER_LETTER = ['broken', 'wave', 'bounce', 'haunted'];

export function TitleText({ text, style }) {
  const shown = useAnimatedText(text, style);
  const letters = PER_LETTER.includes(style);
  return (
    <h1 className={`title-text ts-${style} ${style === 'surge' || style === 'glitch' ? 'glitch' : ''}`} data-text={text} aria-label={text}>
      {letters
        ? (() => {
          // Letters move on their own, but each word stays whole so lines only wrap between words
          let n = 0;
          return text.split(/(\s+)/).map((word, w) => (/^\s*$/.test(word) ? (word ? ' ' : null) : (
            <span key={w} className="ts-word" aria-hidden="true">
              {[...word].map((ch) => { const i = n++; return <span key={i} className="ts-letter" style={{ '--i': i, '--r': ((i * 37) % 11) / 11 }}>{ch}</span>; })}
            </span>
          )));
        })()
        : <span aria-hidden="true">{shown || ' '}{style === 'typewriter' && <span className="ts-cursor">▌</span>}</span>}
    </h1>
  );
}
