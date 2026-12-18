'use client';
import { useEffect, useState } from 'react';
import Icon from './Icons';

// Expected delivery dates, worked out in India time from the admin's delivery settings.
// Orders are sent on working days (Monday to Saturday).
const IST = 'Asia/Kolkata';
const fmt = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: IST });
const nowParts = (t) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false }).formatToParts(t).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, min: +p.minute, sunday: p.weekday === 'Sun' };
};
// A date at noon India time, so adding days never trips over time zones.
const day = (y, m, d) => new Date(Date.UTC(y, m - 1, d, 6, 30));
const add = (dt, n) => new Date(dt.getTime() + n * 86400000);
const isSunday = (dt) => dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: IST }) === 'Sun';
const nextWorking = (dt) => (isSunday(dt) ? add(dt, 1) : dt);
const addWorking = (dt, n) => { let x = dt; for (let i = 0; i < n; i++) x = nextWorking(add(x, 1)); return x; };

export function estimate(now, { dispatchDays = 1, cutoff = null, min = 3, max = 7 }) {
  const p = nowParts(now);
  const today = day(p.y, p.m, p.d);
  const hasCutoff = cutoff !== null && cutoff !== '' && Number(cutoff) >= 0;
  const beforeCutoff = !hasCutoff || p.h < Number(cutoff);
  let start = p.sunday || !beforeCutoff ? nextWorking(add(today, 1)) : today;
  const ships = addWorking(start, Math.max(0, Number(dispatchDays) || 0));
  const lo = add(ships, Math.max(1, Number(min) || 1));
  const hi = add(ships, Math.max(Number(min) || 1, Number(max) || 1));
  let left = null;
  if (hasCutoff && !p.sunday && beforeCutoff) {
    const mins = Number(cutoff) * 60 - (p.h * 60 + p.min);
    left = mins > 0 ? `${Math.floor(mins / 60) ? `${Math.floor(mins / 60)}h ` : ''}${mins % 60}m` : null;
  }
  return { today, ships, lo, hi, left, shipsToday: ships.getTime() === today.getTime() };
}

export default function DeliveryEstimate({ dispatchDays, cutoff, min, max, freeText }) {
  const [now, setNow] = useState(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, []);
  if (!now) return <div className="delivery delivery--loading" aria-hidden="true" />;
  const e = estimate(now, { dispatchDays, cutoff, min, max });
  const range = fmt(e.lo) === fmt(e.hi) ? fmt(e.lo) : `${fmt(e.lo)} to ${fmt(e.hi)}`;
  return (
    <div className="delivery">
      <p className="delivery__head"><b>{freeText ? 'Free delivery' : 'Delivery'} by {range}</b></p>
      {e.left && <p className="delivery__timer"><Icon name="calendar" size={16} /> Order in the next {e.left} and it {e.shipsToday ? 'ships today' : `ships ${fmt(e.ships)}`}</p>}
      <ol className="delivery__steps">
        <li><b>{fmt(e.today)}</b><span>Ordered</span></li>
        <li><b>{e.shipsToday ? 'Today' : fmt(e.ships)}</b><span>Ships</span></li>
        <li><b>{range}</b><span>Delivered</span></li>
      </ol>
    </div>
  );
}
