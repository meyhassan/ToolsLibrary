import React, { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { inputClass, labelClass, secondaryBtnClass } from '../ui/ToolUI';

export function CalcToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'percentage-calculator':
      return <PercentageTool />;
    case 'age-calculator':
      return <AgeTool />;
    case 'date-difference-calculator':
      return <DateDiffTool />;
    case 'time-calculator':
      return <TimeCalcTool />;
    case 'unit-converter':
      return <UnitConverterTool initialGroup="length" showGroupTabs />;
    case 'length-converter':
      return <UnitConverterTool initialGroup="length" />;
    case 'weight-converter':
      return <UnitConverterTool initialGroup="weight" />;
    case 'temperature-converter':
      return <TemperatureTool />;
    case 'area-calculator':
      return <AreaTool />;
    case 'volume-converter':
      return <UnitConverterTool initialGroup="volume" />;
    case 'speed-converter':
      return <UnitConverterTool initialGroup="speed" />;
    case 'bmi-calculator':
      return <BmiTool />;
    case 'loan-calculator':
      return <LoanTool />;
    case 'compound-interest-calculator':
      return <CompoundInterestTool />;
    case 'vat-calculator':
      return <VatTool />;
    case 'discount-calculator':
      return <DiscountTool />;
    case 'profit-margin-calculator':
      return <ProfitMarginTool />;
    case 'currency-calculator':
      return <CurrencyManualTool />;
    default:
      return null;
  }
}

function ResultTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-stone-soft bg-ivory/60 px-4 py-3 dark:border-night-line dark:bg-night-raised/50">
      <p className="text-xs text-muted dark:text-stone-400">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold text-ink font-mono tabular-nums dark:text-stone-100">{value}</p>
    </div>
  );
}

function fmt(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString(undefined, { maximumFractionDigits: decimals, minimumFractionDigits: decimals === 0 ? 0 : Math.min(2, decimals) });
}

function PercentageTool() {
  const [p1, setP1] = useState(15);
  const [v1, setV1] = useState(240);
  const [part, setPart] = useState(45);
  const [whole, setWhole] = useState(180);
  const [fromVal, setFromVal] = useState(120);
  const [toVal, setToVal] = useState(156);

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 items-end sm:grid-cols-3 border-b border-stone-soft pb-5 dark:border-night-line">
        <div>
          <label className={labelClass}>What is X (%)</label>
          <input type="number" className={`${inputClass} font-mono tabular-nums`} value={p1} onChange={(e) => setP1(Number(e.target.value))} />
        </div>
        <div>
          <label className={labelClass}>of Y</label>
          <input type="number" className={`${inputClass} font-mono tabular-nums`} value={v1} onChange={(e) => setV1(Number(e.target.value))} />
        </div>
        <ResultTile label="Result" value={fmt((p1 / 100) * v1, 4)} />
      </div>
      <div className="grid gap-4 items-end sm:grid-cols-3 border-b border-stone-soft pb-5 dark:border-night-line">
        <div>
          <label className={labelClass}>Value X</label>
          <input type="number" className={`${inputClass} font-mono tabular-nums`} value={part} onChange={(e) => setPart(Number(e.target.value))} />
        </div>
        <div>
          <label className={labelClass}>is what % of Y</label>
          <input type="number" className={`${inputClass} font-mono tabular-nums`} value={whole} onChange={(e) => setWhole(Number(e.target.value))} />
        </div>
        <ResultTile label="Percentage" value={whole === 0 ? '—' : `${fmt((part / whole) * 100, 2)}%`} />
      </div>
      <div className="grid gap-4 items-end sm:grid-cols-3">
        <div>
          <label className={labelClass}>Change from</label>
          <input type="number" className={`${inputClass} font-mono tabular-nums`} value={fromVal} onChange={(e) => setFromVal(Number(e.target.value))} />
        </div>
        <div>
          <label className={labelClass}>to</label>
          <input type="number" className={`${inputClass} font-mono tabular-nums`} value={toVal} onChange={(e) => setToVal(Number(e.target.value))} />
        </div>
        <ResultTile label="Percentage change" value={fromVal === 0 ? '—' : `${toVal >= fromVal ? '+' : ''}${fmt(((toVal - fromVal) / fromVal) * 100, 2)}%`} />
      </div>
    </div>
  );
}

