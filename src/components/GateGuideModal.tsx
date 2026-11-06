import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  BookOpen,
  Boxes,
  Sigma,
  Table2,
  Cpu,
  SlidersHorizontal,
  Puzzle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { Bit } from '../logic/gates';
import {
  GateGuideTab,
  GATE_GUIDE_TABS,
  guideNOT,
  guideAND,
  guideOR,
  guideXOR,
  guideXNOR,
  guideNandNOT,
  guideNandAND,
  guideNandOR,
  guideNandXOR,
  guideNandXNOR,
  evaluateGatedDLatch,
  stepMasterSlaveDFF,
} from '../logic/guideGates';
import {
  BlockId,
  BLOCK_THEMES,
  BitPill,
  YouAreHereBadge,
  SvgFriendlyWire,
  SvgBitBadge,
  wireColor,
} from './RealValueBadges';

export interface GateGuideModalProps {
  isOpen: boolean;
  initialGate?: GateGuideTab;
  onClose: () => void;
  onJumpToBlock?: (blockId: BlockId) => void;
}

interface GateThemeConfig {
  id: GateGuideTab;
  shortName: string;
  fullTitle: string;
  subtitle: string;
  hex: string;
  headerGradient: string;
  modalGlow: string;
  activeTabClass: string;
  inactiveTabClass: string;
  sectionBg: string;
  sectionBorder: string;
  sectionLeftBorder: string;
  iconCircleClass: string;
  tableHeaderClass: string;
  zebraRowClass: string;
  analogyBg: string;
  gateShapeFill: string;
}

/**
 * Dedicated 6-Gate Colour Palette:
 * Separate from keypad colours, block colours (zero Amber), Emerald (#10B981 wire=1), and Red (#EF4444 strikes).
 * All header gradients maintain >= 4.5:1 contrast with white text on BOTH stops.
 */
export const GATE_THEMES: Record<GateGuideTab, GateThemeConfig> = {
  NOT: {
    id: 'NOT',
    shortName: 'NOT',
    fullTitle: 'The NOT Gate (Inverter)',
    subtitle: 'Flips 1 into 0, and 0 into 1',
    hex: '#64748B',
    headerGradient: 'from-slate-800 to-slate-700',
    modalGlow: 'shadow-[0_25px_70px_rgba(100,116,139,0.45)] border-slate-400',
    activeTabClass:
      'bg-slate-700 text-white border-slate-800 shadow-md scale-[1.03]',
    inactiveTabClass:
      'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200',
    sectionBg: 'bg-slate-50/90',
    sectionBorder: 'border-slate-300',
    sectionLeftBorder: 'border-l-[#64748B]',
    iconCircleClass: 'bg-slate-200 text-slate-800',
    tableHeaderClass: 'bg-slate-700 text-white',
    zebraRowClass: 'bg-slate-100/70',
    analogyBg: 'bg-slate-100 border-slate-300 text-slate-900',
    gateShapeFill: '#F1F5F9',
  },
  AND: {
    id: 'AND',
    shortName: 'AND',
    fullTitle: 'The AND Gate',
    subtitle: 'Outputs 1 only when BOTH inputs are 1',
    hex: '#F97316',
    headerGradient: 'from-orange-800 to-orange-700',
    modalGlow: 'shadow-[0_25px_70px_rgba(249,115,22,0.4)] border-orange-400',
    activeTabClass:
      'bg-orange-700 text-white border-orange-800 shadow-md scale-[1.03]',
    inactiveTabClass:
      'bg-orange-50 text-orange-950 border-orange-300 hover:bg-orange-100',
    sectionBg: 'bg-orange-50/70',
    sectionBorder: 'border-orange-300',
    sectionLeftBorder: 'border-l-[#F97316]',
    iconCircleClass: 'bg-orange-100 text-orange-900',
    tableHeaderClass: 'bg-orange-800 text-white',
    zebraRowClass: 'bg-orange-50/90',
    analogyBg: 'bg-orange-100/80 border-orange-300 text-orange-950',
    gateShapeFill: '#FFF7ED',
  },
  OR: {
    id: 'OR',
    shortName: 'OR',
    fullTitle: 'The OR Gate',
    subtitle: 'Outputs 1 when ANY input is 1',
    hex: '#06B6D4',
    headerGradient: 'from-cyan-800 to-cyan-700',
    modalGlow: 'shadow-[0_25px_70px_rgba(6,182,212,0.4)] border-cyan-400',
    activeTabClass:
      'bg-cyan-700 text-white border-cyan-800 shadow-md scale-[1.03]',
    inactiveTabClass:
      'bg-cyan-50 text-cyan-950 border-cyan-300 hover:bg-cyan-100',
    sectionBg: 'bg-cyan-50/70',
    sectionBorder: 'border-cyan-300',
    sectionLeftBorder: 'border-l-[#06B6D4]',
    iconCircleClass: 'bg-cyan-100 text-cyan-900',
    tableHeaderClass: 'bg-cyan-800 text-white',
    zebraRowClass: 'bg-cyan-50/90',
    analogyBg: 'bg-cyan-100/80 border-cyan-300 text-cyan-950',
    gateShapeFill: '#ECFEFF',
  },
  XOR: {
    id: 'XOR',
    shortName: 'XOR',
    fullTitle: 'The XOR Gate (Exclusive OR)',
    subtitle: 'Outputs 1 only when the two inputs are DIFFERENT',
    hex: '#D946EF',
    headerGradient: 'from-fuchsia-800 to-fuchsia-700',
    modalGlow: 'shadow-[0_25px_70px_rgba(217,70,239,0.4)] border-fuchsia-400',
    activeTabClass:
      'bg-fuchsia-700 text-white border-fuchsia-800 shadow-md scale-[1.03]',
    inactiveTabClass:
      'bg-fuchsia-50 text-fuchsia-950 border-fuchsia-300 hover:bg-fuchsia-100',
    sectionBg: 'bg-fuchsia-50/70',
    sectionBorder: 'border-fuchsia-300',
    sectionLeftBorder: 'border-l-[#D946EF]',
    iconCircleClass: 'bg-fuchsia-100 text-fuchsia-900',
    tableHeaderClass: 'bg-fuchsia-800 text-white',
    zebraRowClass: 'bg-fuchsia-50/90',
    analogyBg: 'bg-fuchsia-100/80 border-fuchsia-300 text-fuchsia-950',
    gateShapeFill: '#FDF4FF',
  },
  XNOR: {
    id: 'XNOR',
    shortName: 'XNOR',
    fullTitle: 'The XNOR Gate (Equality Detector)',
    subtitle: 'Outputs 1 only when both inputs are IDENTICAL twins',
    hex: '#4F46E5',
    headerGradient: 'from-indigo-800 to-indigo-700',
    modalGlow: 'shadow-[0_25px_70px_rgba(79,70,229,0.4)] border-indigo-400',
    activeTabClass:
      'bg-indigo-700 text-white border-indigo-800 shadow-md scale-[1.03]',
    inactiveTabClass:
      'bg-indigo-50 text-indigo-950 border-indigo-300 hover:bg-indigo-100',
    sectionBg: 'bg-indigo-50/70',
    sectionBorder: 'border-indigo-300',
    sectionLeftBorder: 'border-l-[#4F46E5]',
    iconCircleClass: 'bg-indigo-100 text-indigo-900',
    tableHeaderClass: 'bg-indigo-800 text-white',
    zebraRowClass: 'bg-indigo-50/90',
    analogyBg: 'bg-indigo-100/80 border-indigo-300 text-indigo-950',
    gateShapeFill: '#EEF2FF',
  },
  DFF: {
    id: 'DFF',
    shortName: 'D Flip-Flop',
    fullTitle: 'The D Flip-Flop (1-Bit Memory)',
    subtitle: 'Copies waiting D into saved Q on the rising clock tick',
    hex: '#1E40AF',
    headerGradient: 'from-blue-900 to-blue-800',
    modalGlow: 'shadow-[0_25px_70px_rgba(30,64,175,0.45)] border-blue-400',
    activeTabClass:
      'bg-blue-800 text-white border-blue-900 shadow-md scale-[1.03]',
    inactiveTabClass:
      'bg-blue-50 text-blue-950 border-blue-300 hover:bg-blue-100',
    sectionBg: 'bg-blue-50/70',
    sectionBorder: 'border-blue-300',
    sectionLeftBorder: 'border-l-[#1E40AF]',
    iconCircleClass: 'bg-blue-100 text-blue-900',
    tableHeaderClass: 'bg-blue-900 text-white',
    zebraRowClass: 'bg-blue-50/90',
    analogyBg: 'bg-blue-100/80 border-blue-300 text-blue-950',
    gateShapeFill: '#EFF6FF',
  },
};

/**
 * Small Gate Symbol SVG Icon used in the chunky pill tabs and header badge
 */
