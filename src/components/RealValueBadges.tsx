import React, { useState } from 'react';
import {
  HelpCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  Bit,
  ButtonId,
  BUTTON_CONFIG,
  bitsToButton,
  decodeStateName,
} from '../logic/gates';
import { GateGuideTab } from '../logic/guideGates';
export type { GateGuideTab };

export type BlockId = 'buttons' | 'encoder' | 'comparator' | 'memory' | 'output';

export interface BlockTheme {
  id: BlockId;
  number: number;
  name: string;
  friendlySubtitle: string;
  hex: string;
  pastelBg: string;
  pastelBorder: string;
  topBarBg: string;
  headerBg: string;
  headerText: string;
  tagBg: string;
  tagText: string;
}

/**
 * 5 Block Themes:
 * Buttons = Teal (#14B8A6)
 * Encoder = Sky Blue (#0EA5E9)
 * Comparator & MUX = Amber (#F59E0B)
 * Memory = Violet (#8B5CF6)
 * Lock / Alarm = Pink (#EC4899)  [Emerald #10B981 is reserved strictly for Wire = 1 and success]
 */
export const BLOCK_THEMES: Record<BlockId, BlockTheme> = {
  buttons: {
    id: 'buttons',
    number: 1,
    name: 'Buttons',
    friendlySubtitle: 'Where you press',
    hex: '#14B8A6',
    pastelBg: 'bg-teal-50/90',
    pastelBorder: 'border-teal-300',
    topBarBg: 'bg-[#14B8A6]',
    headerBg: 'bg-teal-100/90',
    headerText: 'text-teal-950',
    tagBg: 'bg-teal-100 border-teal-300',
    tagText: 'text-teal-900',
  },
  encoder: {
    id: 'encoder',
    number: 2,
    name: 'Encoder',
    friendlySubtitle: 'Turns letters into numbers',
    hex: '#0EA5E9',
    pastelBg: 'bg-sky-50/90',
    pastelBorder: 'border-sky-300',
    topBarBg: 'bg-[#0EA5E9]',
    headerBg: 'bg-sky-100/90',
    headerText: 'text-sky-950',
    tagBg: 'bg-sky-100 border-sky-300',
    tagText: 'text-sky-900',
  },
  comparator: {
    id: 'comparator',
    number: 3,
    name: 'Comparator',
    friendlySubtitle: 'Checks if you are right',
    hex: '#F59E0B',
    pastelBg: 'bg-amber-50/90',
    pastelBorder: 'border-amber-300',
    topBarBg: 'bg-[#F59E0B]',
    headerBg: 'bg-amber-100/90',
    headerText: 'text-amber-950',
    tagBg: 'bg-amber-100 border-amber-300',
    tagText: 'text-amber-900',
  },
  memory: {
    id: 'memory',
    number: 4,
    name: 'Memory',
    friendlySubtitle: 'Remembers your progress',
    hex: '#8B5CF6',
    pastelBg: 'bg-violet-50/90',
    pastelBorder: 'border-violet-300',
    topBarBg: 'bg-[#8B5CF6]',
    headerBg: 'bg-violet-100/90',
    headerText: 'text-violet-950',
    tagBg: 'bg-violet-100 border-violet-300',
    tagText: 'text-violet-900',
  },
  output: {
    id: 'output',
    number: 5,
    name: 'Lock / Alarm',
    friendlySubtitle: 'Shows the result',
    hex: '#EC4899',
    pastelBg: 'bg-pink-50/90',
    pastelBorder: 'border-pink-300',
    topBarBg: 'bg-[#EC4899]',
    headerBg: 'bg-pink-100/90',
    headerText: 'text-pink-950',
    tagBg: 'bg-pink-100 border-pink-300',
    tagText: 'text-pink-900',
  },
};

/**
 * SOLID filled circular letter badge with white text so a letter badge
 * can NEVER be confused with a pastel block colour.
 */
