import { useEffect, useState } from 'react';
import axios from 'axios';

// When the day count goes up each day (site-wide, tracker time zone). Shared by every panel that mentions it.
let current = '06:00';
let loading = null;
const listeners = new Set();

export const formatRollover = (hhmm = current) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export function setRollover(time) {
  current = time;
  listeners.forEach(fn => fn(time));
}

export function useRollover() {
  const [time, setTime] = useState(current);
  useEffect(() => {
    listeners.add(setTime);
    if (!loading) loading = axios.get('/api/rollover').then(res => setRollover(res.data.time)).catch(() => {});
    return () => listeners.delete(setTime);
  }, []);
  return time;
}