function AgeTool() {
  const [birthDate, setBirthDate] = useState('1995-06-15');
  const today = new Date();
  const result = useMemo(() => {
    const dob = new Date(`${birthDate}T00:00:00`);
    if (Number.isNaN(dob.getTime()) || dob > today) return null;
    let years = today.getFullYear() - dob.getFullYear();
    let months = today.getMonth() - dob.getMonth();
    let days = today.getDate() - dob.getDate();
    if (days < 0) {
      months -= 1;
      const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const totalDays = Math.floor((today.getTime() - dob.getTime()) / 86_400_000);
    const nextBday = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
    if (nextBday < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
      nextBday.setFullYear(today.getFullYear() + 1);
    }
    const daysUntil = Math.ceil((nextBday.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86_400_000);
    return { years, months, days, totalDays, totalWeeks: Math.floor(totalDays / 7), daysUntil };
  }, [birthDate]);

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="max-w-xs">
        <label htmlFor="dob" className={labelClass}>Date of birth</label>
        <input id="dob" type="date" className={inputClass} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
      </div>
      {result && (
        <div className="grid gap-3 sm:grid-cols-3">
          <ResultTile label="Exact age" value={`${result.years}y ${result.months}m ${result.days}d`} />
          <ResultTile label="Total days lived" value={result.totalDays.toLocaleString()} />
          <ResultTile label="Total weeks" value={result.totalWeeks.toLocaleString()} />
          <ResultTile label="Days until next birthday" value={String(result.daysUntil)} />
        </div>
      )}
    </div>
  );
}

function DateDiffTool() {
  const [start, setStart] = useState('2026-01-01');
  const [end, setEnd] = useState('2026-12-31');

  const res = useMemo(() => {
    const a = new Date(`${start}T00:00:00`);
    const b = new Date(`${end}T00:00:00`);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
    const [d1, d2] = a <= b ? [a, b] : [b, a];
    const diffDays = Math.round((d2.getTime() - d1.getTime()) / 86_400_000);
    let weekdays = 0;
    const cur = new Date(d1);
    while (cur <= d2) {
      const dow = cur.getDay();
      if (dow !== 0 && dow !== 6) weekdays++;
      cur.setDate(cur.getDate() + 1);
    }
    return { diffDays, weeks: (diffDays / 7).toFixed(2), months: (diffDays / 30.4375).toFixed(1), weekdays };
  }, [start, end]);

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 sm:grid-cols-2 max-w-lg">
        <div>
          <label htmlFor="dd-s" className={labelClass}>Start date</label>
          <input id="dd-s" type="date" className={inputClass} value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div>
          <label htmlFor="dd-e" className={labelClass}>End date</label>
          <input id="dd-e" type="date" className={inputClass} value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-4">
          <ResultTile label="Calendar days" value={res.diffDays.toLocaleString()} />
          <ResultTile label="Business days (Mon–Fri)" value={res.weekdays.toLocaleString()} />
          <ResultTile label="Weeks" value={res.weeks} />
          <ResultTile label="Approx. months" value={res.months} />
        </div>
      )}
    </div>
  );
}