export const SolidLetterCircle: React.FC<{
  btn: ButtonId;
  size?: 'sm' | 'md';
}> = ({ btn, size = 'md' }) => {
  const cfg = BUTTON_CONFIG[btn];
  const sizeClass =
    size === 'sm'
      ? 'w-5 h-5 text-xs'
      : 'w-6 h-6 text-xs sm:text-sm';
  return (
    <span
      style={{ backgroundColor: cfg.hex }}
      className={`inline-flex items-center justify-center rounded-full text-white font-bold shadow-sm shrink-0 whitespace-nowrap leading-none ${sizeClass}`}
    >
      {btn}
    </span>
  );
};

/**
 * Formats a 2-bit digit as a SOLID circle letter + (bits) + [varName] badge.
 */
export const LetterBitsBadge: React.FC<{
  b1: Bit;
  b0: Bit;
  varName?: string;
  prefix?: string;
  isNone?: boolean;
  compact?: boolean;
}> = ({ b1, b0, varName, prefix, isNone = false, compact = false }) => {
  const letter = bitsToButton(b1, b0);

  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap align-middle">
      {prefix && (
        <span className="text-xs sm:text-sm text-slate-700 font-medium whitespace-nowrap shrink-0">
          {prefix}
        </span>
      )}
      {isNone ? (
        <span
          className={`inline-flex items-center justify-center gap-1.5 font-semibold rounded-full border border-slate-300 bg-slate-100 text-slate-700 whitespace-nowrap shrink-0 leading-none min-h-[24px] ${
            compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1 text-xs sm:text-sm'
          }`}
        >
          <span>None</span>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            ({b1}
            {b0})
          </span>
        </span>
      ) : (
        <span
          className={`inline-flex items-center justify-center gap-1.5 font-bold rounded-full border border-slate-200 bg-white text-slate-800 shadow-xs whitespace-nowrap shrink-0 leading-none min-h-[24px] ${
            compact ? 'pr-2.5 pl-1 py-0.5 text-xs' : 'pr-3 pl-1 py-0.5 text-xs sm:text-sm'
          }`}
        >
          <SolidLetterCircle btn={letter} size={compact ? 'sm' : 'md'} />
          <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
            ({b1}
            {b0})
          </span>
        </span>
      )}
      {varName && (
        <span className="inline-flex items-center font-mono text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap shrink-0 leading-none">
          [{varName}]
        </span>
      )}
    </span>
  );
};

/**
 * Plain-English description of state (Q2 Q1 Q0) + bits
 */
export function formatStateInWords(q2: Bit, q1: Bit, q0: Bit): {
  words: string;
  stateName: string;
  bits: string;
  stepIndex: number | null;
} {
  const stateName = decodeStateName(q2, q1, q0);
  const bits = `${q2}${q1}${q0}`;
  switch (stateName) {
    case 'S0':
      return {
        words: 'Step 1 of 4',
        stateName: 'S0',
        bits,
        stepIndex: 0,
      };
    case 'S1':
      return {
        words: 'Step 2 of 4',
        stateName: 'S1',
        bits,
        stepIndex: 1,
      };
    case 'S2':
      return {
        words: 'Step 3 of 4',
        stateName: 'S2',
        bits,
        stepIndex: 2,
      };
    case 'S3':
      return {
        words: 'Step 4 of 4',
        stateName: 'S3',
        bits,
        stepIndex: 3,
      };
    case 'UNLOCK':
      return {
        words: 'Unlocked',
        stateName: 'UNLOCK',
        bits,
        stepIndex: null,
      };
    case 'LOCKOUT':
      return {
        words: 'Locked Out',
        stateName: 'LOCKOUT',
        bits,
        stepIndex: null,
      };
  }
}

export function formatStrikesInWords(w1: Bit, w0: Bit): {
  count: number;
  words: string;
  bits: string;
} {
  const count = w1 * 2 + w0;
  const bits = `${w1}${w0}`;
  return {
    count,
    words: count === 1 ? '1 strike' : `${count} strikes`,
    bits,
  };
}

