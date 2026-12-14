'use client';

import { useState } from 'react';

/**
 * Rough seat-size finder for the "how to measure a saddle" guide: rider's thigh length (back of the
 * seat to the back of the knee, sitting on a chair) to a starting English seat size, with the usual
 * western equivalent about 2" smaller. A starting point to try, not a fitting.
 */
const CHART: { max: number; english: number }[] = [
  { max: 16.5, english: 15 },
  { max: 18.5, english: 16 },
  { max: 20, english: 16.5 },
  { max: 21.5, english: 17 },
  { max: 23, english: 17.5 },
  { max: Infinity, english: 18 }
];

export function englishSeatFor(thighInches: number) {
  return CHART.find((r) => thighInches < r.max)!.english;
}

export default function SeatSizeCalculator() {
  const [raw, setRaw] = useState('');
  const [unit, setUnit] = useState<'in' | 'cm'>('in');
  const n = Number(raw);
  const inches = n > 0 ? (unit === 'cm' ? n / 2.54 : n) : null;
  const valid = inches !== null && inches >= 10 && inches <= 32;
  const english = valid ? englishSeatFor(inches!) : null;
  const western = english !== null ? english - 2 : null;

  return (
    <div className="my-7 rounded-lg border border-saddle-brown/20 bg-white p-5">
      <p className="font-semibold text-saddle-brown">What size saddle do I need?</p>
      <p className="text-sm text-saddle-muted mt-1">
        Sit on a flat chair, feet on the floor, and measure from the back of your seat to the back of your knee.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="text-sm" htmlFor="thigh">Your thigh length</label>
        <input
          id="thigh"
          inputMode="decimal"
          value={raw}
          onChange={(e) => setRaw(e.target.value.replace(/[^\d.]/g, ''))}
          placeholder={unit === 'in' ? 'e.g. 19' : 'e.g. 48'}
          className="w-24 rounded border px-2 py-1"
        />
        <div className="flex rounded border overflow-hidden text-sm">
          {(['in', 'cm'] as const).map((u) => (
            <button key={u} type="button" onClick={() => setUnit(u)}
              className={`px-3 py-1 ${unit === u ? 'bg-saddle-brown text-white' : 'bg-white'}`}>
              {u === 'in' ? 'inches' : 'cm'}
            </button>
          ))}
        </div>
      </div>
      {english !== null && (
        <div className="mt-4 text-[15px]">
          <p>
            Start with an <strong>{english}&quot; English</strong> saddle or a <strong>{western}&quot; western</strong> saddle.
          </p>
          <p className="text-sm text-saddle-muted mt-1">
            Deep-seated dressage saddles often feel half a size to a size smaller, so many riders size up for dressage.
            Always sit in it before you decide.
          </p>
          <p className="mt-2">
            <a href={`/saddles?seat_min=${english}&seat_max=${english}`} className="underline text-saddle-green">
              See used {english}&quot; saddles for sale →
            </a>
          </p>
        </div>
      )}
      {raw !== '' && !valid && <p className="mt-3 text-sm text-saddle-muted">Enter a thigh length to see a size.</p>}
    </div>
  );
}