function TimeCalcTool() {
  const [h1, setH1] = useState(2);
  const [m1, setM1] = useState(45);
  const [s1, setS1] = useState(0);
  const [op, setOp] = useState<'add' | 'sub'>('add');
  const [h2, setH2] = useState(1);
  const [m2, setM2] = useState(30);
  const [s2, setS2] = useState(0);

  const total1 = h1 * 3600 + m1 * 60 + s1;
  const total2 = h2 * 3600 + m2 * 60 + s2;
  const resSec = op === 'add' ? total1 + total2 : total1 - total2;
  const sign = resSec < 0 ? '-' : '';
  const abs = Math.abs(resSec);
  const rh = Math.floor(abs / 3600);
  const rm = Math.floor((abs % 3600) / 60);
  const rs = abs % 60;

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass}>Duration A (Hours)</label>
          <input type="number" className={`${inputClass} font-mono`} value={h1} onChange={(e) => setH1(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label className={labelClass}>Minutes</label>
          <input type="number" className={`${inputClass} font-mono`} value={m1} onChange={(e) => setM1(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label className={labelClass}>Seconds</label>
          <input type="number" className={`${inputClass} font-mono`} value={s1} onChange={(e) => setS1(Number(e.target.value) || 0)} />
        </div>
      </div>
      <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
        <button type="button" onClick={() => setOp('add')} className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${op === 'add' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Add (+)</button>
        <button type="button" onClick={() => setOp('sub')} className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${op === 'sub' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Subtract (−)</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass}>Duration B (Hours)</label>
          <input type="number" className={`${inputClass} font-mono`} value={h2} onChange={(e) => setH2(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label className={labelClass}>Minutes</label>
          <input type="number" className={`${inputClass} font-mono`} value={m2} onChange={(e) => setM2(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label className={labelClass}>Seconds</label>
          <input type="number" className={`${inputClass} font-mono`} value={s2} onChange={(e) => setS2(Number(e.target.value) || 0)} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ResultTile label="Formatted (H:M:S)" value={`${sign}${rh}h ${rm}m ${rs}s`} />
        <ResultTile label="Decimal hours" value={`${(resSec / 3600).toFixed(2)} hr`} />
        <ResultTile label="Total minutes" value={`${(resSec / 60).toFixed(1)} min`} />
      </div>
    </div>
  );
}

type UnitGroupKey = 'length' | 'weight' | 'volume' | 'speed';

const UNIT_GROUPS: Record<UnitGroupKey, { label: string; units: { id: string; name: string; toBase: number }[] }> = {
  length: {
    label: 'Length',
    units: [
      { id: 'mm', name: 'Millimeters (mm)', toBase: 0.001 },
      { id: 'cm', name: 'Centimeters (cm)', toBase: 0.01 },
      { id: 'm', name: 'Meters (m)', toBase: 1 },
      { id: 'km', name: 'Kilometers (km)', toBase: 1000 },
      { id: 'in', name: 'Inches (in)', toBase: 0.0254 },
      { id: 'ft', name: 'Feet (ft)', toBase: 0.3048 },
      { id: 'yd', name: 'Yards (yd)', toBase: 0.9144 },
      { id: 'mi', name: 'Miles (mi)', toBase: 1609.344 },
    ],
  },
  weight: {
    label: 'Weight',
    units: [
      { id: 'mg', name: 'Milligrams (mg)', toBase: 0.001 },
      { id: 'g', name: 'Grams (g)', toBase: 1 },
      { id: 'kg', name: 'Kilograms (kg)', toBase: 1000 },
      { id: 't', name: 'Metric Tons (t)', toBase: 1_000_000 },
      { id: 'oz', name: 'Ounces (oz)', toBase: 28.349523125 },
      { id: 'lb', name: 'Pounds (lb)', toBase: 453.59237 },
      { id: 'st', name: 'Stone (st)', toBase: 6350.29318 },
    ],
  },
  volume: {
    label: 'Volume',
    units: [
      { id: 'ml', name: 'Milliliters (mL)', toBase: 0.001 },
      { id: 'l', name: 'Liters (L)', toBase: 1 },
      { id: 'm3', name: 'Cubic meters (m³)', toBase: 1000 },
      { id: 'tsp', name: 'US Teaspoons', toBase: 0.00492892 },
      { id: 'tbsp', name: 'US Tablespoons', toBase: 0.0147868 },
      { id: 'cup', name: 'US Cups', toBase: 0.236588 },
      { id: 'pt', name: 'US Pints', toBase: 0.473176 },
      { id: 'qt', name: 'US Quarts', toBase: 0.946353 },
      { id: 'gal', name: 'US Gallons', toBase: 3.785411784 },
    ],
  },
  speed: {
    label: 'Speed',
    units: [
      { id: 'ms', name: 'Meters / sec (m/s)', toBase: 1 },
      { id: 'kmh', name: 'Kilometers / hr (km/h)', toBase: 1 / 3.6 },
      { id: 'mph', name: 'Miles / hr (mph)', toBase: 0.44704 },
      { id: 'kn', name: 'Knots (kn)', toBase: 0.514444 },
      { id: 'fps', name: 'Feet / sec (ft/s)', toBase: 0.3048 },
    ],
  },
};

function UnitConverterTool({ initialGroup, showGroupTabs = false }: { initialGroup: UnitGroupKey; showGroupTabs?: boolean }) {
  const [group, setGroup] = useState<UnitGroupKey>(initialGroup);
  const units = UNIT_GROUPS[group].units;
  const [amount, setAmount] = useState(1);
  const [fromId, setFromId] = useState(units[2]?.id ?? units[0].id);
  const [toId, setToId] = useState(units[units.length - 1]?.id ?? units[1].id);

  const switchGroup = (next: UnitGroupKey) => {
    setGroup(next);
    const list = UNIT_GROUPS[next].units;
    setFromId(list[2]?.id ?? list[0].id);
    setToId(list[list.length - 1]?.id ?? list[1].id);
  };

  const from = units.find((u) => u.id === fromId) ?? units[0];
  const to = units.find((u) => u.id === toId) ?? units[1];
  const converted = (amount * from.toBase) / to.toBase;

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      {showGroupTabs && (
        <div className="inline-flex flex-wrap rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
          {(Object.keys(UNIT_GROUPS) as UnitGroupKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => switchGroup(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${group === key ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}
            >
              {UNIT_GROUPS[key].label}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-4 items-end sm:grid-cols-7">
        <div className="sm:col-span-2">
          <label className={labelClass}>Value</label>
          <input type="number" className={`${inputClass} font-mono tabular-nums`} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>From</label>
          <select className={inputClass} value={from.id} onChange={(e) => setFromId(e.target.value)}>
            {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div className="flex justify-center">
          <button type="button" onClick={() => { setFromId(to.id); setToId(from.id); }} className={secondaryBtnClass} aria-label="Swap units">
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>To</label>
          <select className={inputClass} value={to.id} onChange={(e) => setToId(e.target.value)}>
            {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
      </div>
      <ResultTile label={`${amount} ${from.id} equals`} value={`${fmt(converted, 6)} ${to.id}`} />
    </div>
  );
}

function TemperatureTool() {
  const [value, setValue] = useState(20);
  const [unit, setUnit] = useState<'C' | 'F' | 'K'>('C');
  const c = unit === 'C' ? value : unit === 'F' ? ((value - 32) * 5) / 9 : value - 273.15;
  const f = (c * 9) / 5 + 32;
  const k = c + 273.15;

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 sm:grid-cols-2 max-w-md">
        <div>
          <label className={labelClass}>Temperature value</label>
          <input type="number" className={`${inputClass} font-mono tabular-nums`} value={value} onChange={(e) => setValue(Number(e.target.value))} />
        </div>
        <div>
          <label className={labelClass}>Scale</label>
          <select className={inputClass} value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}>
            <option value="C">Celsius (°C)</option>
            <option value="F">Fahrenheit (°F)</option>
            <option value="K">Kelvin (K)</option>
          </select>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ResultTile label="Celsius" value={`${fmt(c, 2)} °C`} />
        <ResultTile label="Fahrenheit" value={`${fmt(f, 2)} °F`} />
        <ResultTile label="Kelvin" value={`${fmt(k, 2)} K`} />
      </div>
    </div>
  );
}

function AreaTool() {
  const [shape, setShape] = useState<'rect' | 'circle' | 'triangle' | 'trapezoid'>('rect');
  const [a, setA] = useState(10);
  const [b, setB] = useState(6);
  const [h, setH] = useState(4);

  const sqMeters = useMemo(() => {
    if (shape === 'rect') return a * b;
    if (shape === 'circle') return Math.PI * a * a;
    if (shape === 'triangle') return 0.5 * a * b;
    return ((a + b) / 2) * h;
  }, [shape, a, b, h]);

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="inline-flex flex-wrap rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
        {[
          ['rect', 'Rectangle'],
          ['circle', 'Circle'],
          ['triangle', 'Triangle'],
          ['trapezoid', 'Trapezoid'],
        ].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => setShape(id as typeof shape)} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${shape === id ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>
            {lbl}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-3 max-w-2xl">
        <div>
          <label className={labelClass}>{shape === 'circle' ? 'Radius (m)' : shape === 'rect' ? 'Length (m)' : 'Base A (m)'}</label>
          <input type="number" className={`${inputClass} font-mono`} value={a} onChange={(e) => setA(Number(e.target.value))} />
        </div>
        {shape !== 'circle' && (
          <div>
            <label className={labelClass}>{shape === 'rect' ? 'Width (m)' : shape === 'triangle' ? 'Height (m)' : 'Base B (m)'}</label>
            <input type="number" className={`${inputClass} font-mono`} value={b} onChange={(e) => setB(Number(e.target.value))} />
          </div>
        )}
        {shape === 'trapezoid' && (
          <div>
            <label className={labelClass}>Height (m)</label>
            <input type="number" className={`${inputClass} font-mono`} value={h} onChange={(e) => setH(Number(e.target.value))} />
          </div>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ResultTile label="Square meters (m²)" value={fmt(sqMeters, 2)} />
        <ResultTile label="Square feet (ft²)" value={fmt(sqMeters * 10.7639104, 2)} />
        <ResultTile label="Acres" value={fmt(sqMeters / 4046.85642, 4)} />
      </div>
    </div>
  );
}

function BmiTool() {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [weight, setWeight] = useState(72);
  const [height, setHeight] = useState(175);

  const bmi = unit === 'metric'
    ? weight / Math.pow(Math.max(0.1, height / 100), 2)
    : (703 * weight) / Math.pow(Math.max(1, height), 2);

  const category =
    bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : 'Obesity';

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
        <button type="button" onClick={() => { setUnit('metric'); setWeight(72); setHeight(175); }} className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${unit === 'metric' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Metric (kg / cm)</button>
        <button type="button" onClick={() => { setUnit('imperial'); setWeight(158); setHeight(69); }} className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${unit === 'imperial' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Imperial (lb / in)</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 max-w-md">
        <div>
          <label className={labelClass}>Weight ({unit === 'metric' ? 'kg' : 'lb'})</label>
          <input type="number" className={`${inputClass} font-mono`} value={weight} onChange={(e) => setWeight(Number(e.target.value))} />
        </div>
        <div>
          <label className={labelClass}>Height ({unit === 'metric' ? 'cm' : 'inches'})</label>
          <input type="number" className={`${inputClass} font-mono`} value={height} onChange={(e) => setHeight(Number(e.target.value))} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 max-w-lg">
        <ResultTile label="Body Mass Index" value={fmt(bmi, 1)} />
        <ResultTile label="WHO Classification" value={category} />
      </div>
      <p className="text-xs text-muted">Note: BMI is a general screening metric and does not replace professional medical evaluation.</p>
    </div>
  );
}

function LoanTool() {
  const [principal, setPrincipal] = useState(25000);
  const [annualRate, setAnnualRate] = useState(6.25);
  const [years, setYears] = useState(5);

  const summary = useMemo(() => {
    const n = Math.max(1, Math.round(years * 12));
    const r = annualRate / 100 / 12;
    const payment = r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
    const totalPaid = payment * n;
    const totalInterest = totalPaid - principal;

    const schedule: { year: number; interestPaid: number; principalPaid: number; balance: number }[] = [];
    let balance = principal;
    for (let y = 1; y <= Math.ceil(n / 12); y++) {
      let yInt = 0;
      let yPrin = 0;
      for (let m = 0; m < 12 && balance > 0.01; m++) {
        const interest = balance * r;
        const prin = Math.min(balance, payment - interest);
        balance = Math.max(0, balance - prin);
        yInt += interest;
        yPrin += prin;
      }
      schedule.push({ year: y, interestPaid: yInt, principalPaid: yPrin, balance });
    }
    return { payment, totalPaid, totalInterest, schedule };
  }, [principal, annualRate, years]);

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass}>Loan amount</label>
          <input type="number" className={`${inputClass} font-mono`} value={principal} onChange={(e) => setPrincipal(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label className={labelClass}>Annual interest rate (%)</label>
          <input type="number" step="0.1" className={`${inputClass} font-mono`} value={annualRate} onChange={(e) => setAnnualRate(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label className={labelClass}>Term (years)</label>
          <input type="number" min={1} max={40} className={`${inputClass} font-mono`} value={years} onChange={(e) => setYears(Number(e.target.value) || 1)} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ResultTile label="Monthly payment" value={fmt(summary.payment, 2)} />
        <ResultTile label="Total interest" value={fmt(summary.totalInterest, 2)} />
        <ResultTile label="Total repayment" value={fmt(summary.totalPaid, 2)} />
      </div>
      <div className="overflow-x-auto rounded-lg border border-stone-soft dark:border-night-line">
        <table className="w-full text-left text-xs font-mono tabular-nums">
          <thead className="border-b border-stone-soft text-muted dark:border-night-line">
            <tr>
              <th className="px-4 py-2.5 font-sans font-medium">Year</th>
              <th className="px-4 py-2.5 font-sans font-medium">Principal Paid</th>
              <th className="px-4 py-2.5 font-sans font-medium">Interest Paid</th>
              <th className="px-4 py-2.5 font-sans font-medium">Ending Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-soft dark:divide-night-line">
            {summary.schedule.slice(0, 15).map((row) => (
              <tr key={row.year}>
                <td className="px-4 py-2">{row.year}</td>
                <td className="px-4 py-2">{fmt(row.principalPaid, 2)}</td>
                <td className="px-4 py-2">{fmt(row.interestPaid, 2)}</td>
                <td className="px-4 py-2">{fmt(row.balance, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CompoundInterestTool() {
  const [initial, setInitial] = useState(5000);
  const [monthly, setMonthly] = useState(250);
  const [rate, setRate] = useState(7);
  const [years, setYears] = useState(15);
  const [freq, setFreq] = useState(12);

  const res = useMemo(() => {
    const r = rate / 100;
    const n = freq;
    const total =
      initial * Math.pow(1 + r / n, n * years) +
      (r === 0
        ? monthly * 12 * years
        : monthly * ((Math.pow(1 + r / n, n * years) - 1) / (r / n)) * (n / 12));
    const contributed = initial + monthly * 12 * years;
    return { total, contributed, interest: total - contributed };
  }, [initial, monthly, rate, years, freq]);

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div><label className={labelClass}>Starting principal</label><input type="number" className={`${inputClass} font-mono`} value={initial} onChange={(e) => setInitial(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Monthly deposit</label><input type="number" className={`${inputClass} font-mono`} value={monthly} onChange={(e) => setMonthly(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Annual rate (%)</label><input type="number" step="0.1" className={`${inputClass} font-mono`} value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Years</label><input type="number" min={1} max={60} className={`${inputClass} font-mono`} value={years} onChange={(e) => setYears(Number(e.target.value) || 1)} /></div>
        <div>
          <label className={labelClass}>Compounding</label>
          <select className={inputClass} value={freq} onChange={(e) => setFreq(Number(e.target.value))}>
            <option value={1}>Annually</option>
            <option value={4}>Quarterly</option>
            <option value={12}>Monthly</option>
          </select>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ResultTile label="Future value" value={fmt(res.total, 2)} />
        <ResultTile label="Total contributed" value={fmt(res.contributed, 2)} />
        <ResultTile label="Interest earned" value={fmt(res.interest, 2)} />
      </div>
    </div>
  );
}

function VatTool() {
  const [amount, setAmount] = useState(100);
  const [rate, setRate] = useState(20);
  const [mode, setMode] = useState<'add' | 'remove'>('add');

  const net = mode === 'add' ? amount : amount / (1 + rate / 100);
  const gross = mode === 'add' ? amount * (1 + rate / 100) : amount;
  const tax = gross - net;

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
        <button type="button" onClick={() => setMode('add')} className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${mode === 'add' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Add VAT (Net → Gross)</button>
        <button type="button" onClick={() => setMode('remove')} className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${mode === 'remove' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Remove VAT (Gross → Net)</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 max-w-md">
        <div><label className={labelClass}>{mode === 'add' ? 'Net amount' : 'Gross amount'}</label><input type="number" className={`${inputClass} font-mono`} value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
        <div><label className={labelClass}>VAT / Tax rate (%)</label><input type="number" step="0.5" className={`${inputClass} font-mono`} value={rate} onChange={(e) => setRate(Number(e.target.value))} /></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ResultTile label="Net price" value={fmt(net, 2)} />
        <ResultTile label={`VAT (${rate}%)`} value={fmt(tax, 2)} />
        <ResultTile label="Gross total" value={fmt(gross, 2)} />
      </div>
    </div>
  );
}

function DiscountTool() {
  const [price, setPrice] = useState(149);
  const [disc, setDisc] = useState(25);
  const [extraTax, setExtraTax] = useState(0);

  const saved = price * (disc / 100);
  const afterDisc = price - saved;
  const final = afterDisc * (1 + extraTax / 100);

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 sm:grid-cols-3 max-w-xl">
        <div><label className={labelClass}>Original price</label><input type="number" className={`${inputClass} font-mono`} value={price} onChange={(e) => setPrice(Number(e.target.value))} /></div>
        <div><label className={labelClass}>Discount (%)</label><input type="number" className={`${inputClass} font-mono`} value={disc} onChange={(e) => setDisc(Number(e.target.value))} /></div>
        <div><label className={labelClass}>Optional tax (%)</label><input type="number" className={`${inputClass} font-mono`} value={extraTax} onChange={(e) => setExtraTax(Number(e.target.value))} /></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ResultTile label="You save" value={fmt(saved, 2)} />
        <ResultTile label="Sale subtotal" value={fmt(afterDisc, 2)} />
        <ResultTile label="Final total" value={fmt(final, 2)} />
      </div>
    </div>
  );
}

function ProfitMarginTool() {
  const [cost, setCost] = useState(42);
  const [revenue, setRevenue] = useState(75);
  const profit = revenue - cost;
  const margin = revenue === 0 ? 0 : (profit / revenue) * 100;
  const markup = cost === 0 ? 0 : (profit / cost) * 100;

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 sm:grid-cols-2 max-w-md">
        <div><label className={labelClass}>Cost</label><input type="number" className={`${inputClass} font-mono`} value={cost} onChange={(e) => setCost(Number(e.target.value))} /></div>
        <div><label className={labelClass}>Selling price / Revenue</label><input type="number" className={`${inputClass} font-mono`} value={revenue} onChange={(e) => setRevenue(Number(e.target.value))} /></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <ResultTile label="Gross profit" value={fmt(profit, 2)} />
        <ResultTile label="Gross margin" value={`${fmt(margin, 2)}%`} />
        <ResultTile label="Markup" value={`${fmt(markup, 2)}%`} />
      </div>
    </div>
  );
}

function CurrencyManualTool() {
  const [amount, setAmount] = useState(100);
  const [fromCode, setFromCode] = useState('USD');
  const [toCode, setToCode] = useState('EUR');
  const [rate, setRate] = useState(0.92);

  const converted = amount * rate;

  const swap = () => {
    setFromCode(toCode);
    setToCode(fromCode);
    setRate(rate > 0 ? Number((1 / rate).toFixed(6)) : 1);
  };

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <p className="text-xs text-muted dark:text-stone-400">
        Manual-rate mode: ToolsLibrary never queries paid or external exchange-rate APIs. Enter any bank or reference rate you wish to convert with.
      </p>
      <div className="grid gap-4 items-end sm:grid-cols-4">
        <div><label className={labelClass}>Amount</label><input type="number" className={`${inputClass} font-mono`} value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
        <div><label className={labelClass}>From currency code</label><input className={`${inputClass} font-mono uppercase`} maxLength={5} value={fromCode} onChange={(e) => setFromCode(e.target.value.toUpperCase())} /></div>
        <div><label className={labelClass}>To currency code</label><input className={`${inputClass} font-mono uppercase`} maxLength={5} value={toCode} onChange={(e) => setToCode(e.target.value.toUpperCase())} /></div>
        <div><label className={labelClass}>Rate (1 {fromCode} = ? {toCode})</label><input type="number" step="0.0001" className={`${inputClass} font-mono`} value={rate} onChange={(e) => setRate(Number(e.target.value))} /></div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[220px]">
          <ResultTile label={`${fmt(amount, 2)} ${fromCode} equals`} value={`${fmt(converted, 2)} ${toCode}`} />
        </div>
        <button type="button" onClick={swap} className={secondaryBtnClass}>
          <ArrowLeftRight className="h-4 w-4" /> Invert pair
        </button>
      </div>
    </div>
  );
}