export const StateWordsBadge: React.FC<{
  q2: Bit;
  q1: Bit;
  q0: Bit;
  varName?: string;
}> = ({ q2, q1, q0, varName = 'Q2 Q1 Q0' }) => {
  const info = formatStateInWords(q2, q1, q0);
  const colorClass =
    info.stateName === 'UNLOCK'
      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
      : info.stateName === 'LOCKOUT'
      ? 'bg-rose-100 text-rose-900 border-rose-300'
      : 'bg-violet-100 text-violet-900 border-violet-300';

  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap align-middle">
      <span
        className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 leading-none min-h-[24px] ${colorClass}`}
      >
        <span>{info.words}</span>
        <span className="font-mono text-xs tabular-nums">
          ({info.stateName}&nbsp;=&nbsp;{info.bits})
        </span>
      </span>
      {varName && (
        <span className="inline-flex items-center font-mono text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap shrink-0 leading-none">
          [{varName}]
        </span>
      )}
    </span>
  );
};

export const StrikeWordsBadge: React.FC<{
  w1: Bit;
  w0: Bit;
  varName?: string;
}> = ({ w1, w0, varName = 'W1 W0' }) => {
  const info = formatStrikesInWords(w1, w0);
  const colorClass =
    info.count === 0
      ? 'bg-slate-100 text-slate-700 border-slate-300'
      : 'bg-rose-100 text-rose-900 border-rose-300';

  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap align-middle">
      <span
        className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 leading-none min-h-[24px] ${colorClass}`}
      >
        <span>{info.words}</span>
        <span className="font-mono text-xs tabular-nums">
          (W&nbsp;=&nbsp;{info.bits})
        </span>
      </span>
      {varName && (
        <span className="inline-flex items-center font-mono text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap shrink-0 leading-none">
          [{varName}]
        </span>
      )}
    </span>
  );
};

export const BitPill: React.FC<{
  bit: Bit;
  label?: string;
}> = ({ bit, label }) => (
  <span
    className={`inline-flex items-center justify-center gap-1 font-mono text-xs font-bold px-2.5 py-1 rounded-full border transition-colors whitespace-nowrap shrink-0 leading-none min-h-[24px] min-w-[28px] tabular-nums align-middle ${
      bit === 1
        ? 'bg-emerald-100 text-emerald-900 border-emerald-400 shadow-xs'
        : 'bg-slate-100 text-slate-600 border-slate-300'
    }`}
  >
    {label && <span className="text-slate-600 font-medium">{label}:</span>}
    <span>{bit}</span>
  </span>
);

export const YouAreHereBadge: React.FC = () => (
  <span className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold shadow-xs whitespace-nowrap shrink-0 leading-none min-h-[24px]">
    <span>&larr;&nbsp;You are here</span>
  </span>
);

// ============================================================================
// Technical Term "?" Tooltip & Collapsible Gate Guide Legend
// ============================================================================

export const GLOSSARY_TERMS: Record<string, string> = {
  'flip-flop':
    'D Flip-Flop: A 1-bit memory box that copies its waiting input (D) to its output (Q) at the exact moment the clock ticks.',
  MUX: 'Multiplexer (MUX): A digital selector switch that picks which secret code digit the lock expects at the current step.',
  decoder:
    '2-to-4 Decoder: Reads the 2-bit step number and turns ON exactly one of the 4 step wires (D0, D1, D2, or D3).',
  XNOR: 'XNOR Gate: The "Twins Detector"—outputs 1 only when both inputs are identical (both 0 or both 1).',
  XOR: 'XOR Gate: The "Difference Detector"—outputs 1 only when its two inputs are different.',
  AND: 'AND Gate: Outputs 1 only if ALL of its inputs are 1.',
  OR: 'OR Gate: Outputs 1 if ANY of its inputs is 1.',
  NOT: 'NOT Gate (Inverter): Flips a bit—turns 1 into 0, and 0 into 1.',
  'clock edge':
    'Clock Edge: The instant "snapshot" tick (triggered when K = 1) when all 5 flip-flops save their new values together.',
  state:
    'State (Q2 Q1 Q0): A 3-bit code stored in memory that tracks which step of the combination you are on.',
  encoder:
    'Encoder: Translates one pressed button (A, B, C, or D) into a 2-bit binary number (00, 01, 10, or 11).',
  'one-hot':
    'One-Hot Signals: Four separate wires (A, B, C, D) where only one wire turns ON (1) when you press a button, while the other three stay OFF (0).',
};