const MiniGateIcon: React.FC<{
  gate: GateGuideTab;
  className?: string;
}> = ({ gate, className = 'w-6 h-5' }) => {
  switch (gate) {
    case 'NOT':
      return (
        <svg viewBox="0 0 36 24" className={className} fill="none">
          <path
            d="M 4 4 L 24 12 L 4 20 Z"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle
            cx="28"
            cy="12"
            r="3.2"
            stroke="currentColor"
            strokeWidth="2.4"
          />
        </svg>
      );
    case 'AND':
      return (
        <svg viewBox="0 0 36 24" className={className} fill="none">
          <path
            d="M 5 4 L 18 4 A 8 8 0 0 1 18 20 L 5 20 Z"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'OR':
      return (
        <svg viewBox="0 0 36 24" className={className} fill="none">
          <path
            d="M 4 4 C 14 4, 23 7, 30 12 C 23 17, 14 20, 4 20 Q 10 12 4 4 Z"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'XOR':
      return (
        <svg viewBox="0 0 36 24" className={className} fill="none">
          <path
            d="M 2 4 Q 8 12 2 20"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 7 4 C 17 4, 25 7, 32 12 C 25 17, 17 20, 7 20 Q 13 12 7 4 Z"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'XNOR':
      return (
        <svg viewBox="0 0 40 24" className={className} fill="none">
          <path
            d="M 2 4 Q 7 12 2 20"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 6 4 C 15 4, 22 7, 28 12 C 22 17, 15 20, 6 20 Q 12 12 6 4 Z"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle
            cx="32.5"
            cy="12"
            r="3"
            stroke="currentColor"
            strokeWidth="2.2"
          />
        </svg>
      );
    case 'DFF':
      return (
        <svg viewBox="0 0 36 24" className={className} fill="none">
          <rect
            x="5"
            y="3"
            width="26"
            height="18"
            rx="3"
            stroke="currentColor"
            strokeWidth="2.4"
          />
          <path
            d="M 5 14 L 11 17 L 5 20"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

/**
 * Collapsible Section Card Wrapper with Gate Tint, Thick Left Border, and Round Icon
 */
const SectionCard: React.FC<{
  title: string;
  stepLetter: string;
  icon: React.ReactNode;
  theme: GateThemeConfig;
  defaultOpenMobile?: boolean;
  children: React.ReactNode;
}> = ({
  title,
  stepLetter,
  icon,
  theme,
  defaultOpenMobile = true,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(defaultOpenMobile);

  return (
    <div
      className={`rounded-2xl ${theme.sectionBg} border ${theme.sectionBorder} border-l-4 ${theme.sectionLeftBorder} shadow-xs overflow-hidden transition-colors`}
    >
      <button
        type="button"
        onClick={() => setMobileOpen((o) => !o)}
        className="w-full px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3 text-left sm:cursor-default"
      >
        <div className="flex items-center gap-2.5">
          <span
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 font-bold text-xs ${theme.iconCircleClass}`}
          >
            {icon}
          </span>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Section {stepLetter}
            </span>
            <h4 className="text-sm sm:text-base font-bold text-slate-900">
              {title}
            </h4>
          </div>
        </div>
        <span className="sm:hidden text-slate-500">
          {mobileOpen ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </button>

      <div
        className={`px-4 pb-4 sm:px-5 sm:pb-5 ${
          mobileOpen ? 'block' : 'hidden sm:block'
        }`}
      >
        {children}
      </div>
    </div>
  );
};

/**
 * Exact Gate-to-Block Mapping verified strictly against src/logic/gates.ts
 */
const WHERE_SAFELOCK_USES_GATE: Record<
  GateGuideTab,
  Array<{
    blockId: BlockId;
    title: string;
    detail: string;
  }>
> = {
  NOT: [
    {
      blockId: 'comparator',
      title: '2-to-4 Step Decoder Inverters',
      detail:
        'Two NOT gates invert state bits Q1 and Q0 (notQ1 = NOT(Q1), notQ0 = NOT(Q0)) so the decoder can select step lines D0, D1, D2, or D3.',
    },
    {
      blockId: 'memory',
      title: 'Active Mode (ACT) & Wrong-Press Inverters',
      detail:
        'Computes ACT = NOT(Q2) to check if the lock is still in steps S0–S3, notM = NOT(MATCH) to detect a wrong button press, and notW0 = NOT(W0) for 2-strike detection.',
    },
    {
      blockId: 'output',
      title: 'Unlock State Decoder (100)',
      detail:
        'Flips Q0 into NOT(Q0) so UNLOCK = AND(Q2, NOT(Q0)) turns ON for state 100 (Unlocked) and stays OFF for state 101 (Lockout).',
    },
  ],
  AND: [
    {
      blockId: 'comparator',
      title: 'Step Decoder, 4-to-1 MUX & Final MATCH Gate',
      detail:
        '4 AND gates decode the current step (D0..D3), 8 AND gates select the expected passcode bits in the MUX, and 1 AND gate combines Eq1 and Eq0 into MATCH = AND(Eq1, Eq0).',
    },
    {
      blockId: 'memory',
      title: 'Next-State & Strike Increment Logic',
      detail:
        'Gates the next-state and strike transitions with ACT (e.g., wrongPulse = AND(ACT, NOT(MATCH)), L2 = AND(W1, NOT(W0)), and Q1⁺ = AND(ACT, MATCH, XOR(Q1, Q0))).',
    },
    {
      blockId: 'output',
      title: 'Unlock, Alarm & 3rd Strike Shield',
      detail:
        'Computes UNLOCK = AND(Q2, NOT(Q0)), LOCKOUT = AND(Q2, Q0), and the 3rd strike shield light strike3Led = AND(W1, W0).',
    },
  ],
  OR: [
    {
      blockId: 'buttons',
      title: 'Key-Detect Clock Enable Tree (K)',
      detail:
        'Combines all 4 button wires (K = OR(A, B, C, D)) so pressing any button turns K = 1 ON and triggers one clock tick.',
    },
    {
      blockId: 'encoder',
      title: '4-to-2 Binary Keypad Encoder',
      detail:
        'Two OR gates turn your pressed button into a 2-bit code: I1 = OR(C, D) for the left bit and I0 = OR(B, D) for the right bit.',
    },
    {
      blockId: 'comparator',
      title: '4-to-1 Multiplexer OR-Plane',
      detail:
        'Two 4-input OR trees merge the selected passcode slot wires into the expected code bits E1 and E0.',
    },
    {
      blockId: 'memory',
      title: 'Next-State & Strike Hold Terms',
      detail:
        'Combines transition conditions for Q2⁺, Q0⁺, and holds the MSB strike bit W1⁺ = OR(W1, AND(wrongPulse, W0)).',
    },
    {
      blockId: 'output',
      title: 'First Strike Shield Light',
      detail:
        'Turns ON the 1st strike shield (strike1Led = OR(W1, W0)) whenever you have 1, 2, or 3 strikes.',
    },
  ],
  XOR: [
    {
      blockId: 'memory',
      title: 'State Counter Bit 1 & Strike Counter Bit 0',
      detail:
        'Two XOR gates live in Memory: XOR(Q1, Q0) toggles the middle state bit when advancing through steps S0→S1→S2→S3, and W0⁺ = XOR(W0, wrongPulse) flips the right-hand strike bit on each wrong press.',
    },
  ],
  XNOR: [
    {
      blockId: 'comparator',
      title: '2-Bit Passcode Equality Comparator',
      detail:
        'Two XNOR gates compare your pressed button against the expected passcode digit bit by bit: Eq1 = XNOR(I1, E1) checks the left bit and Eq0 = XNOR(I0, E0) checks the right bit.',
    },
  ],
  DFF: [
    {
      blockId: 'memory',
      title: 'The 5 State & Strike Memory Flip-Flops',
      detail:
        'Three D Flip-Flops (Q2, Q1, Q0) remember which step of the combination you are on, and two D Flip-Flops (W1, W0) remember how many strikes you have. All 5 update together on the rising clock tick when K = 1.',
    },
  ],
};

export const GateGuideModal: React.FC<GateGuideModalProps> = ({
  isOpen,
  initialGate = 'AND',
  onClose,
  onJumpToBlock,
}) => {
  const [selectedGate, setSelectedGate] = useState<GateGuideTab>(initialGate);

  // Local "Try it" state (completely independent of SafeLock's circuit state)
  const [inputA, setInputA] = useState<Bit>(1);
  const [inputB, setInputB] = useState<Bit>(1);

  // Local D Flip-Flop "Try it" state
  const [dffD, setDffD] = useState<Bit>(1);
  const [dffClk, setDffClk] = useState<Bit>(0);
  const [dffMasterQ, setDffMasterQ] = useState<Bit>(1);
  const [dffSlaveQ, setDffSlaveQ] = useState<Bit>(0);
  const [dffLastAction, setDffLastAction] = useState<
    'rising_edge' | 'hold_low' | 'hold_high' | 'falling_edge'
  >('hold_low');
  const [outputPulseKey, setOutputPulseKey] = useState<number>(0);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  // Sync selected tab when modal opens with a specific gate
  useEffect(() => {
    if (isOpen && initialGate) {
      setSelectedGate(initialGate);
    }
  }, [isOpen, initialGate]);

  // Focus management & isolated Escape key listener (Correction 3)
  useEffect(() => {
    if (!isOpen) return;

    previousActiveElementRef.current =
      document.activeElement as HTMLElement | null;

    // Focus the close button on open
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown, true);
      // Restore focus to opener
      if (
        previousActiveElementRef.current &&
        typeof previousActiveElementRef.current.focus === 'function'
      ) {
        previousActiveElementRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const theme = GATE_THEMES[selectedGate];

  // Handlers for D Flip-Flop local playground
  const handleToggleDffD = () => {
    const nextD: Bit = dffD === 1 ? 0 : 1;
    setDffD(nextD);
    const nextState = stepMasterSlaveDFF(
      dffClk,
      dffClk,
      nextD,
      dffMasterQ,
      dffSlaveQ
    );
    setDffMasterQ(nextState.masterQ);
    setDffSlaveQ(nextState.slaveQ);
    setDffLastAction(dffClk === 0 ? 'hold_low' : 'hold_high');
  };

  const handleToggleDffClk = () => {
    const nextClk: Bit = dffClk === 1 ? 0 : 1;
    const nextState = stepMasterSlaveDFF(
      dffClk,
      nextClk,
      dffD,
      dffMasterQ,
      dffSlaveQ
    );
    setDffClk(nextClk);
    setDffMasterQ(nextState.masterQ);
    setDffSlaveQ(nextState.slaveQ);
    setDffLastAction(nextClk === 1 ? 'rising_edge' : 'falling_edge');
    if (nextState.didLatchEdge) {
      setOutputPulseKey((k) => k + 1);
    }
  };

  const handleTickRisingEdge = () => {
    // Perform a clean 0 -> 1 rising clock edge so Master captures D and Slave copies Master to Q
    const lowState = stepMasterSlaveDFF(0, 0, dffD, dffMasterQ, dffSlaveQ);
    const edgeState = stepMasterSlaveDFF(
      0,
      1,
      dffD,
      lowState.masterQ,
      dffSlaveQ
    );
    setDffClk(1);
    setDffMasterQ(edgeState.masterQ);
    setDffSlaveQ(edgeState.slaveQ);
    setDffLastAction('rising_edge');
    setOutputPulseKey((k) => k + 1);
  };

  // Compute live outputs from src/logic/guideGates.ts for the selected gate
  const notOut = guideNOT(inputA);
  const nandNot = guideNandNOT(inputA);

  const andOut = guideAND(inputA, inputB);
  const nandAnd = guideNandAND(inputA, inputB);

  const orOut = guideOR(inputA, inputB);
  const nandOr = guideNandOR(inputA, inputB);

  const xorWires = guideXOR(inputA, inputB);
  const nandXor = guideNandXOR(inputA, inputB);

  const xnorWires = guideXNOR(inputA, inputB);
  const nandXnor = guideNandXNOR(inputA, inputB);

  const dffLatchWires = evaluateGatedDLatch(
    dffD,
    dffClk === 0 ? 1 : 0,
    dffMasterQ
  );

  const currentCombinationalOutput: Bit =
    selectedGate === 'NOT'
      ? notOut
      : selectedGate === 'AND'
      ? andOut
      : selectedGate === 'OR'
      ? orOut
      : selectedGate === 'XOR'
      ? xorWires.Y
      : selectedGate === 'XNOR'
      ? xnorWires.Y
      : dffSlaveQ;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center sm:p-4 bg-slate-950/65 backdrop-blur-xs motion-safe: transition-opacity"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      {/* Modal Sheet Container */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gate-guide-modal-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-5xl bg-[#FFFDF9] sm:rounded-3xl border-2 overflow-hidden flex flex-col motion-safe:transition-all motion-safe:duration-200 ${theme.modalGlow}`}
      >
        {/* 1. Pinned High-Contrast Gradient Header Band */}
        <div
          className={`bg-gradient-to-r ${theme.headerGradient} text-white px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3 shrink-0`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 shadow-inner">
              <MiniGateIcon
                gate={selectedGate}
                className="w-7 h-6 text-white"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                  Interactive Gate Guide
                </span>
              </div>
              <h2
                id="gate-guide-modal-title"
                className="text-base sm:text-xl font-bold tracking-tight truncate mt-0.5"
              >
                {theme.fullTitle}
              </h2>
              <p className="text-xs sm:text-sm text-white/90 truncate">
                {theme.subtitle}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close Gate Guide"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Generic Input Note Banner */}
        <div className="px-4 py-2 sm:px-6 bg-slate-100 border-b border-slate-200 text-xs sm:text-sm text-slate-700 font-medium flex items-center justify-between gap-2 shrink-0">
          <span>
            💡{' '}
            <strong>
              These inputs A and B are just generic gate inputs, not the keypad
              buttons.
            </strong>
          </span>
          <span className="hidden md:inline text-xs text-slate-500">
            Press Esc or click outside to close
          </span>
        </div>

        {/* Mobile Horizontal Scrollable Pill Tabs (Pinned below header on phones) */}
        <div
          role="tablist"
          aria-label="Logic gates"
          className="md:hidden px-3 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto shrink-0"
        >
          {GATE_GUIDE_TABS.map((tabId) => {
            const tabTheme = GATE_THEMES[tabId];
            const isSelected = selectedGate === tabId;
            return (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedGate(tabId)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? tabTheme.activeTabClass
                    : tabTheme.inactiveTabClass
                }`}
              >
                <MiniGateIcon gate={tabId} className="w-4 h-3.5 shrink-0" />
                <span>{tabTheme.shortName}</span>
              </button>
            );
          })}
        </div>

        {/* Main Body: Desktop Left Sidebar Tabs + Right Scrollable Content */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Desktop Left Sidebar Chunky Pill Tabs */}
          <div
            role="tablist"
            aria-label="Logic gates"
            className="hidden md:flex flex-col gap-2.5 w-52 p-4 bg-slate-50 border-r border-slate-200 shrink-0 overflow-y-auto"
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
              6 Building Blocks
            </div>
            {GATE_GUIDE_TABS.map((tabId) => {
              const tabTheme = GATE_THEMES[tabId];
              const isSelected = selectedGate === tabId;
              return (
                <button
                  key={tabId}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedGate(tabId)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-3 rounded-2xl text-sm font-bold border text-left transition-all cursor-pointer ${
                    isSelected
                      ? tabTheme.activeTabClass
                      : tabTheme.inactiveTabClass
                  }`}
                >
                  <MiniGateIcon gate={tabId} className="w-5 h-4 shrink-0" />
                  <span className="truncate">{tabTheme.shortName}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable 7-Section Gate Page */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-slate-800">
            {/* ============================================================= */}
            {/* SECTION (a): DEFINITION & SPEECH-BUBBLE ANALOGY               */}
            {/* ============================================================= */}
            <SectionCard
              stepLetter="a"
              title="Definition & Everyday Analogy"
              icon={<BookOpen className="w-4 h-4" />}
              theme={theme}
            >
              <div className="space-y-3 text-sm sm:text-base leading-relaxed">
                {selectedGate === 'NOT' && (
                  <>
                    <p>
                      A <strong>NOT gate</strong> (also called an{' '}
                      <strong>inverter</strong>) is the simplest logic gate of
                      all: it has just <strong>one input</strong> and{' '}
                      <strong>one output</strong>. Whatever bit goes in, the
                      exact opposite bit comes out!
                    </p>
                    <p>
                      When input <strong>A is 0 (OFF)</strong>, output{' '}
                      <strong>Y is 1 (ON)</strong>. When input{' '}
                      <strong>A is 1 (ON)</strong>, output{' '}
                      <strong>Y is 0 (OFF)</strong>.
                    </p>
                    <div
                      className={`rounded-2xl p-3.5 border ${theme.analogyBg} flex items-start gap-3 text-sm`}
                    >
                      <span className="text-xl shrink-0" aria-hidden="true">
                        🚦
                      </span>
                      <div>
                        <strong>Everyday analogy:</strong> Think of a hotel{' '}
                        <em>&ldquo;Do Not Disturb&rdquo;</em> sign — when the
                        sign is ON (1), knocking is OFF (0); when the sign is
                        OFF (0), knocking is allowed (1).
                      </div>
                    </div>
                  </>
                )}

                {selectedGate === 'AND' && (
                  <>
                    <p>
                      An <strong>AND gate</strong> is the strict{' '}
                      <strong>&ldquo;all-or-nothing&rdquo;</strong> gate. It
                      checks whether <strong>every single input is 1</strong> at
                      the same time.
                    </p>
                    <p>
                      If both <strong>A = 1</strong> and <strong>B = 1</strong>,
                      the output <strong>Y turns ON (1)</strong>. If either
                      input is 0 (or both are 0), the output stays{' '}
                      <strong>0 (OFF)</strong>.
                    </p>
                    <div
                      className={`rounded-2xl p-3.5 border ${theme.analogyBg} flex items-start gap-3 text-sm`}
                    >
                      <span className="text-xl shrink-0" aria-hidden="true">
                        🔑
                      </span>
                      <div>
                        <strong>Everyday analogy:</strong> Two bank managers
                        must <strong>both</strong> turn their keys at the same
                        time for the vault door to open.
                      </div>
                    </div>
                  </>
                )}

                {selectedGate === 'OR' && (
                  <>
                    <p>
                      An <strong>OR gate</strong> is the friendly{' '}
                      <strong>&ldquo;either-one-works&rdquo;</strong> gate. It
                      turns its output ON whenever{' '}
                      <strong>at least one input is 1</strong>.
                    </p>
                    <p>
                      Whether <strong>A = 1</strong>, or <strong>B = 1</strong>,
                      or <strong>both are 1</strong>, the output{' '}
                      <strong>Y is 1 (ON)</strong>. It only outputs 0 when every
                      input is 0.
                    </p>
                    <div
                      className={`rounded-2xl p-3.5 border ${theme.analogyBg} flex items-start gap-3 text-sm`}
                    >
                      <span className="text-xl shrink-0" aria-hidden="true">
                        🔔
                      </span>
                      <div>
                        <strong>Everyday analogy:</strong> A house with a front
                        doorbell button and a back doorbell button — pressing
                        either button (or both at once) rings the chime inside.
                      </div>
                    </div>
                  </>
                )}

                {selectedGate === 'XOR' && (
                  <>
                    <p>
                      An <strong>XOR (Exclusive OR) gate</strong> is the{' '}
                      <strong>&ldquo;difference detector&rdquo;</strong>. It
                      outputs <strong>1</strong> only when its two inputs are{' '}
                      <strong>different from each other</strong> (one is 1 and
                      the other is 0).
                    </p>
                    <p>
                      If both inputs are the same (both 0 or both 1), the XOR
                      gate outputs <strong>0</strong>. That also makes XOR a
                      programmable bit-flipper: XORing a bit with 1 flips it,
                      while XORing with 0 leaves it unchanged!
                    </p>
                    <div
                      className={`rounded-2xl p-3.5 border ${theme.analogyBg} flex items-start gap-3 text-sm`}
                    >
                      <span className="text-xl shrink-0" aria-hidden="true">
                        💡
                      </span>
                      <div>
                        <strong>Everyday analogy:</strong> A two-way staircase
                        light with switches at the top and bottom — flipping
                        either switch changes the light, and the light is ON
                        when the two switches are in different positions.
                      </div>
                    </div>
                  </>
                )}

                {selectedGate === 'XNOR' && (
                  <>
                    <p>
                      An <strong>XNOR (Exclusive NOR) gate</strong> is the{' '}
                      <strong>&ldquo;equality / twins detector&rdquo;</strong>.
                      It is an XOR gate followed by a NOT bubble on the output.
                    </p>
                    <p>
                      Whenever both inputs have the{' '}
                      <strong>exact same value</strong> (both{' '}
                      <strong>0 and 0</strong>, or both{' '}
                      <strong>1 and 1</strong>), the XNOR gate outputs{' '}
                      <strong>1 (Match!)</strong>. When the two inputs differ,
                      it outputs <strong>0</strong>.
                    </p>
                    <div
                      className={`rounded-2xl p-3.5 border ${theme.analogyBg} flex items-start gap-3 text-sm`}
                    >
                      <span className="text-xl shrink-0" aria-hidden="true">
                        👯
                      </span>
                      <div>
                        <strong>Everyday analogy:</strong> The{' '}
                        <em>&ldquo;Twins Detector&rdquo;</em> — it lights up
                        green (1) only when both inputs are identical twins!
                      </div>
                    </div>
                  </>
                )}

                {selectedGate === 'DFF' && (
                  <>
                    <p>
                      Combinational gates (NOT, AND, OR, XOR, XNOR) forget their
                      output the instant their inputs change. A{' '}
                      <strong>D Flip-Flop</strong> is a{' '}
                      <strong>1-bit memory box</strong> that remembers a bit (0
                      or 1) across time!
                    </p>
                    <p>
                      A new bit waits at the <strong>D (Data)</strong> input,
                      but the saved output <strong>Q</strong> does not change
                      until the <strong>Clock (CLK)</strong> ticks from{' '}
                      <strong>0 &rarr; 1 (rising edge ↑)</strong>. At that exact
                      instant, the flip-flop copies <strong>D into Q</strong>{' '}
                      and holds it until the next clock tick.
                    </p>
                    <div
                      className={`rounded-2xl p-3.5 border ${theme.analogyBg} flex items-start gap-3 text-sm`}
                    >
                      <span className="text-xl shrink-0" aria-hidden="true">
                        📸
                      </span>
                      <div>
                        <strong>Everyday analogy:</strong> A{' '}
                        <em>camera shutter</em> — the scene in the viewfinder (
                        <strong>D</strong>) can move around all day, but the
                        saved photograph (<strong>Q</strong>) only updates at
                        the exact click of the shutter button (
                        <strong>CLK ↑</strong>).
                      </div>
                    </div>
                  </>
                )}
              </div>
            </SectionCard>

            {/* ============================================================= */}
            {/* SECTION (b): BLOCK DIAGRAM & STANDARD SYMBOLS                 */}
            {/* ============================================================= */}
            <SectionCard
              stepLetter="b"
              title="Block Diagram & Standard Symbols"
              icon={<Boxes className="w-4 h-4" />}
              theme={theme}
            >
              <div className="bg-white rounded-2xl border border-slate-200 p-4 overflow-x-auto">
                <svg
                  viewBox="0 0 680 120"
                  className="w-full h-auto min-w-[480px]"
                >
                  {/* 1. Functional Block Box */}
                  <text
                    x="115"
                    y="18"
                    textAnchor="middle"
                    className="font-sans text-[11px] font-bold"
                    fill="#475569"
                  >
                    1. Functional Block
                  </text>
                  {selectedGate === 'NOT' ? (
                    <>
                      <text
                        x="18"
                        y="69"
                        className="font-mono text-[12px] font-bold"
                        fill="#0F172A"
                      >
                        A
                      </text>
                      <line
                        x1="34"
                        y1="65"
                        x2="65"
                        y2="65"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                    </>
                  ) : selectedGate === 'DFF' ? (
                    <>
                      <text
                        x="14"
                        y="53"
                        className="font-mono text-[12px] font-bold"
                        fill="#0F172A"
                      >
                        D
                      </text>
                      <line
                        x1="34"
                        y1="49"
                        x2="65"
                        y2="49"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <text
                        x="6"
                        y="85"
                        className="font-mono text-[11px] font-bold"
                        fill="#0F172A"
                      >
                        CLK
                      </text>
                      <line
                        x1="34"
                        y1="81"
                        x2="65"
                        y2="81"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                    </>
                  ) : (
                    <>
                      <text
                        x="18"
                        y="53"
                        className="font-mono text-[12px] font-bold"
                        fill="#0F172A"
                      >
                        A
                      </text>
                      <line
                        x1="34"
                        y1="49"
                        x2="65"
                        y2="49"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <text
                        x="18"
                        y="85"
                        className="font-mono text-[12px] font-bold"
                        fill="#0F172A"
                      >
                        B
                      </text>
                      <line
                        x1="34"
                        y1="81"
                        x2="65"
                        y2="81"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                    </>
                  )}
                  <rect
                    x="65"
                    y="32"
                    width="100"
                    height="66"
                    rx="12"
                    fill={theme.gateShapeFill}
                    stroke={theme.hex}
                    strokeWidth="2.5"
                  />
                  <text
                    x="115"
                    y="69"
                    textAnchor="middle"
                    className="font-sans text-[13px] font-bold"
                    fill="#0F172A"
                  >
                    {theme.shortName}
                  </text>
                  <line
                    x1="165"
                    y1="65"
                    x2="196"
                    y2="65"
                    stroke="#64748B"
                    strokeWidth="2.5"
                  />
                  <text
                    x="204"
                    y="69"
                    className="font-mono text-[12px] font-bold"
                    fill="#0F172A"
                  >
                    {selectedGate === 'DFF' ? 'Q' : 'Y'}
                  </text>

                  {/* 2. Standard Distinctive-Shape Symbol */}
                  <text
                    x="355"
                    y="18"
                    textAnchor="middle"
                    className="font-sans text-[11px] font-bold"
                    fill="#475569"
                  >
                    2. Standard Gate Symbol
                  </text>
                  {selectedGate === 'NOT' && (
                    <g>
                      <line
                        x1="280"
                        y1="65"
                        x2="320"
                        y2="65"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M 320 38 L 375 65 L 320 92 Z"
                        fill={theme.gateShapeFill}
                        stroke={theme.hex}
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx="381"
                        cy="65"
                        r="5.5"
                        fill="#FFFFFF"
                        stroke={theme.hex}
                        strokeWidth="2.5"
                      />
                      <line
                        x1="387"
                        y1="65"
                        x2="425"
                        y2="65"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                    </g>
                  )}
                  {selectedGate === 'AND' && (
                    <g>
                      <line
                        x1="280"
                        y1="50"
                        x2="320"
                        y2="50"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <line
                        x1="280"
                        y1="80"
                        x2="320"
                        y2="80"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M 320 36 L 355 36 A 29 29 0 0 1 355 94 L 320 94 Z"
                        fill={theme.gateShapeFill}
                        stroke={theme.hex}
                        strokeWidth="2.5"
                      />
                      <line
                        x1="384"
                        y1="65"
                        x2="425"
                        y2="65"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                    </g>
                  )}
                  {selectedGate === 'OR' && (
                    <g>
                      <line
                        x1="280"
                        y1="50"
                        x2="324"
                        y2="50"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <line
                        x1="280"
                        y1="80"
                        x2="324"
                        y2="80"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M 316 36 C 344 36, 368 48, 386 65 C 368 82, 344 94, 316 94 Q 332 65 316 36 Z"
                        fill={theme.gateShapeFill}
                        stroke={theme.hex}
                        strokeWidth="2.5"
                      />
                      <line
                        x1="386"
                        y1="65"
                        x2="425"
                        y2="65"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                    </g>
                  )}
                  {selectedGate === 'XOR' && (
                    <g>
                      <line
                        x1="280"
                        y1="50"
                        x2="324"
                        y2="50"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <line
                        x1="280"
                        y1="80"
                        x2="324"
                        y2="80"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M 310 36 Q 326 65 310 94"
                        fill="none"
                        stroke={theme.hex}
                        strokeWidth="2.5"
                      />
                      <path
                        d="M 320 36 C 348 36, 370 48, 388 65 C 370 82, 348 94, 320 94 Q 336 65 320 36 Z"
                        fill={theme.gateShapeFill}
                        stroke={theme.hex}
                        strokeWidth="2.5"
                      />
                      <line
                        x1="388"
                        y1="65"
                        x2="425"
                        y2="65"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                    </g>
                  )}
                  {selectedGate === 'XNOR' && (
                    <g>
                      <line
                        x1="280"
                        y1="50"
                        x2="320"
                        y2="50"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <line
                        x1="280"
                        y1="80"
                        x2="320"
                        y2="80"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M 306 36 Q 322 65 306 94"
                        fill="none"
                        stroke={theme.hex}
                        strokeWidth="2.5"
                      />
                      <path
                        d="M 316 36 C 342 36, 364 48, 380 65 C 364 82, 342 94, 316 94 Q 332 65 316 36 Z"
                        fill={theme.gateShapeFill}
                        stroke={theme.hex}
                        strokeWidth="2.5"
                      />
                      <circle
                        cx="386"
                        cy="65"
                        r="5"
                        fill="#FFFFFF"
                        stroke={theme.hex}
                        strokeWidth="2.5"
                      />
                      <line
                        x1="391"
                        y1="65"
                        x2="425"
                        y2="65"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                    </g>
                  )}
                  {selectedGate === 'DFF' && (
                    <g>
                      <line
                        x1="285"
                        y1="48"
                        x2="318"
                        y2="48"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <line
                        x1="285"
                        y1="82"
                        x2="318"
                        y2="82"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                      <rect
                        x="318"
                        y="32"
                        width="72"
                        height="66"
                        rx="8"
                        fill={theme.gateShapeFill}
                        stroke={theme.hex}
                        strokeWidth="2.5"
                      />
                      <path
                        d="M 318 75 L 330 82 L 318 89"
                        fill="none"
                        stroke={theme.hex}
                        strokeWidth="2.2"
                      />
                      <text
                        x="330"
                        y="52"
                        className="font-mono text-[11px] font-bold"
                        fill="#0F172A"
                      >
                        D
                      </text>
                      <text
                        x="376"
                        y="52"
                        textAnchor="end"
                        className="font-mono text-[11px] font-bold"
                        fill="#0F172A"
                      >
                        Q
                      </text>
                      <line
                        x1="390"
                        y1="48"
                        x2="425"
                        y2="48"
                        stroke="#64748B"
                        strokeWidth="2.5"
                      />
                    </g>
                  )}

                  {/* 3. IEEE/IEC Rectangular Symbol */}
                  <text
                    x="575"
                    y="18"
                    textAnchor="middle"
                    className="font-sans text-[11px] font-bold"
                    fill="#475569"
                  >
                    3. IEEE Rectangular Symbol
                  </text>
                  <line
                    x1="505"
                    y1="52"
                    x2="540"
                    y2="52"
                    stroke="#64748B"
                    strokeWidth="2.5"
                  />
                  {selectedGate !== 'NOT' && (
                    <line
                      x1="505"
                      y1="78"
                      x2="540"
                      y2="78"
                      stroke="#64748B"
                      strokeWidth="2.5"
                    />
                  )}
                  <rect
                    x="540"
                    y="34"
                    width="70"
                    height="62"
                    rx="6"
                    fill={theme.gateShapeFill}
                    stroke={theme.hex}
                    strokeWidth="2.5"
                  />
                  <text
                    x="575"
                    y="70"
                    textAnchor="middle"
                    className="font-mono text-[15px] font-bold"
                    fill="#0F172A"
                  >
                    {selectedGate === 'NOT'
                      ? '1'
                      : selectedGate === 'AND'
                      ? '&'
                      : selectedGate === 'OR'
                      ? '≥1'
                      : selectedGate === 'XOR'
                      ? '=1'
                      : selectedGate === 'XNOR'
                      ? '=1'
                      : '1D / C1'}
                  </text>
                  {(selectedGate === 'NOT' || selectedGate === 'XNOR') && (
                    <circle
                      cx="615"
                      cy="65"
                      r="4.5"
                      fill="#FFFFFF"
                      stroke={theme.hex}
                      strokeWidth="2.2"
                    />
                  )}
                  <line
                    x1={
                      selectedGate === 'NOT' || selectedGate === 'XNOR'
                        ? 620
                        : 610
                    }
                    y1="65"
                    x2="648"
                    y2="65"
                    stroke="#64748B"
                    strokeWidth="2.5"
                  />
                </svg>
              </div>
            </SectionCard>

            {/* ============================================================= */}
            {/* SECTION (c): BOOLEAN EXPRESSION & "READ IT AS"                */}
            {/* ============================================================= */}
            <SectionCard
              stepLetter="c"
              title="Boolean Expression"
              icon={<Sigma className="w-4 h-4" />}
              theme={theme}
            >
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="font-mono text-base sm:text-lg font-bold text-slate-900 bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 overflow-x-auto">
                  {selectedGate === 'NOT' && "Y = A'  (or Y = NOT A)"}
                  {selectedGate === 'AND' && 'Y = A · B'}
                  {selectedGate === 'OR' && 'Y = A + B'}
                  {selectedGate === 'XOR' && "Y = A ⊕ B = A·B' + A'·B"}
                  {selectedGate === 'XNOR' &&
                    "Y = (A ⊕ B)' = A·B + A'·B'"}
                  {selectedGate === 'DFF' &&
                    'Q⁺ = D (at rising clock edge CLK ↑);  Q⁺ = Q (otherwise)'}
                </div>
                <p className="text-sm text-slate-700">
                  <strong>Read it as: </strong>
                  {selectedGate === 'NOT' &&
                    '“Output Y equals NOT A — the opposite of input A.”'}
                  {selectedGate === 'AND' &&
                    '“Output Y equals A AND B — Y is 1 only when A is 1 and B is 1.”'}
                  {selectedGate === 'OR' &&
                    '“Output Y equals A OR B — Y is 1 when A is 1, or B is 1, or both.”'}
                  {selectedGate === 'XOR' &&
                    '“Output Y equals (A AND NOT B) OR (NOT A AND B) — Y is 1 when one input is 1 and the other is 0.”'}
                  {selectedGate === 'XNOR' &&
                    '“Output Y equals (A AND B) OR (NOT A AND NOT B) — Y is 1 when both inputs are 1 or both inputs are 0.”'}
                  {selectedGate === 'DFF' &&
                    '“At the rising tick of the clock (0 → 1), the next stored state Q⁺ becomes D; at all other times Q holds its current value.”'}
                </p>
              </div>
            </SectionCard>

            {/* ============================================================= */}
            {/* SECTION (d): COMPLETE TRUTH TABLE                             */}
            {/* ============================================================= */}
            <SectionCard
              stepLetter="d"
              title={
                selectedGate === 'DFF'
                  ? 'Characteristic Truth Table'
                  : 'Complete Truth Table'
              }
              icon={<Table2 className="w-4 h-4" />}
              theme={theme}
            >
              <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white">
                {selectedGate === 'NOT' && (
                  <table className="w-full min-w-[480px] text-left border-collapse text-sm">
                    <thead>
                      <tr className={theme.tableHeaderClass}>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[22%]">
                          Input A
                        </th>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[25%]">
                          Output Y = A&apos;
                        </th>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[53%]">
                          Plain-English Meaning
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {([0, 1] as Bit[]).map((a, idx) => {
                        const y = guideNOT(a);
                        const isLive = inputA === a;
                        return (
                          <tr
                            key={a}
                            className={`border-t border-slate-200 ${
                              isLive
                                ? 'bg-emerald-50/90 font-semibold'
                                : idx % 2 === 1
                                ? theme.zebraRowClass
                                : 'bg-white'
                            }`}
                          >
                            <td className="py-2.5 px-4 align-middle whitespace-nowrap">
                              <BitPill bit={a} label="A" />
                            </td>
                            <td className="py-2.5 px-4 align-middle whitespace-nowrap">
                              <BitPill bit={y} label="Y" />
                            </td>
                            <td className="py-2.5 px-4 align-middle text-slate-700">
                              <div className="flex items-center justify-between gap-3">
                                <span className="min-w-0">
                                  {a === 0
                                    ? '0 in → flipped to 1 (ON)'
                                    : '1 in → flipped to 0 (OFF)'}
                                </span>
                                {isLive && <YouAreHereBadge />}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}

                {(selectedGate === 'AND' ||
                  selectedGate === 'OR' ||
                  selectedGate === 'XOR' ||
                  selectedGate === 'XNOR') && (
                  <table className="w-full min-w-[540px] text-left border-collapse text-sm">
                    <thead>
                      <tr className={theme.tableHeaderClass}>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[16%]">
                          Input A
                        </th>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[16%]">
                          Input B
                        </th>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[18%]">
                          Output Y
                        </th>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[50%]">
                          Plain-English Meaning
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {(
                        [
                          [0, 0],
                          [0, 1],
                          [1, 0],
                          [1, 1],
                        ] as [Bit, Bit][]
                      ).map(([a, b], idx) => {
                        const y =
                          selectedGate === 'AND'
                            ? guideAND(a, b)
                            : selectedGate === 'OR'
                            ? guideOR(a, b)
                            : selectedGate === 'XOR'
                            ? guideXOR(a, b).Y
                            : guideXNOR(a, b).Y;
                        const isLive = inputA === a && inputB === b;
                        const meaning =
                          selectedGate === 'AND'
                            ? a === 1 && b === 1
                              ? 'Both inputs are 1 → Output is 1!'
                              : 'At least one input is 0 → Output is 0'
                            : selectedGate === 'OR'
                            ? a === 0 && b === 0
                              ? 'Both inputs are 0 → Output is 0'
                              : 'At least one input is 1 → Output is 1!'
                            : selectedGate === 'XOR'
                            ? a !== b
                              ? 'Inputs are different → Output is 1!'
                              : 'Inputs are the same → Output is 0'
                            : a === b
                            ? 'Inputs are identical twins → Output is 1!'
                            : 'Inputs are different → Output is 0';

                        return (
                          <tr
                            key={`${a}${b}`}
                            className={`border-t border-slate-200 ${
                              isLive
                                ? 'bg-emerald-50/90 font-semibold'
                                : idx % 2 === 1
                                ? theme.zebraRowClass
                                : 'bg-white'
                            }`}
                          >
                            <td className="py-2.5 px-4 align-middle whitespace-nowrap">
                              <BitPill bit={a} label="A" />
                            </td>
                            <td className="py-2.5 px-4 align-middle whitespace-nowrap">
                              <BitPill bit={b} label="B" />
                            </td>
                            <td className="py-2.5 px-4 align-middle whitespace-nowrap">
                              <BitPill bit={y} label="Y" />
                            </td>
                            <td className="py-2.5 px-4 align-middle text-slate-700">
                              <div className="flex items-center justify-between gap-3">
                                <span className="min-w-0">{meaning}</span>
                                {isLive && <YouAreHereBadge />}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}

                {selectedGate === 'DFF' && (
                  <table className="w-full min-w-[600px] text-left border-collapse text-sm">
                    <thead>
                      <tr className={theme.tableHeaderClass}>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[25%]">
                          Clock
                        </th>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[13%]">
                          Input D
                        </th>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[22%]">
                          Q(next)
                        </th>
                        <th className="py-2.5 px-4 font-bold whitespace-nowrap align-middle w-[40%]">
                          What Happens in Memory
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        {
                          dVal: 0 as Bit,
                          meaning:
                            'No rising clock edge — Q ignores D=0 and keeps its saved value',
                          isEdgeRow: false,
                        },
                        {
                          dVal: 1 as Bit,
                          meaning:
                            'No rising clock edge — Q ignores D=1 and keeps its saved value',
                          isEdgeRow: false,
                        },
                        {
                          dVal: 0 as Bit,
                          meaning:
                            'Clock ticks ↑ while D=0 — flip-flop latches Q(next) = 0!',
                          isEdgeRow: true,
                        },
                        {
                          dVal: 1 as Bit,
                          meaning:
                            'Clock ticks ↑ while D=1 — flip-flop latches Q(next) = 1!',
                          isEdgeRow: true,
                        },
                      ].map((row, idx) => {
                        const isRisingNow = dffLastAction === 'rising_edge';
                        const isLive =
                          row.dVal === dffD && row.isEdgeRow === isRisingNow;
                        return (
                          <tr
                            key={idx}
                            className={`border-t border-slate-200 ${
                              isLive
                                ? 'bg-emerald-50/90 font-semibold'
                                : idx % 2 === 1
                                ? theme.zebraRowClass
                                : 'bg-white'
                            }`}
                          >
                            <td className="py-2.5 px-4 align-middle font-mono text-xs sm:text-sm font-bold text-slate-800">
                              {row.isEdgeRow ? (
                                <span>
                                  Rising edge{' '}
                                  <span className="whitespace-nowrap">
                                    (0&nbsp;&rarr;&nbsp;1&nbsp;&uarr;)
                                  </span>
                                </span>
                              ) : (
                                <span>
                                  No clock edge{' '}
                                  <span className="whitespace-nowrap">
                                    (0,&nbsp;1,&nbsp;or&nbsp;&darr;)
                                  </span>
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 align-middle whitespace-nowrap">
                              <BitPill bit={row.dVal} label="D" />
                            </td>
                            <td className="py-2.5 px-4 align-middle whitespace-nowrap">
                              {row.isEdgeRow ? (
                                <BitPill bit={row.dVal} label="Q⁺" />
                              ) : (
                                <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                  <span className="inline-flex items-center justify-center font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-300 whitespace-nowrap shrink-0 leading-none min-h-[24px]">
                                    Q holds
                                  </span>
                                  <span
                                    className={`inline-flex items-center justify-center font-mono text-[11px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 leading-none min-h-[22px] ${
                                      dffSlaveQ === 1
                                        ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                                        : 'bg-slate-200/80 text-slate-700 border-slate-300'
                                    }`}
                                  >
                                    now {dffSlaveQ}
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-4 align-middle text-slate-700">
                              <div className="flex items-center justify-between gap-3">
                                <span className="min-w-0">{row.meaning}</span>
                                {isLive && <YouAreHereBadge />}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </SectionCard>

            {/* ============================================================= */}
            {/* SECTION (e): LOGIC CIRCUIT SCHEMATICS (WITH NAND-ONLY CARDS)  */}
            {/* ============================================================= */}
            <SectionCard
              stepLetter="e"
              title="Logic Circuit Schematic (Live Wires)"
              icon={<Cpu className="w-4 h-4" />}
              theme={theme}
            >
              <div className="space-y-4">
                {/* NOT Gate Schematics */}
                {selectedGate === 'NOT' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-4">
                      <div className="text-xs font-bold text-slate-700 mb-2">
                        1. Direct NOT Gate
                      </div>
                      <svg viewBox="0 0 340 110" className="w-full h-auto">
                        <SvgFriendlyWire d="M 30 55 L 130 55" bit={inputA} />
                        <SvgBitBadge x={68} y={55} bit={inputA} label="A" />
                        <path
                          d="M 130 28 L 195 55 L 130 82 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(notOut)}
                          strokeWidth="2.5"
                          strokeLinejoin="round"
                        />
                        <circle
                          cx="202"
                          cy="55"
                          r="6"
                          fill="#FFFFFF"
                          stroke={wireColor(notOut)}
                          strokeWidth="2.5"
                        />
                        <text
                          x="152"
                          y="59"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          NOT
                        </text>
                        <SvgFriendlyWire d="M 208 55 L 310 55" bit={notOut} />
                        <SvgBitBadge x={270} y={55} bit={notOut} label="Y" />
                      </svg>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-slate-700">
                          2. Built only from NAND gates (1 NAND)
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">
                          Universal gate
                        </span>
                      </div>
                      <svg viewBox="0 0 340 110" className="w-full h-auto">
                        <SvgFriendlyWire d="M 25 55 L 95 55" bit={inputA} />
                        <SvgFriendlyWire
                          d="M 95 55 L 95 38 L 135 38"
                          bit={inputA}
                        />
                        <SvgFriendlyWire
                          d="M 95 55 L 95 72 L 135 72"
                          bit={inputA}
                        />
                        <SvgBitBadge x={55} y={55} bit={inputA} label="A" />
                        <path
                          d="M 135 25 L 170 25 A 30 30 0 0 1 170 85 L 135 85 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandNot.Y)}
                          strokeWidth="2.5"
                        />
                        <circle
                          cx="206"
                          cy="55"
                          r="5.5"
                          fill="#FFFFFF"
                          stroke={wireColor(nandNot.Y)}
                          strokeWidth="2.5"
                        />
                        <text
                          x="165"
                          y="59"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          NAND
                        </text>
                        <SvgFriendlyWire
                          d="M 212 55 L 310 55"
                          bit={nandNot.Y}
                        />
                        <SvgBitBadge
                          x={270}
                          y={55}
                          bit={nandNot.Y}
                          label="Y"
                        />
                      </svg>
                    </div>
                  </div>
                )}

                {/* AND Gate Schematics */}
                {selectedGate === 'AND' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-4">
                      <div className="text-xs font-bold text-slate-700 mb-2">
                        1. Direct AND Gate
                      </div>
                      <svg viewBox="0 0 340 120" className="w-full h-auto">
                        <SvgFriendlyWire d="M 25 40 L 130 40" bit={inputA} />
                        <SvgBitBadge x={68} y={40} bit={inputA} label="A" />
                        <SvgFriendlyWire d="M 25 80 L 130 80" bit={inputB} />
                        <SvgBitBadge x={68} y={80} bit={inputB} label="B" />
                        <path
                          d="M 130 26 L 170 26 A 34 34 0 0 1 170 94 L 130 94 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(andOut)}
                          strokeWidth="2.5"
                        />
                        <text
                          x="162"
                          y="64"
                          textAnchor="middle"
                          className="font-sans text-[11px] font-bold"
                          fill="#0F172A"
                        >
                          AND
                        </text>
                        <SvgFriendlyWire d="M 204 60 L 310 60" bit={andOut} />
                        <SvgBitBadge x={268} y={60} bit={andOut} label="Y" />
                      </svg>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-slate-700">
                          2. Built only from NAND gates (2 NANDs)
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-100 text-orange-900">
                          Universal gate
                        </span>
                      </div>
                      <svg viewBox="0 0 380 120" className="w-full h-auto">
                        <SvgFriendlyWire d="M 18 40 L 90 40" bit={inputA} />
                        <SvgBitBadge x={48} y={40} bit={inputA} label="A" />
                        <SvgFriendlyWire d="M 18 80 L 90 80" bit={inputB} />
                        <SvgBitBadge x={48} y={80} bit={inputB} label="B" />
                        <path
                          d="M 90 28 L 120 28 A 26 26 0 0 1 120 92 L 90 92 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandAnd.n1)}
                          strokeWidth="2.2"
                        />
                        <circle
                          cx="151"
                          cy="60"
                          r="4.5"
                          fill="#FFFFFF"
                          stroke={wireColor(nandAnd.n1)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="116"
                          y="64"
                          textAnchor="middle"
                          className="font-sans text-[9px] font-bold"
                          fill="#0F172A"
                        >
                          NAND
                        </text>
                        <SvgFriendlyWire
                          d="M 156 60 L 210 60"
                          bit={nandAnd.n1}
                        />
                        <SvgFriendlyWire
                          d="M 210 60 L 210 44 L 235 44"
                          bit={nandAnd.n1}
                        />
                        <SvgFriendlyWire
                          d="M 210 60 L 210 76 L 235 76"
                          bit={nandAnd.n1}
                        />
                        <SvgBitBadge
                          x={184}
                          y={60}
                          bit={nandAnd.n1}
                          label="n1"
                        />
                        <path
                          d="M 235 28 L 265 28 A 26 26 0 0 1 265 92 L 235 92 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandAnd.Y)}
                          strokeWidth="2.2"
                        />
                        <circle
                          cx="296"
                          cy="60"
                          r="4.5"
                          fill="#FFFFFF"
                          stroke={wireColor(nandAnd.Y)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="261"
                          y="64"
                          textAnchor="middle"
                          className="font-sans text-[9px] font-bold"
                          fill="#0F172A"
                        >
                          NAND
                        </text>
                        <SvgFriendlyWire
                          d="M 301 60 L 365 60"
                          bit={nandAnd.Y}
                        />
                        <SvgBitBadge
                          x={338}
                          y={60}
                          bit={nandAnd.Y}
                          label="Y"
                        />
                      </svg>
                    </div>
                  </div>
                )}

                {/* OR Gate Schematics */}
                {selectedGate === 'OR' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-4">
                      <div className="text-xs font-bold text-slate-700 mb-2">
                        1. Direct OR Gate
                      </div>
                      <svg viewBox="0 0 340 120" className="w-full h-auto">
                        <SvgFriendlyWire d="M 25 40 L 132 40" bit={inputA} />
                        <SvgBitBadge x={68} y={40} bit={inputA} label="A" />
                        <SvgFriendlyWire d="M 25 80 L 132 80" bit={inputB} />
                        <SvgBitBadge x={68} y={80} bit={inputB} label="B" />
                        <path
                          d="M 122 26 C 155 26, 184 40, 204 60 C 184 80, 155 94, 122 94 Q 142 60 122 26 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(orOut)}
                          strokeWidth="2.5"
                        />
                        <text
                          x="160"
                          y="64"
                          textAnchor="middle"
                          className="font-sans text-[11px] font-bold"
                          fill="#0F172A"
                        >
                          OR
                        </text>
                        <SvgFriendlyWire d="M 204 60 L 310 60" bit={orOut} />
                        <SvgBitBadge x={268} y={60} bit={orOut} label="Y" />
                      </svg>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-slate-700">
                          2. Built only from NAND gates (3 NANDs)
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-900">
                          Universal gate
                        </span>
                      </div>
                      <svg viewBox="0 0 390 135" className="w-full h-auto">
                        {/* Top NAND inverter for A */}
                        <SvgFriendlyWire d="M 16 34 L 78 34" bit={inputA} />
                        <SvgBitBadge x={44} y={34} bit={inputA} label="A" />
                        <path
                          d="M 78 14 L 106 14 A 20 20 0 0 1 106 54 L 78 54 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandOr.nA)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="130"
                          cy="34"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandOr.nA)}
                          strokeWidth="2"
                        />
                        <text
                          x="100"
                          y="37"
                          textAnchor="middle"
                          className="font-sans text-[8px] font-bold"
                          fill="#0F172A"
                        >
                          NAND
                        </text>
                        <SvgFriendlyWire
                          d="M 134 34 L 220 34 L 220 54 L 242 54"
                          bit={nandOr.nA}
                        />
                        <SvgBitBadge
                          x={178}
                          y={34}
                          bit={nandOr.nA}
                          label="A'"
                        />

                        {/* Bottom NAND inverter for B */}
                        <SvgFriendlyWire d="M 16 100 L 78 100" bit={inputB} />
                        <SvgBitBadge x={44} y={100} bit={inputB} label="B" />
                        <path
                          d="M 78 80 L 106 80 A 20 20 0 0 1 106 120 L 78 120 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandOr.nB)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="130"
                          cy="100"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandOr.nB)}
                          strokeWidth="2"
                        />
                        <text
                          x="100"
                          y="103"
                          textAnchor="middle"
                          className="font-sans text-[8px] font-bold"
                          fill="#0F172A"
                        >
                          NAND
                        </text>
                        <SvgFriendlyWire
                          d="M 134 100 L 220 100 L 220 80 L 242 80"
                          bit={nandOr.nB}
                        />
                        <SvgBitBadge
                          x={178}
                          y={100}
                          bit={nandOr.nB}
                          label="B'"
                        />

                        {/* Final NAND */}
                        <path
                          d="M 242 42 L 272 42 A 25 25 0 0 1 272 92 L 242 92 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandOr.Y)}
                          strokeWidth="2.2"
                        />
                        <circle
                          cx="302"
                          cy="67"
                          r="4.5"
                          fill="#FFFFFF"
                          stroke={wireColor(nandOr.Y)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="266"
                          y="70"
                          textAnchor="middle"
                          className="font-sans text-[9px] font-bold"
                          fill="#0F172A"
                        >
                          NAND
                        </text>
                        <SvgFriendlyWire
                          d="M 307 67 L 375 67"
                          bit={nandOr.Y}
                        />
                        <SvgBitBadge
                          x={345}
                          y={67}
                          bit={nandOr.Y}
                          label="Y"
                        />
                      </svg>
                    </div>
                  </div>
                )}

                {/* XOR Gate Schematics: (1) AND/OR/NOT + (2) 4-NAND Universal */}
                {selectedGate === 'XOR' && (
                  <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 overflow-x-auto">
                      <div className="text-xs font-bold text-slate-700 mb-2">
                        1. XOR Built from AND, OR, and NOT Gates (Y = A·B&apos;
                        + A&apos;·B)
                      </div>
                      <svg
                        viewBox="0 0 600 170"
                        className="w-full h-auto min-w-[440px]"
                      >
                        {/* Input A and NOT A */}
                        <SvgFriendlyWire d="M 18 35 L 220 35" bit={inputA} />
                        <SvgBitBadge x={52} y={35} bit={inputA} label="A" />
                        <SvgFriendlyWire
                          d="M 95 35 L 95 112 L 125 112"
                          bit={inputA}
                        />
                        <path
                          d="M 125 100 L 152 112 L 125 124 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(xorWires.notA)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="156"
                          cy="112"
                          r="3.5"
                          fill="#FFFFFF"
                          stroke={wireColor(xorWires.notA)}
                          strokeWidth="2"
                        />
                        <SvgFriendlyWire
                          d="M 160 112 L 220 112"
                          bit={xorWires.notA}
                        />
                        <SvgBitBadge
                          x={190}
                          y={112}
                          bit={xorWires.notA}
                          label="A'"
                        />

                        {/* Input B and NOT B */}
                        <SvgFriendlyWire d="M 18 142 L 220 142" bit={inputB} />
                        <SvgBitBadge x={52} y={142} bit={inputB} label="B" />
                        <SvgFriendlyWire
                          d="M 110 142 L 110 65 L 125 65"
                          bit={inputB}
                        />
                        <path
                          d="M 125 53 L 152 65 L 125 77 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(xorWires.notB)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="156"
                          cy="65"
                          r="3.5"
                          fill="#FFFFFF"
                          stroke={wireColor(xorWires.notB)}
                          strokeWidth="2"
                        />
                        <SvgFriendlyWire
                          d="M 160 65 L 220 65"
                          bit={xorWires.notB}
                        />
                        <SvgBitBadge
                          x={190}
                          y={65}
                          bit={xorWires.notB}
                          label="B'"
                        />

                        {/* Top AND (A · B') */}
                        <path
                          d="M 220 24 L 252 24 A 26 26 0 0 1 252 76 L 220 76 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(xorWires.aAndNotB)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="246"
                          y="53"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          AND
                        </text>
                        <SvgFriendlyWire
                          d="M 278 50 L 385 50 L 385 76 L 415 76"
                          bit={xorWires.aAndNotB}
                        />
                        <SvgBitBadge
                          x={335}
                          y={50}
                          bit={xorWires.aAndNotB}
                          label="A·B'"
                        />

                        {/* Bottom AND (A' · B) */}
                        <path
                          d="M 220 101 L 252 101 A 26 26 0 0 1 252 153 L 220 153 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(xorWires.notAAndB)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="246"
                          y="130"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          AND
                        </text>
                        <SvgFriendlyWire
                          d="M 278 127 L 385 127 L 385 102 L 415 102"
                          bit={xorWires.notAAndB}
                        />
                        <SvgBitBadge
                          x={335}
                          y={127}
                          bit={xorWires.notAAndB}
                          label="A'·B"
                        />

                        {/* Final OR */}
                        <path
                          d="M 408 62 C 438 62, 464 74, 482 89 C 464 104, 438 116, 408 116 Q 426 89 408 62 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(xorWires.Y)}
                          strokeWidth="2.5"
                        />
                        <text
                          x="444"
                          y="93"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          OR
                        </text>
                        <SvgFriendlyWire
                          d="M 482 89 L 580 89"
                          bit={xorWires.Y}
                        />
                        <SvgBitBadge
                          x={540}
                          y={89}
                          bit={xorWires.Y}
                          label="Y"
                        />
                      </svg>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 p-4 overflow-x-auto">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-slate-700">
                          2. Built only from NAND gates (4-NAND XOR)
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-fuchsia-100 text-fuchsia-900">
                          Universal gate
                        </span>
                      </div>
                      <svg
                        viewBox="0 0 600 155"
                        className="w-full h-auto min-w-[440px]"
                      >
                        <SvgFriendlyWire d="M 18 32 L 245 32" bit={inputA} />
                        <SvgBitBadge x={48} y={32} bit={inputA} label="A" />
                        <SvgFriendlyWire
                          d="M 88 32 L 88 65 L 105 65"
                          bit={inputA}
                        />

                        <SvgFriendlyWire d="M 18 124 L 245 124" bit={inputB} />
                        <SvgBitBadge x={48} y={124} bit={inputB} label="B" />
                        <SvgFriendlyWire
                          d="M 88 124 L 88 90 L 105 90"
                          bit={inputB}
                        />

                        {/* NAND 1 */}
                        <path
                          d="M 105 54 L 132 54 A 23 23 0 0 1 132 100 L 105 100 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandXor.n1)}
                          strokeWidth="2.2"
                        />
                        <circle
                          cx="160"
                          cy="77"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandXor.n1)}
                          strokeWidth="2"
                        />
                        <text
                          x="128"
                          y="80"
                          textAnchor="middle"
                          className="font-sans text-[9px] font-bold"
                          fill="#0F172A"
                        >
                          NAND1
                        </text>
                        <SvgFriendlyWire
                          d="M 164 77 L 228 77 L 228 54 L 245 54"
                          bit={nandXor.n1}
                        />
                        <SvgFriendlyWire
                          d="M 164 77 L 228 77 L 228 100 L 245 100"
                          bit={nandXor.n1}
                        />
                        <SvgBitBadge
                          x={196}
                          y={77}
                          bit={nandXor.n1}
                          label="n1"
                        />

                        {/* NAND 2 (Top) */}
                        <path
                          d="M 245 20 L 272 20 A 23 23 0 0 1 272 66 L 245 66 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandXor.n2)}
                          strokeWidth="2.2"
                        />
                        <circle
                          cx="300"
                          cy="43"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandXor.n2)}
                          strokeWidth="2"
                        />
                        <text
                          x="268"
                          y="46"
                          textAnchor="middle"
                          className="font-sans text-[9px] font-bold"
                          fill="#0F172A"
                        >
                          NAND2
                        </text>
                        <SvgFriendlyWire
                          d="M 304 43 L 385 43 L 385 65 L 415 65"
                          bit={nandXor.n2}
                        />
                        <SvgBitBadge
                          x={345}
                          y={43}
                          bit={nandXor.n2}
                          label="n2"
                        />

                        {/* NAND 3 (Bottom) */}
                        <path
                          d="M 245 88 L 272 88 A 23 23 0 0 1 272 134 L 245 134 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandXor.n3)}
                          strokeWidth="2.2"
                        />
                        <circle
                          cx="300"
                          cy="111"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandXor.n3)}
                          strokeWidth="2"
                        />
                        <text
                          x="268"
                          y="114"
                          textAnchor="middle"
                          className="font-sans text-[9px] font-bold"
                          fill="#0F172A"
                        >
                          NAND3
                        </text>
                        <SvgFriendlyWire
                          d="M 304 111 L 385 111 L 385 90 L 415 90"
                          bit={nandXor.n3}
                        />
                        <SvgBitBadge
                          x={345}
                          y={111}
                          bit={nandXor.n3}
                          label="n3"
                        />

                        {/* NAND 4 (Output) */}
                        <path
                          d="M 415 54 L 442 54 A 23 23 0 0 1 442 100 L 415 100 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandXor.Y)}
                          strokeWidth="2.5"
                        />
                        <circle
                          cx="470"
                          cy="77"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandXor.Y)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="438"
                          y="80"
                          textAnchor="middle"
                          className="font-sans text-[9px] font-bold"
                          fill="#0F172A"
                        >
                          NAND4
                        </text>
                        <SvgFriendlyWire
                          d="M 474 77 L 580 77"
                          bit={nandXor.Y}
                        />
                        <SvgBitBadge
                          x={535}
                          y={77}
                          bit={nandXor.Y}
                          label="Y"
                        />
                      </svg>
                    </div>
                  </div>
                )}

                {/* XNOR Gate Schematics: (1) AND/OR/NOT + (2) 5-NAND Universal (Addition 4) */}
                {selectedGate === 'XNOR' && (
                  <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 overflow-x-auto">
                      <div className="text-xs font-bold text-slate-700 mb-2">
                        1. XNOR Built from AND, OR, and NOT Gates (Y = A·B +
                        A&apos;·B&apos;)
                      </div>
                      <svg
                        viewBox="0 0 600 170"
                        className="w-full h-auto min-w-[440px]"
                      >
                        {/* Top AND (A · B) */}
                        <SvgFriendlyWire d="M 18 32 L 220 32" bit={inputA} />
                        <SvgBitBadge x={52} y={32} bit={inputA} label="A" />
                        <SvgFriendlyWire d="M 18 64 L 220 64" bit={inputB} />
                        <SvgBitBadge x={52} y={64} bit={inputB} label="B" />

                        {/* Tap A and B to inverters for bottom AND (A' · B') */}
                        <SvgFriendlyWire
                          d="M 92 32 L 92 108 L 125 108"
                          bit={inputA}
                        />
                        <path
                          d="M 125 96 L 152 108 L 125 120 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(xnorWires.notA)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="156"
                          cy="108"
                          r="3.5"
                          fill="#FFFFFF"
                          stroke={wireColor(xnorWires.notA)}
                          strokeWidth="2"
                        />
                        <SvgFriendlyWire
                          d="M 160 108 L 220 108"
                          bit={xnorWires.notA}
                        />
                        <SvgBitBadge
                          x={190}
                          y={108}
                          bit={xnorWires.notA}
                          label="A'"
                        />

                        <SvgFriendlyWire
                          d="M 108 64 L 108 142 L 125 142"
                          bit={inputB}
                        />
                        <path
                          d="M 125 130 L 152 142 L 125 154 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(xnorWires.notB)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="156"
                          cy="142"
                          r="3.5"
                          fill="#FFFFFF"
                          stroke={wireColor(xnorWires.notB)}
                          strokeWidth="2"
                        />
                        <SvgFriendlyWire
                          d="M 160 142 L 220 142"
                          bit={xnorWires.notB}
                        />
                        <SvgBitBadge
                          x={190}
                          y={142}
                          bit={xnorWires.notB}
                          label="B'"
                        />

                        {/* Top AND: A · B */}
                        <path
                          d="M 220 22 L 252 22 A 26 26 0 0 1 252 74 L 220 74 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(xnorWires.aAndB)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="246"
                          y="51"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          AND
                        </text>
                        <SvgFriendlyWire
                          d="M 278 48 L 385 48 L 385 76 L 415 76"
                          bit={xnorWires.aAndB}
                        />
                        <SvgBitBadge
                          x={335}
                          y={48}
                          bit={xnorWires.aAndB}
                          label="A·B"
                        />

                        {/* Bottom AND: A' · B' */}
                        <path
                          d="M 220 99 L 252 99 A 26 26 0 0 1 252 151 L 220 151 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(xnorWires.notAAndNotB)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="246"
                          y="128"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          AND
                        </text>
                        <SvgFriendlyWire
                          d="M 278 125 L 385 125 L 385 102 L 415 102"
                          bit={xnorWires.notAAndNotB}
                        />
                        <SvgBitBadge
                          x={335}
                          y={125}
                          bit={xnorWires.notAAndNotB}
                          label="A'·B'"
                        />

                        {/* Final OR */}
                        <path
                          d="M 408 62 C 438 62, 464 74, 482 89 C 464 104, 438 116, 408 116 Q 426 89 408 62 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(xnorWires.Y)}
                          strokeWidth="2.5"
                        />
                        <text
                          x="444"
                          y="93"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          OR
                        </text>
                        <SvgFriendlyWire
                          d="M 482 89 L 580 89"
                          bit={xnorWires.Y}
                        />
                        <SvgBitBadge
                          x={540}
                          y={89}
                          bit={xnorWires.Y}
                          label="Y"
                        />
                      </svg>
                    </div>

                    {/* 5-NAND XNOR (Addition 4) */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 overflow-x-auto">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-slate-700">
                          2. Built only from NAND gates (4-NAND XOR + 5th tied
                          NAND as NOT)
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900">
                          Universal gate
                        </span>
                      </div>
                      <svg
                        viewBox="0 0 680 155"
                        className="w-full h-auto min-w-[500px]"
                      >
                        <SvgFriendlyWire d="M 16 32 L 220 32" bit={inputA} />
                        <SvgBitBadge x={44} y={32} bit={inputA} label="A" />
                        <SvgFriendlyWire
                          d="M 78 32 L 78 65 L 96 65"
                          bit={inputA}
                        />

                        <SvgFriendlyWire d="M 16 124 L 220 124" bit={inputB} />
                        <SvgBitBadge x={44} y={124} bit={inputB} label="B" />
                        <SvgFriendlyWire
                          d="M 78 124 L 78 90 L 96 90"
                          bit={inputB}
                        />

                        {/* NAND 1 */}
                        <path
                          d="M 96 54 L 121 54 A 22 22 0 0 1 121 100 L 96 100 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandXnor.n1)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="148"
                          cy="77"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandXnor.n1)}
                          strokeWidth="2"
                        />
                        <text
                          x="117"
                          y="80"
                          textAnchor="middle"
                          className="font-sans text-[8px] font-bold"
                          fill="#0F172A"
                        >
                          NAND1
                        </text>
                        <SvgFriendlyWire
                          d="M 152 77 L 208 77 L 208 54 L 220 54"
                          bit={nandXnor.n1}
                        />
                        <SvgFriendlyWire
                          d="M 152 77 L 208 77 L 208 100 L 220 100"
                          bit={nandXnor.n1}
                        />
                        <SvgBitBadge
                          x={180}
                          y={77}
                          bit={nandXnor.n1}
                          label="n1"
                        />

                        {/* NAND 2 */}
                        <path
                          d="M 220 20 L 245 20 A 22 22 0 0 1 245 66 L 220 66 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandXnor.n2)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="272"
                          cy="43"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandXnor.n2)}
                          strokeWidth="2"
                        />
                        <text
                          x="241"
                          y="46"
                          textAnchor="middle"
                          className="font-sans text-[8px] font-bold"
                          fill="#0F172A"
                        >
                          NAND2
                        </text>
                        <SvgFriendlyWire
                          d="M 276 43 L 345 43 L 345 65 L 370 65"
                          bit={nandXnor.n2}
                        />
                        <SvgBitBadge
                          x={312}
                          y={43}
                          bit={nandXnor.n2}
                          label="n2"
                        />

                        {/* NAND 3 */}
                        <path
                          d="M 220 88 L 245 88 A 22 22 0 0 1 245 134 L 220 134 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandXnor.n3)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="272"
                          cy="111"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandXnor.n3)}
                          strokeWidth="2"
                        />
                        <text
                          x="241"
                          y="114"
                          textAnchor="middle"
                          className="font-sans text-[8px] font-bold"
                          fill="#0F172A"
                        >
                          NAND3
                        </text>
                        <SvgFriendlyWire
                          d="M 276 111 L 345 111 L 345 90 L 370 90"
                          bit={nandXnor.n3}
                        />
                        <SvgBitBadge
                          x={312}
                          y={111}
                          bit={nandXnor.n3}
                          label="n3"
                        />

                        {/* NAND 4 (XOR Output) */}
                        <path
                          d="M 370 54 L 395 54 A 22 22 0 0 1 395 100 L 370 100 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandXnor.xorOut)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="422"
                          cy="77"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandXnor.xorOut)}
                          strokeWidth="2"
                        />
                        <text
                          x="391"
                          y="80"
                          textAnchor="middle"
                          className="font-sans text-[8px] font-bold"
                          fill="#0F172A"
                        >
                          NAND4
                        </text>
                        <SvgFriendlyWire
                          d="M 426 77 L 496 77"
                          bit={nandXnor.xorOut}
                        />
                        <SvgFriendlyWire
                          d="M 496 77 L 496 63 L 516 63"
                          bit={nandXnor.xorOut}
                        />
                        <SvgFriendlyWire
                          d="M 496 77 L 496 91 L 516 91"
                          bit={nandXnor.xorOut}
                        />
                        <SvgBitBadge
                          x={462}
                          y={77}
                          bit={nandXnor.xorOut}
                          label="XOR"
                        />

                        {/* NAND 5 (Tied Inputs as NOT -> XNOR Output) */}
                        <path
                          d="M 516 54 L 541 54 A 22 22 0 0 1 541 100 L 516 100 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(nandXnor.Y)}
                          strokeWidth="2.5"
                        />
                        <circle
                          cx="568"
                          cy="77"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(nandXnor.Y)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="537"
                          y="80"
                          textAnchor="middle"
                          className="font-sans text-[8px] font-bold"
                          fill="#0F172A"
                        >
                          NAND5
                        </text>
                        <SvgFriendlyWire
                          d="M 572 77 L 660 77"
                          bit={nandXnor.Y}
                        />
                        <SvgBitBadge
                          x={620}
                          y={77}
                          bit={nandXnor.Y}
                          label="Y"
                        />
                      </svg>
                    </div>
                  </div>
                )}

                {/* D Flip-Flop Schematics: (1) Gated D Latch + (2) Master-Slave Edge-Triggered D-FF */}
                {selectedGate === 'DFF' && (
                  <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 overflow-x-auto">
                      <div className="text-xs font-bold text-slate-700 mb-2">
                        1. Inside One Gated D Latch (Transparent when Enable EN
                        = 1, Holds when EN = 0)
                      </div>
                      <svg
                        viewBox="0 0 600 155"
                        className="w-full h-auto min-w-[440px]"
                      >
                        <SvgFriendlyWire d="M 18 34 L 200 34" bit={dffD} />
                        <SvgBitBadge x={48} y={34} bit={dffD} label="D" />

                        {/* Inverter for D' */}
                        <SvgFriendlyWire
                          d="M 88 34 L 88 122 L 106 122"
                          bit={dffD}
                        />
                        <path
                          d="M 106 110 L 132 122 L 106 134 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(dffLatchWires.notD)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="136"
                          cy="122"
                          r="3.5"
                          fill="#FFFFFF"
                          stroke={wireColor(dffLatchWires.notD)}
                          strokeWidth="2"
                        />
                        <SvgFriendlyWire
                          d="M 140 122 L 200 122"
                          bit={dffLatchWires.notD}
                        />
                        <SvgBitBadge
                          x={170}
                          y={122}
                          bit={dffLatchWires.notD}
                          label="D'"
                        />

                        {/* Enable EN wire */}
                        <SvgFriendlyWire
                          d="M 18 78 L 175 78 L 175 56 L 200 56"
                          bit={dffClk === 0 ? 1 : 0}
                        />
                        <SvgFriendlyWire
                          d="M 175 78 L 175 100 L 200 100"
                          bit={dffClk === 0 ? 1 : 0}
                        />
                        <SvgBitBadge
                          x={62}
                          y={78}
                          bit={dffClk === 0 ? 1 : 0}
                          label="EN"
                        />

                        {/* Top AND (Set) */}
                        <path
                          d="M 200 22 L 230 22 A 22 22 0 0 1 230 66 L 200 66 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(dffLatchWires.sGate)}
                          strokeWidth="2"
                        />
                        <text
                          x="222"
                          y="48"
                          textAnchor="middle"
                          className="font-sans text-[9px] font-bold"
                          fill="#0F172A"
                        >
                          AND
                        </text>
                        <SvgFriendlyWire
                          d="M 252 44 L 345 44"
                          bit={dffLatchWires.sGate}
                        />

                        {/* Bottom AND (Reset) */}
                        <path
                          d="M 200 90 L 230 90 A 22 22 0 0 1 230 134 L 200 134 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(dffLatchWires.rGate)}
                          strokeWidth="2"
                        />
                        <text
                          x="222"
                          y="116"
                          textAnchor="middle"
                          className="font-sans text-[9px] font-bold"
                          fill="#0F172A"
                        >
                          AND
                        </text>
                        <SvgFriendlyWire
                          d="M 252 112 L 345 112"
                          bit={dffLatchWires.rGate}
                        />

                        {/* Cross-coupled SR Latch Box */}
                        <rect
                          x="345"
                          y="26"
                          width="125"
                          height="104"
                          rx="12"
                          fill={theme.gateShapeFill}
                          stroke={theme.hex}
                          strokeWidth="2.5"
                        />
                        <text
                          x="407"
                          y="68"
                          textAnchor="middle"
                          className="font-sans text-[11px] font-bold"
                          fill="#0F172A"
                        >
                          Cross-Coupled
                        </text>
                        <text
                          x="407"
                          y="84"
                          textAnchor="middle"
                          className="font-sans text-[11px] font-bold"
                          fill="#0F172A"
                        >
                          Latch Pair
                        </text>
                        <SvgFriendlyWire
                          d="M 470 78 L 575 78"
                          bit={dffMasterQ}
                        />
                        <SvgBitBadge
                          x={530}
                          y={78}
                          bit={dffMasterQ}
                          label="Qm"
                        />
                      </svg>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 p-4 overflow-x-auto">
                      <div className="text-xs font-bold text-slate-700 mb-2">
                        2. Master–Slave Arrangement (Why Q updates ONLY on the 0
                        &rarr; 1 Rising Clock Edge)
                      </div>
                      <svg
                        viewBox="0 0 640 165"
                        className="w-full h-auto min-w-[460px]"
                      >
                        {/* D input into Master */}
                        <SvgFriendlyWire d="M 18 52 L 135 52" bit={dffD} />
                        <SvgBitBadge x={52} y={52} bit={dffD} label="D" />

                        {/* Clock Line */}
                        <SvgFriendlyWire d="M 18 128 L 105 128" bit={dffClk} />
                        <SvgBitBadge x={52} y={128} bit={dffClk} label="CLK" />

                        {/* NOT gate on CLK for Master Enable (EN = NOT CLK) */}
                        <path
                          d="M 105 116 L 130 128 L 105 140 Z"
                          fill={theme.gateShapeFill}
                          stroke={wireColor(dffClk === 0 ? 1 : 0)}
                          strokeWidth="2"
                        />
                        <circle
                          cx="134"
                          cy="128"
                          r="3.5"
                          fill="#FFFFFF"
                          stroke={wireColor(dffClk === 0 ? 1 : 0)}
                          strokeWidth="2"
                        />
                        <SvgFriendlyWire
                          d="M 138 128 L 195 128 L 195 96"
                          bit={dffClk === 0 ? 1 : 0}
                        />

                        {/* Branch raw CLK to Slave Enable (EN = CLK) */}
                        <SvgFriendlyWire
                          d="M 88 128 L 88 150 L 425 150 L 425 96"
                          bit={dffClk}
                        />

                        {/* Master D-Latch */}
                        <rect
                          x="135"
                          y="24"
                          width="130"
                          height="72"
                          rx="12"
                          fill={dffClk === 0 ? '#ECFDF5' : theme.gateShapeFill}
                          stroke={dffClk === 0 ? '#10B981' : theme.hex}
                          strokeWidth="2.5"
                        />
                        <text
                          x="200"
                          y="50"
                          textAnchor="middle"
                          className="font-sans text-[12px] font-bold"
                          fill="#0F172A"
                        >
                          Master D-Latch
                        </text>
                        <text
                          x="200"
                          y="68"
                          textAnchor="middle"
                          className="font-mono text-[10px] font-bold"
                          fill={dffClk === 0 ? '#047857' : '#475569'}
                        >
                          {dffClk === 0
                            ? 'OPEN (CLK=0)'
                            : 'CLOSED (Holds Qm)'}
                        </text>

                        {/* Wire from Master Qm to Slave D */}
                        <SvgFriendlyWire
                          d="M 265 52 L 360 52"
                          bit={dffMasterQ}
                        />
                        <SvgBitBadge
                          x={312}
                          y={52}
                          bit={dffMasterQ}
                          label="Qm"
                        />

                        {/* Slave D-Latch */}
                        <rect
                          x="360"
                          y="24"
                          width="130"
                          height="72"
                          rx="12"
                          fill={dffClk === 1 ? '#ECFDF5' : theme.gateShapeFill}
                          stroke={dffClk === 1 ? '#10B981' : theme.hex}
                          strokeWidth="2.5"
                        />
                        <text
                          x="425"
                          y="50"
                          textAnchor="middle"
                          className="font-sans text-[12px] font-bold"
                          fill="#0F172A"
                        >
                          Slave D-Latch
                        </text>
                        <text
                          x="425"
                          y="68"
                          textAnchor="middle"
                          className="font-mono text-[10px] font-bold"
                          fill={dffClk === 1 ? '#047857' : '#475569'}
                        >
                          {dffClk === 1
                            ? 'OPEN (Copies Qm)'
                            : 'CLOSED (Holds Q)'}
                        </text>

                        {/* Final Q Output */}
                        <SvgFriendlyWire
                          d="M 490 52 L 615 52"
                          bit={dffSlaveQ}
                        />
                        <SvgBitBadge
                          x={560}
                          y={52}
                          bit={dffSlaveQ}
                          label="Q"
                        />
                      </svg>
                    </div>
                  </div>
                )}
              </div>
            </SectionCard>

            {/* ============================================================= */}
            {/* SECTION (f): "TRY IT" TOY PLAYGROUND (LOCAL TO MODAL)         */}
            {/* ============================================================= */}
            <SectionCard
              stepLetter="f"
              title="Try It Playground (Click to Toggle Inputs!)"
              icon={<SlidersHorizontal className="w-4 h-4" />}
              theme={theme}
            >
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                {selectedGate !== 'DFF' ? (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    {/* Input Toggle Switches */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          setInputA((a) => (a === 1 ? 0 : 1));
                          setOutputPulseKey((k) => k + 1);
                        }}
                        className={`min-h-[42px] px-4 py-2.5 rounded-2xl border-2 font-bold text-sm flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-all cursor-pointer shadow-xs ${
                          inputA === 1
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                            : 'bg-slate-100 border-slate-300 text-slate-700'
                        }`}
                      >
                        <span>Toggle Input A:</span>
                        <span
                          className={`font-mono text-base px-2.5 py-0.5 rounded-lg ${
                            inputA === 1
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-300 text-slate-800'
                          }`}
                        >
                          {inputA}
                        </span>
                      </button>

                      {selectedGate !== 'NOT' && (
                        <button
                          type="button"
                          onClick={() => {
                            setInputB((b) => (b === 1 ? 0 : 1));
                            setOutputPulseKey((k) => k + 1);
                          }}
                          className={`min-h-[42px] px-4 py-2.5 rounded-2xl border-2 font-bold text-sm flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-all cursor-pointer shadow-xs ${
                            inputB === 1
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                              : 'bg-slate-100 border-slate-300 text-slate-700'
                          }`}
                        >
                          <span>Toggle Input B:</span>
                          <span
                            className={`font-mono text-base px-2.5 py-0.5 rounded-lg ${
                              inputB === 1
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-300 text-slate-800'
                            }`}
                          >
                            {inputB}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Glowing Output Lamp */}
                    <div
                      key={outputPulseKey}
                      className={`px-5 py-3 rounded-2xl border-2 flex items-center gap-3 motion-safe:animate-match-pop ${
                        currentCombinationalOutput === 1
                          ? 'bg-emerald-100 border-emerald-500 text-emerald-950 shadow-[0_0_25px_rgba(16,185,129,0.35)]'
                          : 'bg-slate-100 border-slate-300 text-slate-700'
                      }`}
                    >
                      {currentCombinationalOutput === 1 && (
                        <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
                      )}
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                          Live Output Y
                        </div>
                        <div className="font-mono text-lg font-bold whitespace-nowrap">
                          Y = {currentCombinationalOutput}{' '}
                          {currentCombinationalOutput === 1 ? '(ON)' : '(OFF)'}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* D Flip-Flop Dual Playground: D toggle + Tick Rising Edge button + CLK 0/1 toggle (Correction A.3) */
                  <div className="space-y-4">
                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        {/* 1. Waiting D Toggle */}
                        <button
                          type="button"
                          onClick={handleToggleDffD}
                          className={`min-h-[42px] px-4 py-2.5 rounded-2xl border-2 font-bold text-sm flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                            dffD === 1
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                              : 'bg-slate-100 border-slate-300 text-slate-700'
                          }`}
                        >
                          <span>Input D:</span>
                          <span
                            className={`font-mono px-2 py-0.5 rounded-md ${
                              dffD === 1
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-300 text-slate-800'
                            }`}
                          >
                            {dffD}
                          </span>
                        </button>

                        {/* 2. Tick Rising Edge (0 -> 1 ↑) Button */}
                        <button
                          type="button"
                          onClick={handleTickRisingEdge}
                          className="min-h-[42px] px-4 py-2.5 rounded-2xl bg-blue-800 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm transition-colors cursor-pointer"
                        >
                          <Zap className="w-4 h-4 shrink-0" />
                          <span>Tick rising edge (CLK 0 &rarr; 1 ↑)</span>
                        </button>

                        {/* 3. Plain CLK 0/1 Toggle Switch */}
                        <button
                          type="button"
                          onClick={handleToggleDffClk}
                          className={`min-h-[42px] px-3.5 py-2.5 rounded-2xl border-2 font-bold text-sm flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                            dffClk === 1
                              ? 'bg-blue-50 border-blue-500 text-blue-950'
                              : 'bg-slate-100 border-slate-300 text-slate-700'
                          }`}
                        >
                          <span>CLK 0/1 Toggle:</span>
                          <span className="font-mono px-2 py-0.5 rounded-md bg-white border border-slate-300">
                            CLK = {dffClk}
                          </span>
                        </button>
                      </div>

                      {/* Saved Q Output Lamp */}
                      <div
                        key={outputPulseKey}
                        className={`px-4 py-2.5 rounded-2xl border-2 flex items-center gap-2.5 motion-safe:animate-match-pop ${
                          dffSlaveQ === 1
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-950 shadow-[0_0_22px_rgba(16,185,129,0.3)]'
                            : 'bg-slate-100 border-slate-300 text-slate-700'
                        }`}
                      >
                        {dffSlaveQ === 1 && (
                          <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
                        )}
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                            Saved Output Q
                          </div>
                          <div className="font-mono text-base font-bold">
                            Q = {dffSlaveQ} (Master Qm = {dffMasterQ})
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Transparent Latch Status Indicator */}
                    <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs sm:text-sm text-blue-950 font-medium">
                      <strong>Which latch is currently transparent? </strong>
                      {dffClk === 0 ? (
                        <span>
                          Because <strong>CLK = 0</strong>, the{' '}
                          <strong className="text-emerald-800">
                            Master latch is OPEN (transparent)
                          </strong>{' '}
                          and tracks D = {dffD} live (Qm = {dffMasterQ}), while
                          the{' '}
                          <strong>
                            Slave latch is CLOSED and holds Q = {dffSlaveQ}
                          </strong>
                          .
                        </span>
                      ) : (
                        <span>
                          Because <strong>CLK = 1</strong>, the{' '}
                          <strong>
                            Master latch is CLOSED (frozen at Qm = {dffMasterQ})
                          </strong>{' '}
                          so toggling D now won&apos;t sneak through, while the{' '}
                          <strong className="text-emerald-800">
                            Slave latch is OPEN (transparent)
                          </strong>{' '}
                          and outputs Q = {dffSlaveQ}!
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Dynamic Plain-English Explanation of the Current Result */}
                <p
                  className={`text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl border ${
                    currentCombinationalOutput === 1
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {selectedGate === 'NOT' &&
                    (notOut === 1
                      ? `Nice! Output Y is 1 because input A is 0, and NOT flips 0 into 1.`
                      : `Output Y is 0 because input A is 1, and NOT flips 1 into 0.`)}
                  {selectedGate === 'AND' &&
                    (andOut === 1
                      ? `Nice! Output Y is 1 because BOTH inputs A=1 and B=1 are ON together.`
                      : `Output Y is 0 because AND needs both inputs to be 1 (currently A=${inputA}, B=${inputB}).`)}
                  {selectedGate === 'OR' &&
                    (orOut === 1
                      ? `Nice! Output Y is 1 because at least one input is 1 (A=${inputA}, B=${inputB}).`
                      : `Output Y is 0 because both inputs A=0 and B=0 are OFF.`)}
                  {selectedGate === 'XOR' &&
                    (xorWires.Y === 1
                      ? `Nice! Output Y is 1 because inputs A=${inputA} and B=${inputB} are DIFFERENT.`
                      : `Output Y is 0 because inputs A=${inputA} and B=${inputB} are the SAME.`)}
                  {selectedGate === 'XNOR' &&
                    (xnorWires.Y === 1
                      ? `Nice! Output Y is 1 because inputs A=${inputA} and B=${inputB} are IDENTICAL twins!`
                      : `Output Y is 0 because inputs A=${inputA} and B=${inputB} are different.`)}
                  {selectedGate === 'DFF' &&
                    (dffLastAction === 'rising_edge'
                      ? `Clock ticked 0 → 1 ↑! The flip-flop copied D=${dffMasterQ} into saved memory Q=${dffSlaveQ}.`
                      : `No rising clock edge occurred on that toggle, so saved output Q continues holding ${dffSlaveQ}.`)}
                </p>
              </div>
            </SectionCard>

            {/* ============================================================= */}
            {/* SECTION (g): WHERE SAFELOCK USES IT (CLICKABLE BLOCK TAGS)    */}
            {/* ============================================================= */}
            <SectionCard
              stepLetter="g"
              title="Where SafeLock Uses This Gate"
              icon={<Puzzle className="w-4 h-4" />}
              theme={theme}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {WHERE_SAFELOCK_USES_GATE[selectedGate].map((item, idx) => {
                  const blkTheme = BLOCK_THEMES[item.blockId];
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl bg-white border border-slate-200 p-3.5 flex flex-col justify-between gap-2.5 shadow-xs"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-900">
                            {item.title}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {item.detail}
                        </p>
                      </div>

                      {onJumpToBlock ? (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onJumpToBlock(item.blockId);
                          }}
                          className={`min-h-[40px] self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 transition-all cursor-pointer hover:scale-[1.02] ${blkTheme.tagBg} ${blkTheme.tagText}`}
                        >
                          <span>
                            Jump to {blkTheme.number}. {blkTheme.name}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      ) : (
                        <span
                          className={`self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 ${blkTheme.tagBg} ${blkTheme.tagText}`}
                        >
                          {blkTheme.number}. {blkTheme.name}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          </div>
        </div>
      </div>
    </div>
  );
};