export const TermTooltip: React.FC<{
  term: keyof typeof GLOSSARY_TERMS;
  label?: string;
}> = ({ term, label }) => {
  const [open, setOpen] = useState(false);
  const definition = GLOSSARY_TERMS[term] || '';

  return (
    <span className="relative inline-flex items-center gap-1 align-baseline">
      <span className="font-semibold underline decoration-dotted decoration-slate-400 underline-offset-2">
        {label || term}
      </span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        aria-label={`Definition of ${term}`}
        className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px] font-bold cursor-pointer shrink-0 leading-none"
      >
        ?
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 sm:w-64 max-w-[85vw] p-2.5 rounded-xl bg-slate-900 text-white text-xs font-normal leading-snug shadow-xl z-50 pointer-events-none"
        >
          {definition}
        </span>
      )}
    </span>
  );
};

export const GateGuideDrawer: React.FC<{
  onOpenGateGuide?: (gate?: GateGuideTab) => void;
}> = ({ onOpenGateGuide }) => {
  return (
    <button
      type="button"
      onClick={() => onOpenGateGuide?.('AND')}
      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-xs font-bold text-indigo-950 shadow-2xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
    >
      <BookOpen className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
      <span>Gate guide</span>
    </button>
  );
};

/**
 * Detects clicks/taps on any gate symbol or gate label inside a circuit SVG diagram
 * and opens the Gate Guide Modal directly on that gate's tab.
 */
export function classifyGateText(rawText: string): GateGuideTab | null {
  const upper = rawText.trim().toUpperCase();
  if (!upper) return null;
  if (upper.includes('XNOR')) return 'XNOR';
  if (upper.includes('XOR')) return 'XOR';
  if (
    upper.includes('D-FF') ||
    upper.startsWith('FF ') ||
    upper.includes('FLIP-FLOP')
  ) {
    return 'DFF';
  }
  if (upper === 'NOT' || upper.startsWith('NOT ') || upper.includes('INV')) {
    return 'NOT';
  }
  if (
    upper === 'AND' ||
    upper.startsWith('AND ') ||
    upper.includes('AND(') ||
    upper.includes('4-TO-1 MUX') ||
    upper.includes('DECODER')
  ) {
    return 'AND';
  }
  if (
    upper === 'OR' ||
    upper.startsWith('OR ') ||
    upper.startsWith('OR(') ||
    upper.includes('OR4')
  ) {
    return 'OR';
  }
  return null;
}

export function handleSvgDiagramGateClick(
  e: React.MouseEvent<SVGSVGElement>,
  onOpenGateGuide?: (gate: GateGuideTab) => void
): void {
  if (!onOpenGateGuide) return;
  const target = e.target as Element | null;
  if (!target) return;

  // 1. Check explicit data-gate attribute on target or ancestor
  const explicitGateEl = target.closest('[data-gate]');
  if (explicitGateEl) {
    const attr = explicitGateEl.getAttribute('data-gate') as GateGuideTab | null;
    if (attr) {
      e.stopPropagation();
      onOpenGateGuide(attr);
      return;
    }
  }

  // 2. Check if user clicked directly on a <text> label for a gate
  if (target.tagName.toLowerCase() === 'text') {
    const directMatch = classifyGateText(target.textContent || '');
    if (directMatch) {
      e.stopPropagation();
      onOpenGateGuide(directMatch);
      return;
    }
  }

  // 3. Check if user clicked a gate body (<path>, <rect>, <circle>) near a gate <text> label
  const tag = target.tagName.toLowerCase();
  if (tag === 'path' || tag === 'rect' || tag === 'circle') {
    const svg = e.currentTarget;
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());

      const texts = Array.from(svg.querySelectorAll('text'));
      let bestGate: GateGuideTab | null = null;
      let bestDist = 48; // Max SVG coordinate radius around gate symbol center

      for (const t of texts) {
        const gType = classifyGateText(t.textContent || '');
        if (!gType) continue;
        const tx = parseFloat(t.getAttribute('x') || 'NaN');
        const ty = parseFloat(t.getAttribute('y') || 'NaN');
        if (Number.isNaN(tx) || Number.isNaN(ty)) continue;
        const dist = Math.hypot(svgPt.x - tx, svgPt.y - ty);
        if (dist < bestDist) {
          bestDist = dist;
          bestGate = gType;
        }
      }

      if (bestGate) {
        e.stopPropagation();
        onOpenGateGuide(bestGate);
      }
    }
  }
}

// ============================================================================
// Reusable Light-Canvas SVG Wire & Badge Drawing Helpers
// ============================================================================

/**
 * ON (1) wire: bright emerald (#10B981), solid, thicker (3.5px).
 * OFF (0) wire: darker cool grey (#94A3B8, >= 3:1 contrast on white), thinner (2px) and dashed.
 */
export function wireColor(bit: Bit): string {
  return bit === 1 ? '#10B981' : '#94A3B8';
}

export function wireStrokeWidth(bit: Bit): number {
  return bit === 1 ? 3.5 : 2;
}

export function wireDashArray(bit: Bit): string | undefined {
  return bit === 1 ? undefined : '5 4';
}

/**
 * Renders a wire path that is solid + glowing emerald + moving dot overlay when bit === 1,
 * and thinner + dashed #94A3B8 cool grey when bit === 0.
 */
export const SvgFriendlyWire: React.FC<{
  d: string;
  bit: Bit;
}> = ({ d, bit }) => (
  <g>
    {bit === 1 && (
      <path
        d={d}
        stroke="#10B981"
        strokeOpacity="0.25"
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
      />
    )}
    <path
      d={d}
      stroke={wireColor(bit)}
      strokeWidth={wireStrokeWidth(bit)}
      strokeDasharray={wireDashArray(bit)}
      strokeLinecap="round"
      fill="none"
    />
    {bit === 1 && (
      <path
        d={d}
        stroke="#ECFDF5"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
        className="animate-signal-flow"
      />
    )}
  </g>
);

export const SvgBitBadge: React.FC<{
  x: number;
  y: number;
  bit: Bit;
  label?: string;
  width?: number;
}> = ({ x, y, bit, label, width }) => {
  const text = label ? `${label}:${bit}` : `${bit}`;
  const w = width ?? (label ? Math.max(22, Math.round(text.length * 7.8 + 14)) : 22);
  return (
    <g transform={`translate(${x - w / 2}, ${y - 11})`}>
      <rect
        width={w}
        height="22"
        rx="11"
        fill={bit === 1 ? '#D1FAE5' : '#F1F5F9'}
        stroke={bit === 1 ? '#059669' : '#64748B'}
        strokeWidth="1.5"
      />
      <text
        x={w / 2}
        y="15"
        textAnchor="middle"
        className="font-mono text-[10px] font-bold"
        fill={bit === 1 ? '#065F46' : '#334155'}
      >
        {text}
      </text>
    </g>
  );
};

/**
 * Draws a solid filled circle with white letter inside an SVG diagram
 */
export const SvgSolidLetterNode: React.FC<{
  cx: number;
  cy: number;
  btn: ButtonId;
  r?: number;
}> = ({ cx, cy, btn, r = 11 }) => {
  const cfg = BUTTON_CONFIG[btn];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={cfg.hex} />
      <text
        x={cx}
        y={cy + 4}
        textAnchor="middle"
        className="font-sans text-[11px] font-bold"
        fill="#FFFFFF"
      >
        {btn}
      </text>
    </g>
  );
};
