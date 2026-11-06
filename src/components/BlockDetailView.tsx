import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Gamepad2,
  Binary,
  Scale,
  Brain,
  BellRing,
  Calculator,
  Info,
} from 'lucide-react';
import {
  Bit,
  ButtonId,
  BUTTON_CONFIG,
  BUTTON_LIST,
  CircuitWireSnapshot,
  AND,
  OR,
  NOT,
  XNOR,
} from '../logic/gates';
import {
  BlockId,
  BLOCK_THEMES,
  SolidLetterCircle,
  LetterBitsBadge,
  StateWordsBadge,
  StrikeWordsBadge,
  BitPill,
  YouAreHereBadge,
  GateGuideDrawer,
  GateGuideTab,
  handleSvgDiagramGateClick,
  SvgFriendlyWire,
  SvgBitBadge,
  SvgSolidLetterNode,
  wireColor,
  formatStateInWords,
  formatStrikesInWords,
} from './RealValueBadges';

interface BlockDetailViewProps {
  blockId: BlockId;
  wireSnapshot: CircuitWireSnapshot;
  latchedSnapshot: CircuitWireSnapshot;
  secretCode: [ButtonId, ButtonId, ButtonId, ButtonId];
  isFrozenPreEdge: boolean;
  onSelectBlock: (id: BlockId) => void;
  onBackToOverview: () => void;
  onOpenFullCircuit: () => void;
  onOpenGateGuide?: (gate?: GateGuideTab) => void;
}

const BLOCK_ORDER: BlockId[] = [
  'buttons',
  'encoder',
  'comparator',
  'memory',
  'output',
];

const BLOCK_ICONS: Record<BlockId, React.ReactNode> = {
  buttons: <Gamepad2 className="w-5 h-5" />,
  encoder: <Binary className="w-5 h-5" />,
  comparator: <Scale className="w-5 h-5" />,
  memory: <Brain className="w-5 h-5" />,
  output: <BellRing className="w-5 h-5" />,
};

const BLOCK_DETAILS: Record<
  BlockId,
  {
    topic: string;
    explanation: string;
    mathFormula: string;
  }
> = {
  buttons: {
    topic: 'Digital Input Switches & Key-Detect',
    explanation:
      'Pressing one of the four colour buttons sends a single 1-signal down that button’s wire and turns on the Key-Detect gate (K = 1) so the circuit knows a real press happened.',
    mathFormula: 'K = OR(OR(A, B), OR(C, D))',
  },
  encoder: {
    topic: '4-to-2 Binary Encoder & Clock Gating',
    explanation:
      'Two OR gates translate your chosen letter into a 2-bit number (00, 01, 10, or 11), while the Key-Detect wire K = 1 tells pressing A (00) apart from pressing nothing at all (00).',
    mathFormula: 'I1 = OR(C, D),  I0 = OR(B, D),  K = OR(A, B, C, D)',
  },
  comparator: {
    topic: '4:1 Multiplexer (Decoder + AND-OR) & XNOR Comparator',
    explanation:
      'First, a Multiplexer looks at what step you are on and picks the expected passcode letter; then two XNOR "twins detector" gates and an AND gate check if your press matches it.',
    mathFormula:
      'Di = Decoder(Q1, Q0);  Eb = OR(AND(Di, Si_b));  MATCH = AND(XNOR(I1, E1), XNOR(I0, E0))',
  },
  memory: {
    topic: 'Next-State Logic & 5 Edge-Triggered D Flip-Flops',
    explanation:
      'Five 1-bit memory boxes (D flip-flops) remember which step of the passcode you have reached (Q2 Q1 Q0) and how many wrong strikes you have made (W1 W0).',
    mathFormula:
      'Q2⁺ = Q2 + ACT·(M·Q1·Q0 + M′·L2);  Q1⁺ = ACT·M·(Q1⊕Q0);  Q0⁺ = Q2·Q0 + ACT·(M·Q0′ + M′·L2);  W1⁺ = W1 + ACT·M′·W0;  W0⁺ = W0 ⊕ (ACT·M′)',
  },
  output: {
    topic: 'Output State & Strike Shield Decoders',
    explanation:
      'Simple AND and OR gates read the memory boxes to unlock the green padlock at state 100, sound the red siren at state 101, and light up the 3 strike shields.',
    mathFormula:
      'UNLOCK = AND(Q2, NOT(Q0));  ALARM = AND(Q2, Q0);  Shield1 = OR(W1, W0);  Shield2 = W1;  Shield3 = AND(W1, W0)',
  },
};

export const BlockDetailView: React.FC<BlockDetailViewProps> = ({
  blockId,
  wireSnapshot,
  latchedSnapshot,
  secretCode,
  isFrozenPreEdge,
  onSelectBlock,
  onBackToOverview,
  onOpenFullCircuit,
  onOpenGateGuide,
}) => {
  const [showMaths, setShowMaths] = useState(false);
  const [activeGateTip, setActiveGateTip] = useState<string | null>(null);

  const currentIdx = BLOCK_ORDER.indexOf(blockId);
  const prevBlock =
    BLOCK_ORDER[(currentIdx - 1 + BLOCK_ORDER.length) % BLOCK_ORDER.length];
  const nextBlock = BLOCK_ORDER[(currentIdx + 1) % BLOCK_ORDER.length];
  const theme = BLOCK_THEMES[blockId];
  const info = BLOCK_DETAILS[blockId];

  const stateInfo = formatStateInWords(
    wireSnapshot.Q2,
    wireSnapshot.Q1,
    wireSnapshot.Q0
  );
  const strikeInfo = formatStrikesInWords(wireSnapshot.W1, wireSnapshot.W0);
  const nextStateInfo = formatStateInWords(
    wireSnapshot.Q2_next,
    wireSnapshot.Q1_next,
    wireSnapshot.Q0_next
  );
  const nextStrikeInfo = formatStrikesInWords(
    wireSnapshot.W1_next,
    wireSnapshot.W0_next
  );
  const latchedStateInfo = formatStateInWords(
    latchedSnapshot.Q2,
    latchedSnapshot.Q1,
    latchedSnapshot.Q0
  );
  const latchedStrikeInfo = formatStrikesInWords(
    latchedSnapshot.W1,
    latchedSnapshot.W0
  );

  return (
    <div className="mt-4 space-y-5 text-slate-800">
      {/* Top Navigation & Tool Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-100/90 border border-slate-200 rounded-2xl p-3">
        <button
          type="button"
          onClick={onBackToOverview}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-sm font-semibold text-slate-800 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to blocks</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectBlock(prevBlock)}
            className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-sm font-medium text-slate-700 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>Prev</span>
          </button>
          <span className="font-mono text-xs font-bold text-slate-600 px-2 whitespace-nowrap">
            {currentIdx + 1} / 5
          </span>
          <button
            type="button"
            onClick={() => onSelectBlock(nextBlock)}
            className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-sm font-medium text-slate-700 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowMaths((m) => !m)}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              showMaths
                ? 'bg-violet-100 border-violet-300 text-violet-900'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 shrink-0" />
            <span>{showMaths ? 'Hide the maths' : 'Show the maths'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenFullCircuit}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            <span>View full circuit</span>
          </button>
        </div>
      </div>

      {/* Block Header Banner in the Block's Theme Colour */}
      <div
        className={`rounded-3xl border-2 ${theme.pastelBorder} ${theme.pastelBg} overflow-hidden shadow-sm`}
      >
        <div className={`h-2.5 w-full ${theme.topBarBg}`} />
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5">
              <span
                style={{ color: theme.hex }}
                className="p-2 rounded-2xl bg-white shadow-xs border border-slate-200/80"
              >
                {BLOCK_ICONS[blockId]}
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    {theme.number}. {theme.name} &mdash;{' '}
                    <span className="font-normal text-slate-700">
                      &ldquo;{theme.friendlySubtitle}&rdquo;
                    </span>
                  </h3>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${theme.tagBg} ${theme.tagText}`}
                  >
                    {info.topic}
                  </span>
                </div>
              </div>
            </div>

            {isFrozenPreEdge && (
              <span className="text-xs font-bold text-amber-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-full">
                Holding press snapshot for 1s
              </span>
            )}
          </div>

          <p className="text-sm sm:text-base text-slate-800 leading-relaxed mt-2">
            {info.explanation}
          </p>

          {showMaths && (
            <div className="mt-3 p-3 rounded-2xl bg-white/90 border border-slate-200 flex items-center gap-2 overflow-x-auto">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0">
                Boolean Equation:
              </span>
              <code className="font-mono text-xs sm:text-sm text-slate-800 font-semibold whitespace-nowrap">
                {info.mathFormula}
              </code>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Gate Guide + Tap Tooltip Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <GateGuideDrawer onOpenGateGuide={onOpenGateGuide} />
        {activeGateTip && (
          <div className="w-full sm:w-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-xs sm:text-sm text-amber-950 font-medium">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{activeGateTip}</span>
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* BLOCK 1: BUTTONS & KEY-DETECT GATE                                  */}
      {/* =================================================================== */}
      {blockId === 'buttons' && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-white border-2 border-teal-200 p-4 sm:p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-sm sm:text-base font-bold text-slate-900">
                Gate Diagram: Your 4 Buttons &amp; the &ldquo;Someone Pressed&rdquo; OR Gate
              </h4>
              <div className="flex items-center gap-2.5 flex-wrap">
                <LetterBitsBadge
                  b1={wireSnapshot.I1}
                  b0={wireSnapshot.I0}
                  varName="A B C D"
                  prefix="Pressed:"
                  isNone={wireSnapshot.K === 0}
                />
                <BitPill bit={wireSnapshot.K} label="K (Clock Enable)" />
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-2xl bg-slate-50/70 border border-slate-200/80 p-3">
              <svg
                viewBox="0 0 600 235"
                className="w-full h-auto min-w-[480px] cursor-pointer"
                role="img"
                aria-label="Buttons A, B, C, D and Key-Detect OR gate diagram"
                onClick={(e) => handleSvgDiagramGateClick(e, onOpenGateGuide)}
              >
                {BUTTON_LIST.map((btn, idx) => {
                  const cfg = BUTTON_CONFIG[btn];
                  const val = wireSnapshot[btn];
                  const y = 34 + idx * 48;
                  return (
                    <g key={btn}>
                      <rect
                        x="12"
                        y={y - 17}
                        width="132"
                        height="34"
                        rx="12"
                        fill={val === 1 ? '#F0FDFA' : '#FFFFFF'}
                        stroke={cfg.hex}
                        strokeWidth={val === 1 ? '2.5' : '1.5'}
                      />
                      <SvgSolidLetterNode cx={32} cy={y} btn={btn} r={11} />
                      <text
                        x="50"
                        y={y + 4}
                        className="font-sans text-[11px] font-bold"
                        fill="#0F172A"
                      >
                        ({cfg.bits[0]}
                        {cfg.bits[1]}) [{btn}]
                      </text>

                      <SvgFriendlyWire d={`M 144 ${y} L 235 ${y}`} bit={val} />
                      <SvgBitBadge x={190} y={y} bit={val} label={btn} />
                    </g>
                  );
                })}

                {/* OR(A, B) */}
                <SvgFriendlyWire
                  d="M 235 34 L 265 34 L 265 48 L 285 48"
                  bit={wireSnapshot.A}
                />
                <SvgFriendlyWire
                  d="M 235 82 L 265 82 L 265 68 L 285 68"
                  bit={wireSnapshot.B}
                />
                <g
                  onClick={() =>
                    setActiveGateTip(
                      'OR Gate: Outputs 1 if ANY of its inputs is 1.'
                    )
                  }
                  className="cursor-pointer"
                >
                  <path
                    d="M 280 36 C 300 36, 322 46, 334 58 C 322 70, 300 80, 280 80 Q 294 58 280 36 Z"
                    fill="#E0F2FE"
                    stroke={wireColor(wireSnapshot.orAB)}
                    strokeWidth="2.2"
                  />
                  <text
                    x="306"
                    y="62"
                    textAnchor="middle"
                    className="font-sans text-[10px] font-bold"
                    fill="#0369A1"
                  >
                    OR
                  </text>
                </g>

                {/* OR(C, D) */}
                <SvgFriendlyWire
                  d="M 235 130 L 265 130 L 265 144 L 285 144"
                  bit={wireSnapshot.C}
                />
                <SvgFriendlyWire
                  d="M 235 178 L 265 178 L 265 164 L 285 164"
                  bit={wireSnapshot.D}
                />
                <g
                  onClick={() =>
                    setActiveGateTip(
                      'OR Gate: Outputs 1 if ANY of its inputs is 1.'
                    )
                  }
                  className="cursor-pointer"
                >
                  <path
                    d="M 280 132 C 300 132, 322 142, 334 154 C 322 166, 300 176, 280 176 Q 294 154 280 132 Z"
                    fill="#E0F2FE"
                    stroke={wireColor(wireSnapshot.orCD)}
                    strokeWidth="2.2"
                  />
                  <text
                    x="306"
                    y="158"
                    textAnchor="middle"
                    className="font-sans text-[10px] font-bold"
                    fill="#0369A1"
                  >
                    OR
                  </text>
                </g>

                {/* Final OR for K */}
                <SvgFriendlyWire
                  d="M 334 58 L 395 58 L 395 96 L 420 96"
                  bit={wireSnapshot.orAB}
                />
                <SvgBitBadge x={365} y={58} bit={wireSnapshot.orAB} label="A+B" />

                <SvgFriendlyWire
                  d="M 334 154 L 395 154 L 395 116 L 420 116"
                  bit={wireSnapshot.orCD}
                />
                <SvgBitBadge x={365} y={154} bit={wireSnapshot.orCD} label="C+D" />

                <g
                  onClick={() =>
                    setActiveGateTip(
                      'OR Gate (Key-Detect K): Outputs 1 whenever A, B, C, or D is pressed!'
                    )
                  }
                  className="cursor-pointer"
                >
                  <path
                    d="M 415 82 C 438 82, 462 93, 475 106 C 462 119, 438 130, 415 130 Q 430 106 415 82 Z"
                    fill="#CCFBF1"
                    stroke={wireColor(wireSnapshot.K)}
                    strokeWidth="2.5"
                  />
                  <text
                    x="442"
                    y="110"
                    textAnchor="middle"
                    className="font-sans text-[10px] font-bold"
                    fill="#0F766E"
                  >
                    OR
                  </text>
                </g>

                <SvgFriendlyWire d="M 475 106 L 580 106" bit={wireSnapshot.K} />
                <SvgBitBadge
                  x={532}
                  y={106}
                  bit={wireSnapshot.K}
                  label="K (Key)"
                  width={76}
                />
              </svg>
            </div>

            {/* "What is happening" friendly caption */}
            <div className="mt-3 p-3.5 rounded-2xl bg-teal-50/90 border border-teal-200 flex items-center gap-2 text-sm text-teal-950">
              <strong className="font-bold shrink-0">What is happening:</strong>
              {wireSnapshot.pressedButton ? (
                <span className="inline-flex items-center gap-1.5 flex-wrap">
                  <span>You pressed</span>
                  <SolidLetterCircle btn={wireSnapshot.pressedButton} size="sm" />
                  <span>
                    ({BUTTON_CONFIG[wireSnapshot.pressedButton].bits[0]}
                    {BUTTON_CONFIG[wireSnapshot.pressedButton].bits[1]}), so its
                    wire lit up green (1) and the OR gate turned on{' '}
                    <code className="font-mono font-bold">K = 1</code> to tell
                    the clock to tick!
                  </span>
                </span>
              ) : (
                <span>
                  No button is being pressed right now, so all four button wires
                  are grey (0) and <code className="font-mono font-bold">K = 0</code>.
                </span>
              )}
            </div>
          </div>

          {/* Truth Table for Block 1 */}
          <div className="rounded-3xl bg-white border-2 border-teal-200 overflow-hidden shadow-xs">
            <div className="px-5 py-3 bg-teal-100/90 border-b border-teal-200">
              <h4 className="text-sm sm:text-base font-bold text-teal-950">
                Truth Table: Which Button Was Pressed?
              </h4>
            </div>
            <div className="overflow-x-auto p-4">
              <table className="w-full text-left border-collapse text-sm min-w-[500px]">
                <thead>
                  <tr className="border-b-2 border-teal-200 text-teal-950 bg-teal-50/70">
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Button Action
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      A
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      B
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      C
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      D
                    </th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Key-Detect [K]
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[
                    {
                      btn: null as ButtonId | null,
                      A: 0 as Bit,
                      B: 0 as Bit,
                      C: 0 as Bit,
                      D: 0 as Bit,
                    },
                    {
                      btn: 'A' as ButtonId,
                      A: 1 as Bit,
                      B: 0 as Bit,
                      C: 0 as Bit,
                      D: 0 as Bit,
                    },
                    {
                      btn: 'B' as ButtonId,
                      A: 0 as Bit,
                      B: 1 as Bit,
                      C: 0 as Bit,
                      D: 0 as Bit,
                    },
                    {
                      btn: 'C' as ButtonId,
                      A: 0 as Bit,
                      B: 0 as Bit,
                      C: 1 as Bit,
                      D: 0 as Bit,
                    },
                    {
                      btn: 'D' as ButtonId,
                      A: 0 as Bit,
                      B: 0 as Bit,
                      C: 0 as Bit,
                      D: 1 as Bit,
                    },
                  ].map((row, i) => {
                    const kVal = OR(OR(row.A, row.B), OR(row.C, row.D));
                    const isLive = wireSnapshot.pressedButton === row.btn;
                    return (
                      <tr
                        key={i}
                        className={
                          isLive
                            ? 'bg-emerald-100/90 text-slate-900 font-bold'
                            : i % 2 === 1
                            ? 'bg-slate-50/70 text-slate-700'
                            : 'bg-white text-slate-700'
                        }
                      >
                        <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                          {row.btn === null ? (
                            <span className="text-slate-600">
                              None (No button pressed)
                            </span>
                          ) : (
                            <LetterBitsBadge
                              b1={BUTTON_CONFIG[row.btn].bits[0]}
                              b0={BUTTON_CONFIG[row.btn].bits[1]}
                              varName={row.btn}
                              compact
                            />
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono align-middle">
                          {row.A}
                        </td>
                        <td className="py-2.5 px-3 font-mono align-middle">
                          {row.B}
                        </td>
                        <td className="py-2.5 px-3 font-mono align-middle">
                          {row.C}
                        </td>
                        <td className="py-2.5 px-3 font-mono align-middle">
                          {row.D}
                        </td>
                        <td className="py-2.5 px-3 align-middle">
                          <div className="flex items-center justify-between gap-3">
                            <BitPill
                              bit={kVal}
                              label={kVal === 1 ? 'Key Pressed' : 'Idle'}
                            />
                            {isLive && <YouAreHereBadge />}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* BLOCK 2: ENCODER & KEY-DETECT                                       */}
      {/* =================================================================== */}
      {blockId === 'encoder' && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-white border-2 border-sky-200 p-4 sm:p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-sm sm:text-base font-bold text-slate-900">
                Gate Diagram: Turning Your Letter into a 2-Bit Number
              </h4>
              <div className="flex items-center gap-2.5 flex-wrap">
                <LetterBitsBadge
                  b1={wireSnapshot.I1}
                  b0={wireSnapshot.I0}
                  varName="I1 I0"
                  prefix="Encoded:"
                  isNone={wireSnapshot.K === 0}
                />
                <BitPill bit={wireSnapshot.K} label="K" />
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-2xl bg-slate-50/70 border border-slate-200/80 p-3">
              <svg
                viewBox="0 0 620 250"
                className="w-full h-auto min-w-[500px] cursor-pointer"
                role="img"
                aria-label="Encoder gate diagram showing I1 = OR(C,D), I0 = OR(B,D), and K"
                onClick={(e) => handleSvgDiagramGateClick(e, onOpenGateGuide)}
              >
                {BUTTON_LIST.map((btn, idx) => {
                  const cfg = BUTTON_CONFIG[btn];
                  const val = wireSnapshot[btn];
                  const y = 35 + idx * 52;
                  return (
                    <g key={btn}>
                      <SvgSolidLetterNode cx={26} cy={y} btn={btn} r={11} />
                      <text
                        x="43"
                        y={y + 4}
                        className="font-sans text-[11px] font-bold"
                        fill="#0F172A"
                      >
                        ({cfg.bits[0]}
                        {cfg.bits[1]}) [{btn}]
                      </text>
                      <SvgFriendlyWire d={`M 105 ${y} L 220 ${y}`} bit={val} />
                      <SvgBitBadge x={148} y={y} bit={val} label={btn} />
                    </g>
                  );
                })}

                <text
                  x="228"
                  y="28"
                  className="font-sans text-[11px] font-semibold"
                  fill="#475569"
                >
                  A is 00, so K=1 tells A apart from &ldquo;no press&rdquo; (00, K=0)
                </text>

                {/* I1 = OR(C, D) */}
                <SvgFriendlyWire
                  d="M 190 139 L 190 72 L 300 72"
                  bit={wireSnapshot.C}
                />
                <SvgFriendlyWire
                  d="M 205 191 L 205 94 L 300 94"
                  bit={wireSnapshot.D}
                />
                <g
                  onClick={() =>
                    setActiveGateTip(
                      'OR Gate (First Bit I1): Outputs 1 when you press C (10) or D (11).'
                    )
                  }
                  className="cursor-pointer"
                >
                  <path
                    d="M 295 60 C 318 60, 342 71, 355 83 C 342 95, 318 106, 295 106 Q 310 83 295 60 Z"
                    fill="#E0F2FE"
                    stroke={wireColor(wireSnapshot.I1)}
                    strokeWidth="2.2"
                  />
                  <text
                    x="323"
                    y="87"
                    textAnchor="middle"
                    className="font-sans text-[10px] font-bold"
                    fill="#0369A1"
                  >
                    OR
                  </text>
                </g>
                <SvgFriendlyWire d="M 355 83 L 585 83" bit={wireSnapshot.I1} />
                <SvgBitBadge
                  x={480}
                  y={83}
                  bit={wireSnapshot.I1}
                  label="I1 (1st Bit)"
                  width={84}
                />

                {/* I0 = OR(B, D) */}
                <SvgFriendlyWire
                  d="M 175 87 L 175 136 L 300 136"
                  bit={wireSnapshot.B}
                />
                <SvgFriendlyWire
                  d="M 205 191 L 265 191 L 265 158 L 300 158"
                  bit={wireSnapshot.D}
                />
                <g
                  onClick={() =>
                    setActiveGateTip(
                      'OR Gate (Second Bit I0): Outputs 1 when you press B (01) or D (11).'
                    )
                  }
                  className="cursor-pointer"
                >
                  <path
                    d="M 295 124 C 318 124, 342 135, 355 147 C 342 159, 318 170, 295 170 Q 310 147 295 124 Z"
                    fill="#E0F2FE"
                    stroke={wireColor(wireSnapshot.I0)}
                    strokeWidth="2.2"
                  />
                  <text
                    x="323"
                    y="151"
                    textAnchor="middle"
                    className="font-sans text-[10px] font-bold"
                    fill="#0369A1"
                  >
                    OR
                  </text>
                </g>
                <SvgFriendlyWire d="M 355 147 L 585 147" bit={wireSnapshot.I0} />
                <SvgBitBadge
                  x={480}
                  y={147}
                  bit={wireSnapshot.I0}
                  label="I0 (2nd Bit)"
                  width={84}
                />

                {/* K = OR(A, B, C, D) */}
                <SvgFriendlyWire
                  d="M 220 35 L 245 35 L 245 202 L 300 202"
                  bit={wireSnapshot.A}
                />
                <SvgFriendlyWire
                  d="M 265 191 L 265 220 L 300 220"
                  bit={OR(wireSnapshot.B, OR(wireSnapshot.C, wireSnapshot.D))}
                />
                <path
                  d="M 295 190 C 318 190, 342 200, 355 212 C 342 224, 318 234, 295 234 Q 310 212 295 190 Z"
                  fill="#CCFBF1"
                  stroke={wireColor(wireSnapshot.K)}
                  strokeWidth="2.2"
                />
                <text
                  x="323"
                  y="216"
                  textAnchor="middle"
                  className="font-sans text-[10px] font-bold"
                  fill="#0F766E"
                >
                  OR
                </text>
                <SvgFriendlyWire d="M 355 212 L 585 212" bit={wireSnapshot.K} />
                <SvgBitBadge
                  x={480}
                  y={212}
                  bit={wireSnapshot.K}
                  label="K (Key)"
                  width={84}
                />
              </svg>
            </div>

            {/* "What is happening" caption */}
            <div className="mt-3 p-3.5 rounded-2xl bg-sky-50/90 border border-sky-200 flex items-center gap-2 text-sm text-sky-950">
              <strong className="font-bold shrink-0">What is happening:</strong>
              {wireSnapshot.pressedButton ? (
                <span className="inline-flex items-center gap-1.5 flex-wrap">
                  <span>The encoder turned your press of</span>
                  <SolidLetterCircle btn={wireSnapshot.pressedButton} size="sm" />
                  <span>
                    into the 2-bit number{' '}
                    <code className="font-mono font-bold">
                      {wireSnapshot.I1}
                      {wireSnapshot.I0}
                    </code>{' '}
                    [I1 I0] with <code className="font-mono font-bold">K = 1</code>.
                  </span>
                </span>
              ) : (
                <span>
                  With no button pressed, the encoder wires sit at{' '}
                  <code className="font-mono font-bold">00</code> [I1 I0] and{' '}
                  <code className="font-mono font-bold">K = 0</code> so the lock
                  knows nobody pressed A (00).
                </span>
              )}
            </div>
          </div>

          {/* Truth Table for Encoder */}
          <div className="rounded-3xl bg-white border-2 border-sky-200 overflow-hidden shadow-xs">
            <div className="px-5 py-3 bg-sky-100/90 border-b border-sky-200">
              <h4 className="text-sm sm:text-base font-bold text-sky-950">
                Truth Table: Letter &rarr; 2-Bit Code [I1 I0] &amp; Key-Detect [K]
              </h4>
            </div>
            <div className="overflow-x-auto p-4">
              <table className="w-full text-left border-collapse text-sm min-w-[540px]">
                <thead>
                  <tr className="border-b-2 border-sky-200 text-sky-950 bg-sky-50/70">
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Pressed Button
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      1st Bit [I1]
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      2nd Bit [I0]
                    </th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Encoded Digit [I1 I0]
                    </th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Key-Detect [K]
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[
                    { btn: null as ButtonId | null, i1: 0 as Bit, i0: 0 as Bit, k: 0 as Bit },
                    { btn: 'A' as ButtonId, i1: 0 as Bit, i0: 0 as Bit, k: 1 as Bit },
                    { btn: 'B' as ButtonId, i1: 0 as Bit, i0: 1 as Bit, k: 1 as Bit },
                    { btn: 'C' as ButtonId, i1: 1 as Bit, i0: 0 as Bit, k: 1 as Bit },
                    { btn: 'D' as ButtonId, i1: 1 as Bit, i0: 1 as Bit, k: 1 as Bit },
                  ].map((r, idx) => {
                    const isLive = wireSnapshot.pressedButton === r.btn;
                    return (
                      <tr
                        key={idx}
                        className={
                          isLive
                            ? 'bg-emerald-100/90 text-slate-900 font-bold'
                            : idx % 2 === 1
                            ? 'bg-slate-50/70 text-slate-700'
                            : 'bg-white text-slate-700'
                        }
                      >
                        <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                          {r.btn === null ? (
                            <span className="text-slate-600">None (No press)</span>
                          ) : (
                            <LetterBitsBadge
                              b1={r.i1}
                              b0={r.i0}
                              varName={r.btn}
                              compact
                            />
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono align-middle">
                          {r.i1}
                        </td>
                        <td className="py-2.5 px-3 font-mono align-middle">
                          {r.i0}
                        </td>
                        <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                          <LetterBitsBadge
                            b1={r.i1}
                            b0={r.i0}
                            varName="I1 I0"
                            isNone={r.k === 0}
                            compact
                          />
                        </td>
                        <td className="py-2.5 px-3 align-middle">
                          <div className="flex items-center justify-between gap-3">
                            <BitPill
                              bit={r.k}
                              label={r.k === 1 ? 'Valid Key' : 'Idle'}
                            />
                            {isLive && <YouAreHereBadge />}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* BLOCK 3: COMPARATOR (MUX + XNOR EQUALITY COMPARATOR)                */}
      {/* =================================================================== */}
      {blockId === 'comparator' && (
        <div className="space-y-6">
          {/* PART 3A: 4:1 MUX */}
          <div className="rounded-3xl bg-white border-2 border-amber-200 p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm sm:text-base font-bold text-slate-900">
                  Part 1: The 4:1 Multiplexer &mdash; Picking Which Letter to Expect Next
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Reads your current step and selects that step&apos;s secret letter from your passcode.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <StateWordsBadge
                  q2={wireSnapshot.Q2}
                  q1={wireSnapshot.Q1}
                  q0={wireSnapshot.Q0}
                />
                <LetterBitsBadge
                  b1={wireSnapshot.E1}
                  b0={wireSnapshot.E0}
                  varName="E1 E0"
                  prefix="Expects:"
                />
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-2xl bg-slate-50/70 border border-slate-200/80 p-3">
              <svg
                viewBox="0 0 680 300"
                className="w-full h-auto min-w-[560px] cursor-pointer"
                role="img"
                aria-label="4:1 Multiplexer built from 2-to-4 decoder and AND-OR plane"
                onClick={(e) => handleSvgDiagramGateClick(e, onOpenGateGuide)}
              >
                <text
                  x="14"
                  y="28"
                  className="font-sans text-[11px] font-bold"
                  fill="#0F172A"
                >
                  Step Selector: Q1={wireSnapshot.Q1}, Q0={wireSnapshot.Q0} (
                  {stateInfo.stateName})
                </text>
                <SvgBitBadge x={45} y={56} bit={wireSnapshot.Q1} label="Q1" />
                <SvgBitBadge
                  x={115}
                  y={56}
                  bit={wireSnapshot.notQ1}
                  label="NOT Q1"
                />
                <SvgBitBadge x={45} y={88} bit={wireSnapshot.Q0} label="Q0" />
                <SvgBitBadge
                  x={115}
                  y={88}
                  bit={wireSnapshot.notQ0}
                  label="NOT Q0"
                />

                {([0, 1, 2, 3] as const).map((stepIdx) => {
                  const y = 45 + stepIdx * 64;
                  const dBit =
                    stepIdx === 0
                      ? wireSnapshot.D0
                      : stepIdx === 1
                      ? wireSnapshot.D1
                      : stepIdx === 2
                      ? wireSnapshot.D2
                      : wireSnapshot.D3;
                  const codeBtn = secretCode[stepIdx];
                  const cfg = BUTTON_CONFIG[codeBtn];
                  const [s1, s0] = cfg.bits;
                  const m1 =
                    stepIdx === 0
                      ? wireSnapshot.m1_0
                      : stepIdx === 1
                      ? wireSnapshot.m1_1
                      : stepIdx === 2
                      ? wireSnapshot.m1_2
                      : wireSnapshot.m1_3;
                  const m0 =
                    stepIdx === 0
                      ? wireSnapshot.m0_0
                      : stepIdx === 1
                      ? wireSnapshot.m0_1
                      : stepIdx === 2
                      ? wireSnapshot.m0_2
                      : wireSnapshot.m0_3;

                  return (
                    <g key={stepIdx}>
                      {/* Decoder AND Gate */}
                      <path
                        d={`M 165 ${y - 16} L 200 ${y - 16} A 16 16 0 0 1 200 ${
                          y + 16
                        } L 165 ${y + 16} Z`}
                        fill="#FEF3C7"
                        stroke={wireColor(dBit)}
                        strokeWidth="2"
                      />
                      <text
                        x="188"
                        y={y + 4}
                        textAnchor="middle"
                        className="font-sans text-[9px] font-bold"
                        fill="#92400E"
                      >
                        AND
                      </text>

                      <SvgFriendlyWire
                        d={`M 216 ${y} L 295 ${y}`}
                        bit={dBit}
                      />
                      <SvgBitBadge
                        x={252}
                        y={y}
                        bit={dBit}
                        label={`D${stepIdx}`}
                      />

                      {/* Passcode Step Box with Solid Letter Circle */}
                      <rect
                        x="295"
                        y={y - 22}
                        width="136"
                        height="44"
                        rx="10"
                        fill={dBit === 1 ? '#FFFBEB' : '#FFFFFF'}
                        stroke={dBit === 1 ? '#F59E0B' : '#CBD5E1'}
                        strokeWidth={dBit === 1 ? '2.2' : '1.5'}
                      />
                      <SvgSolidLetterNode
                        cx={315}
                        cy={y - 3}
                        btn={codeBtn}
                        r={10}
                      />
                      <text
                        x="332"
                        y={y}
                        className="font-sans text-[10px] font-bold"
                        fill="#0F172A"
                      >
                        Step {stepIdx + 1}: ({s1}
                        {s0})
                      </text>
                      <text
                        x="332"
                        y={y + 14}
                        className="font-mono text-[9px]"
                        fill="#64748B"
                      >
                        [S{stepIdx}={s1}
                        {s0}]
                      </text>

                      {/* AND Plane */}
                      <SvgFriendlyWire
                        d={`M 431 ${y - 9} L 460 ${y - 9}`}
                        bit={m1}
                      />
                      <SvgFriendlyWire
                        d={`M 431 ${y + 9} L 460 ${y + 9}`}
                        bit={m0}
                      />
                      <rect
                        x="460"
                        y={y - 19}
                        width="58"
                        height="17"
                        rx="5"
                        fill="#FEF3C7"
                        stroke={wireColor(m1)}
                      />
                      <text
                        x="489"
                        y={y - 8}
                        textAnchor="middle"
                        className="font-mono text-[9px] font-bold"
                        fill="#78350F"
                      >
                        AND:{m1}
                      </text>
                      <rect
                        x="460"
                        y={y + 2}
                        width="58"
                        height="17"
                        rx="5"
                        fill="#FEF3C7"
                        stroke={wireColor(m0)}
                      />
                      <text
                        x="489"
                        y={y + 13}
                        textAnchor="middle"
                        className="font-mono text-[9px] font-bold"
                        fill="#78350F"
                      >
                        AND:{m0}
                      </text>

                      <SvgFriendlyWire
                        d={`M 518 ${y - 11} L 560 95`}
                        bit={m1}
                      />
                      <SvgFriendlyWire
                        d={`M 518 ${y + 11} L 560 195`}
                        bit={m0}
                      />
                    </g>
                  );
                })}

                {/* OR Gates for E1, E0 */}
                <path
                  d="M 555 72 C 578 72, 600 82, 612 95 C 600 108, 578 118, 555 118 Q 568 95 555 72 Z"
                  fill="#E0F2FE"
                  stroke={wireColor(wireSnapshot.E1)}
                  strokeWidth="2.2"
                />
                <text
                  x="582"
                  y="99"
                  textAnchor="middle"
                  className="font-sans text-[10px] font-bold"
                  fill="#0369A1"
                >
                  OR
                </text>
                <SvgBitBadge
                  x={646}
                  y={95}
                  bit={wireSnapshot.E1}
                  label="E1"
                />

                <path
                  d="M 555 172 C 578 172, 600 182, 612 195 C 600 208, 578 218, 555 218 Q 568 195 555 172 Z"
                  fill="#E0F2FE"
                  stroke={wireColor(wireSnapshot.E0)}
                  strokeWidth="2.2"
                />
                <text
                  x="582"
                  y="199"
                  textAnchor="middle"
                  className="font-sans text-[10px] font-bold"
                  fill="#0369A1"
                >
                  OR
                </text>
                <SvgBitBadge
                  x={646}
                  y={195}
                  bit={wireSnapshot.E0}
                  label="E0"
                />
              </svg>
            </div>

            {/* MUX Truth Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm min-w-[580px]">
                <thead>
                  <tr className="border-b-2 border-amber-200 text-amber-950 bg-amber-100/80">
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Current Step / State
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      Select [Q1 Q0]
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      Decoder Wire
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      ACT = NOT(Q2)
                    </th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Expected Digit [E1 E0]
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {([0, 1, 2, 3] as const).map((stepIdx) => {
                    const q1: Bit = stepIdx >= 2 ? 1 : 0;
                    const q0: Bit = stepIdx % 2 === 1 ? 1 : 0;
                    const expectedBtn = secretCode[stepIdx];
                    const [b1, b0] = BUTTON_CONFIG[expectedBtn].bits;
                    const isLive =
                      wireSnapshot.Q2 === 0 &&
                      wireSnapshot.Q1 === q1 &&
                      wireSnapshot.Q0 === q0;
                    return (
                      <tr
                        key={stepIdx}
                        className={
                          isLive
                            ? 'bg-emerald-100/90 text-slate-900 font-bold'
                            : stepIdx % 2 === 1
                            ? 'bg-slate-50/70 text-slate-700'
                            : 'bg-white text-slate-700'
                        }
                      >
                        <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                          Step {stepIdx + 1} of 4{' '}
                          <span className="whitespace-nowrap">
                            (S{stepIdx} = 0{q1}
                            {q0})
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono align-middle">
                          {q1}
                          {q0}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-emerald-700 font-bold align-middle whitespace-nowrap">
                          D{stepIdx} = 1
                        </td>
                        <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                          <BitPill bit={1} label="ACT" />
                        </td>
                        <td className="py-2.5 px-3 align-middle">
                          <div className="flex items-center justify-between gap-3">
                            <LetterBitsBadge
                              b1={b1}
                              b0={b0}
                              varName="E1 E0"
                              compact
                            />
                            {isLive && <YouAreHereBadge />}
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {/* Terminal Rows: UNLOCK & LOCKOUT */}
                  <tr
                    className={
                      wireSnapshot.UNLOCK === 1
                        ? 'bg-emerald-100/90 text-slate-900 font-bold'
                        : 'bg-slate-50 text-slate-600'
                    }
                  >
                    <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                      Unlocked{' '}
                      <span className="whitespace-nowrap">(UNLOCK = 100)</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono align-middle">00</td>
                    <td className="py-2.5 px-3 font-mono align-middle whitespace-nowrap">
                      D0 = 1
                    </td>
                    <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                      <BitPill bit={0} label="ACT" />
                    </td>
                    <td className="py-2.5 px-3 text-xs sm:text-sm align-middle">
                      <div className="flex items-center justify-between gap-3">
                        <span className="min-w-0">
                          MUX outputs {secretCode[0]} (
                          {BUTTON_CONFIG[secretCode[0]].bits[0]}
                          {BUTTON_CONFIG[secretCode[0]].bits[1]}), but ACT = 0
                          gates next-state/strike logic (ignored)*
                        </span>
                        {wireSnapshot.UNLOCK === 1 && <YouAreHereBadge />}
                      </div>
                    </td>
                  </tr>

                  <tr
                    className={
                      wireSnapshot.LOCKOUT === 1
                        ? 'bg-rose-100/90 text-slate-900 font-bold'
                        : 'bg-slate-50 text-slate-600'
                    }
                  >
                    <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                      Locked Out{' '}
                      <span className="whitespace-nowrap">(LOCKOUT = 101)</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono align-middle">01</td>
                    <td className="py-2.5 px-3 font-mono align-middle whitespace-nowrap">
                      D1 = 1
                    </td>
                    <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                      <BitPill bit={0} label="ACT" />
                    </td>
                    <td className="py-2.5 px-3 text-xs sm:text-sm align-middle">
                      <div className="flex items-center justify-between gap-3">
                        <span className="min-w-0">
                          MUX outputs {secretCode[1]} (
                          {BUTTON_CONFIG[secretCode[1]].bits[0]}
                          {BUTTON_CONFIG[secretCode[1]].bits[1]}), but ACT = 0
                          gates next-state/strike logic (ignored)*
                        </span>
                        {wireSnapshot.LOCKOUT === 1 && <YouAreHereBadge />}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              *Footnote: In <strong>UNLOCK (100)</strong> and{' '}
              <strong>LOCKOUT (101)</strong>, the decoder still selects{' '}
              <code className="font-mono">D0</code> or{' '}
              <code className="font-mono">D1</code> and the MUX and comparator
              still operate, but <code className="font-mono">ACT = NOT(Q2) = 0</code>{' '}
              gates the next-state and strike logic so their result is ignored
              and no digit is expected.
            </p>
          </div>

          {/* PART 3B: 2-BIT EQUALITY COMPARATOR */}
          <div className="rounded-3xl bg-white border-2 border-amber-200 p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm sm:text-base font-bold text-slate-900">
                  Part 2: The Comparator &mdash; Checking If Your Press Matches
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Two XNOR &ldquo;twins detector&rdquo; gates check both bits, and the AND gate outputs MATCH = 1 only when both match.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <LetterBitsBadge
                  b1={wireSnapshot.I1}
                  b0={wireSnapshot.I0}
                  varName="I1 I0"
                  prefix="Pressed:"
                  isNone={wireSnapshot.K === 0}
                />
                <LetterBitsBadge
                  b1={wireSnapshot.E1}
                  b0={wireSnapshot.E0}
                  varName="E1 E0"
                  prefix="Expected:"
                />
                <BitPill bit={wireSnapshot.MATCH} label="MATCH" />
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-2xl bg-slate-50/70 border border-slate-200/80 p-3">
              <svg
                viewBox="0 0 560 210"
                className="w-full h-auto min-w-[440px] cursor-pointer"
                role="img"
                aria-label="2-Bit XNOR + AND Comparator Schematic"
                onClick={(e) => handleSvgDiagramGateClick(e, onOpenGateGuide)}
              >
                <g className="font-sans text-[11px] font-bold" fill="#0F172A">
                  <text x="12" y="44">
                    Pressed 1st Bit: {wireSnapshot.pressedButton ?? 'None(A)'}{' '}
                    [I1={wireSnapshot.I1}]
                  </text>
                  <text x="12" y="79">
                    Expected 1st Bit: {wireSnapshot.expectedButton} [E1=
                    {wireSnapshot.E1}]
                  </text>
                  <text x="12" y="139">
                    Pressed 2nd Bit: {wireSnapshot.pressedButton ?? 'None(A)'}{' '}
                    [I0={wireSnapshot.I0}]
                  </text>
                  <text x="12" y="174">
                    Expected 2nd Bit: {wireSnapshot.expectedButton} [E0=
                    {wireSnapshot.E0}]
                  </text>
                </g>

                <SvgFriendlyWire d="M 190 40 L 255 40" bit={wireSnapshot.I1} />
                <SvgFriendlyWire d="M 190 75 L 255 75" bit={wireSnapshot.E1} />
                <SvgFriendlyWire
                  d="M 190 135 L 255 135"
                  bit={wireSnapshot.I0}
                />
                <SvgFriendlyWire
                  d="M 190 170 L 255 170"
                  bit={wireSnapshot.E0}
                />

                <SvgBitBadge x={218} y={40} bit={wireSnapshot.I1} />
                <SvgBitBadge x={218} y={75} bit={wireSnapshot.E1} />
                <SvgBitBadge x={218} y={135} bit={wireSnapshot.I0} />
                <SvgBitBadge x={218} y={170} bit={wireSnapshot.E0} />

                {/* Top XNOR */}
                <g
                  onClick={() =>
                    setActiveGateTip(
                      'XNOR Gate: Twins detector! Outputs 1 when both inputs are the same.'
                    )
                  }
                  className="cursor-pointer"
                >
                  <path
                    d="M 248 30 Q 260 57.5 248 85"
                    stroke="#64748B"
                    strokeWidth="2"
                    fill="none"
                  />
                  <path
                    d="M 255 30 C 275 30, 295 40, 305 57.5 C 295 75, 275 85, 255 85 Q 267 57.5 255 30 Z"
                    fill="#CCFBF1"
                    stroke={wireColor(wireSnapshot.Eq1)}
                    strokeWidth="2.2"
                  />
                  <circle
                    cx="310"
                    cy="57.5"
                    r="4.5"
                    fill="#CCFBF1"
                    stroke={wireColor(wireSnapshot.Eq1)}
                    strokeWidth="2.2"
                  />
                  <text
                    x="278"
                    y="61"
                    textAnchor="middle"
                    className="font-sans text-[9px] font-bold"
                    fill="#0F766E"
                  >
                    XNOR
                  </text>
                </g>

                {/* Bottom XNOR */}
                <g
                  onClick={() =>
                    setActiveGateTip(
                      'XNOR Gate: Twins detector! Outputs 1 when both inputs are the same.'
                    )
                  }
                  className="cursor-pointer"
                >
                  <path
                    d="M 248 125 Q 260 152.5 248 180"
                    stroke="#64748B"
                    strokeWidth="2"
                    fill="none"
                  />
                  <path
                    d="M 255 125 C 275 125, 295 135, 305 152.5 C 295 170, 275 180, 255 180 Q 267 152.5 255 125 Z"
                    fill="#CCFBF1"
                    stroke={wireColor(wireSnapshot.Eq0)}
                    strokeWidth="2.2"
                  />
                  <circle
                    cx="310"
                    cy="152.5"
                    r="4.5"
                    fill="#CCFBF1"
                    stroke={wireColor(wireSnapshot.Eq0)}
                    strokeWidth="2.2"
                  />
                  <text
                    x="278"
                    y="156"
                    textAnchor="middle"
                    className="font-sans text-[9px] font-bold"
                    fill="#0F766E"
                  >
                    XNOR
                  </text>
                </g>

                <SvgFriendlyWire
                  d="M 315 57.5 L 375 57.5 L 375 92 L 405 92"
                  bit={wireSnapshot.Eq1}
                />
                <SvgFriendlyWire
                  d="M 315 152.5 L 375 152.5 L 375 118 L 405 118"
                  bit={wireSnapshot.Eq0}
                />
                <SvgBitBadge
                  x={346}
                  y={57.5}
                  bit={wireSnapshot.Eq1}
                  label="Eq1"
                />
                <SvgBitBadge
                  x={346}
                  y={152.5}
                  bit={wireSnapshot.Eq0}
                  label="Eq0"
                />

                {/* Final AND */}
                <g
                  onClick={() =>
                    setActiveGateTip(
                      'AND Gate: Outputs MATCH = 1 only if BOTH bits matched (Eq1 = 1 and Eq0 = 1).'
                    )
                  }
                  className="cursor-pointer"
                >
                  <path
                    d="M 405 80 L 432 80 A 25 25 0 0 1 432 130 L 405 130 Z"
                    fill="#FEF3C7"
                    stroke={wireColor(wireSnapshot.MATCH)}
                    strokeWidth="2.2"
                  />
                  <text
                    x="429"
                    y="109"
                    textAnchor="middle"
                    className="font-sans text-[10px] font-bold"
                    fill="#92400E"
                  >
                    AND
                  </text>
                </g>

                <SvgFriendlyWire
                  d="M 457 105 L 545 105"
                  bit={wireSnapshot.MATCH}
                />
                <SvgBitBadge
                  x={502}
                  y={105}
                  bit={wireSnapshot.MATCH}
                  label="MATCH"
                  width={68}
                />
              </svg>
            </div>

            {/* "What is happening" caption */}
            <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 flex items-center gap-2 text-sm text-amber-950">
              <strong className="font-bold shrink-0">What is happening:</strong>
              {wireSnapshot.pressedButton ? (
                <span className="inline-flex items-center gap-1.5 flex-wrap">
                  <span>You pressed</span>
                  <SolidLetterCircle btn={wireSnapshot.pressedButton} size="sm" />
                  <span>
                    ({wireSnapshot.I1}
                    {wireSnapshot.I0}). The lock expected
                  </span>
                  <SolidLetterCircle btn={wireSnapshot.expectedButton} size="sm" />
                  <span>
                    ({wireSnapshot.E1}
                    {wireSnapshot.E0}).{' '}
                    {wireSnapshot.MATCH === 1
                      ? 'Both bits match — MATCH = 1!'
                      : 'Not a match — MATCH = 0!'}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 flex-wrap">
                  <span>The lock is waiting for</span>
                  <SolidLetterCircle btn={wireSnapshot.expectedButton} size="sm" />
                  <span>
                    ({wireSnapshot.E1}
                    {wireSnapshot.E0}) [E1 E0]. Press a button above to test a
                    match!
                  </span>
                </span>
              )}
            </div>

            {/* All 16 Combinations Truth Table */}
            <div className="overflow-x-auto max-h-72 overflow-y-auto rounded-2xl border border-amber-200">
              <table className="w-full text-left border-collapse text-sm min-w-[540px]">
                <thead className="sticky top-0 z-10 bg-amber-100 text-amber-950 border-b-2 border-amber-200">
                  <tr>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Pressed [I1 I0]
                    </th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Expected [E1 E0]
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      1st Bit [Eq1]
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      2nd Bit [Eq0]
                    </th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Result [MATCH]
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {BUTTON_LIST.flatMap((pBtn) =>
                    BUTTON_LIST.map((eBtn, idx) => {
                      const [i1, i0] = BUTTON_CONFIG[pBtn].bits;
                      const [e1, e0] = BUTTON_CONFIG[eBtn].bits;
                      const eq1 = XNOR(i1, e1);
                      const eq0 = XNOR(i0, e0);
                      const m = AND(eq1, eq0);
                      const isLive =
                        wireSnapshot.I1 === i1 &&
                        wireSnapshot.I0 === i0 &&
                        wireSnapshot.E1 === e1 &&
                        wireSnapshot.E0 === e0;
                      return (
                        <tr
                          key={`${pBtn}-${eBtn}`}
                          className={
                            isLive
                              ? m === 1
                                ? 'bg-emerald-100/95 text-slate-900 font-bold'
                                : 'bg-rose-100/90 text-slate-900 font-bold'
                              : idx % 2 === 1
                              ? 'bg-slate-50/70 text-slate-700'
                              : 'bg-white text-slate-700'
                          }
                        >
                          <td className="py-2 px-3 align-middle whitespace-nowrap">
                            <LetterBitsBadge
                              b1={i1}
                              b0={i0}
                              varName="I1 I0"
                              compact
                            />
                          </td>
                          <td className="py-2 px-3 align-middle whitespace-nowrap">
                            <LetterBitsBadge
                              b1={e1}
                              b0={e0}
                              varName="E1 E0"
                              compact
                            />
                          </td>
                          <td className="py-2 px-3 font-mono align-middle">
                            {eq1}
                          </td>
                          <td className="py-2 px-3 font-mono align-middle">
                            {eq0}
                          </td>
                          <td className="py-2 px-3 align-middle">
                            <div className="flex items-center justify-between gap-3">
                              <BitPill
                                bit={m}
                                label={m === 1 ? 'MATCH!' : 'No'}
                              />
                              {isLive && <YouAreHereBadge />}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* BLOCK 4: MEMORY (NEXT-STATE & STRIKE LOGIC + 5 D FLIP-FLOPS)        */}
      {/* =================================================================== */}
      {blockId === 'memory' && (
        <div className="space-y-5">
          {/* 3-Stage Live Status Strip: Current (Q, W) -> D Inputs (Q+, W+) -> New Latched (Q, W) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-white border-2 border-violet-200 p-4 shadow-xs">
              <div className="text-xs font-bold text-violet-900 uppercase tracking-wide mb-2">
                1. Current Memory (Q, W)
              </div>
              <div className="space-y-2">
                <div>
                  <StateWordsBadge
                    q2={wireSnapshot.Q2}
                    q1={wireSnapshot.Q1}
                    q0={wireSnapshot.Q0}
                    varName="Q2 Q1 Q0"
                  />
                </div>
                <div>
                  <StrikeWordsBadge
                    w1={wireSnapshot.W1}
                    w0={wireSnapshot.W0}
                    varName="W1 W0"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-amber-50/80 border-2 border-amber-300 p-4 shadow-xs">
              <div className="text-xs font-bold text-amber-900 uppercase tracking-wide mb-2">
                2. Waiting at D Inputs (Q⁺, W⁺)
              </div>
              <div className="space-y-2">
                <div>
                  <StateWordsBadge
                    q2={wireSnapshot.Q2_next}
                    q1={wireSnapshot.Q1_next}
                    q0={wireSnapshot.Q0_next}
                    varName="Q2⁺ Q1⁺ Q0⁺"
                  />
                </div>
                <div>
                  <StrikeWordsBadge
                    w1={wireSnapshot.W1_next}
                    w0={wireSnapshot.W0_next}
                    varName="W1⁺ W0⁺"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50/80 border-2 border-emerald-300 p-4 shadow-xs">
              <div className="text-xs font-bold text-emerald-900 uppercase tracking-wide mb-2">
                3. Saved After Clock Tick (New Q, W)
              </div>
              <div className="space-y-2">
                <div>
                  <StateWordsBadge
                    q2={latchedSnapshot.Q2}
                    q1={latchedSnapshot.Q1}
                    q0={latchedSnapshot.Q0}
                    varName="New Q2 Q1 Q0"
                  />
                </div>
                <div>
                  <StrikeWordsBadge
                    w1={latchedSnapshot.W1}
                    w0={latchedSnapshot.W0}
                    varName="New W1 W0"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SVG Gate Diagram for Memory */}
          <div className="rounded-3xl bg-white border-2 border-violet-200 p-4 sm:p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-sm sm:text-base font-bold text-slate-900">
                Gate Diagram: Deciding the Next Step &amp; Saving into 5 D Flip-Flops
              </h4>
              <div className="flex items-center gap-2 flex-wrap">
                <BitPill bit={wireSnapshot.ACT} label="ACT" />
                <BitPill bit={wireSnapshot.MATCH} label="MATCH" />
                <BitPill bit={wireSnapshot.L2} label="L2 (2 Strikes)" />
                <BitPill bit={wireSnapshot.K} label="Clock Enable K" />
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-2xl bg-slate-50/70 border border-slate-200/80 p-3">
              <svg
                viewBox="0 0 680 340"
                className="w-full h-auto min-w-[560px] cursor-pointer"
                role="img"
                aria-label="Memory Next-State and Strike Counter Gate Diagram with 5 D Flip-Flops"
                onClick={(e) => handleSvgDiagramGateClick(e, onOpenGateGuide)}
              >
                <g className="font-sans text-[11px] font-bold" fill="#0F172A">
                  <text x="12" y="26">
                    Current Memory: {stateInfo.words} ({stateInfo.stateName} ={' '}
                    {stateInfo.bits})
                  </text>
                  <text x="12" y="44">
                    Current Strikes: {strikeInfo.words} (W = {strikeInfo.bits})
                  </text>
                </g>

                <SvgBitBadge x={48} y={70} bit={wireSnapshot.ACT} label="ACT" />
                <SvgBitBadge x={118} y={70} bit={wireSnapshot.MATCH} label="M" />
                <SvgBitBadge x={188} y={70} bit={wireSnapshot.L2} label="L2" />

                {/* Q2+ */}
                <rect
                  x="15"
                  y="92"
                  width="195"
                  height="34"
                  rx="8"
                  fill="#F3E8FF"
                  stroke={wireColor(wireSnapshot.q2OrTerm)}
                  strokeWidth="1.8"
                />
                <text
                  x="112"
                  y="112"
                  textAnchor="middle"
                  className="font-sans text-[10px] font-bold"
                  fill="#5B21B6"
                >
                  4th Correct or 3rd Strike ({wireSnapshot.q2OrTerm})
                </text>
                <SvgFriendlyWire
                  d="M 210 109 L 265 109"
                  bit={wireSnapshot.q2OrTerm}
                />
                <path
                  d="M 265 93 L 295 93 A 16 16 0 0 1 295 125 L 265 125 Z"
                  fill="#FEF3C7"
                  stroke={wireColor(wireSnapshot.actAndQ2Or)}
                  strokeWidth="2"
                />
                <text
                  x="286"
                  y="113"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#92400E"
                >
                  AND
                </text>
                <SvgFriendlyWire
                  d="M 311 109 L 365 109"
                  bit={wireSnapshot.actAndQ2Or}
                />
                <path
                  d="M 360 93 C 382 93, 404 101, 415 109 C 404 117, 382 125, 360 125 Q 372 109 360 93 Z"
                  fill="#E0F2FE"
                  stroke={wireColor(wireSnapshot.Q2_next)}
                  strokeWidth="2"
                />
                <text
                  x="386"
                  y="113"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#0369A1"
                >
                  OR
                </text>
                <SvgFriendlyWire
                  d="M 415 109 L 490 109"
                  bit={wireSnapshot.Q2_next}
                />
                <SvgBitBadge
                  x={452}
                  y={109}
                  bit={wireSnapshot.Q2_next}
                  label="Q2+"
                />

                {/* Q1+ */}
                <path
                  d="M 110 144 Q 122 160 110 176"
                  stroke="#64748B"
                  strokeWidth="2"
                  fill="none"
                />
                <path
                  d="M 117 144 C 140 144, 165 152, 178 160 C 165 168, 140 176, 117 176 Q 130 160 117 144 Z"
                  fill="#F3E8FF"
                  stroke={wireColor(wireSnapshot.q1XorQ0)}
                  strokeWidth="2"
                />
                <text
                  x="146"
                  y="164"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#5B21B6"
                >
                  XOR
                </text>
                <SvgFriendlyWire
                  d="M 178 160 L 295 160"
                  bit={wireSnapshot.q1XorQ0}
                />
                <SvgBitBadge
                  x={235}
                  y={160}
                  bit={wireSnapshot.q1XorQ0}
                  label="XOR"
                />
                <path
                  d="M 295 144 L 335 144 A 16 16 0 0 1 335 176 L 295 176 Z"
                  fill="#FEF3C7"
                  stroke={wireColor(wireSnapshot.Q1_next)}
                  strokeWidth="2"
                />
                <text
                  x="320"
                  y="164"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#92400E"
                >
                  AND
                </text>
                <SvgFriendlyWire
                  d="M 351 160 L 490 160"
                  bit={wireSnapshot.Q1_next}
                />
                <SvgBitBadge
                  x={452}
                  y={160}
                  bit={wireSnapshot.Q1_next}
                  label="Q1+"
                />

                {/* Q0+ */}
                <rect
                  x="15"
                  y="194"
                  width="195"
                  height="34"
                  rx="8"
                  fill="#F3E8FF"
                  stroke={wireColor(wireSnapshot.q0OrTerm)}
                  strokeWidth="1.8"
                />
                <text
                  x="112"
                  y="214"
                  textAnchor="middle"
                  className="font-sans text-[10px] font-bold"
                  fill="#5B21B6"
                >
                  Next Odd Step or Lockout ({wireSnapshot.q0OrTerm})
                </text>
                <SvgFriendlyWire
                  d="M 210 211 L 265 211"
                  bit={wireSnapshot.q0OrTerm}
                />
                <path
                  d="M 265 195 L 295 195 A 16 16 0 0 1 295 227 L 265 227 Z"
                  fill="#FEF3C7"
                  stroke={wireColor(wireSnapshot.actAndQ0Or)}
                  strokeWidth="2"
                />
                <text
                  x="286"
                  y="215"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#92400E"
                >
                  AND
                </text>
                <SvgFriendlyWire
                  d="M 311 211 L 365 211"
                  bit={wireSnapshot.actAndQ0Or}
                />
                <path
                  d="M 360 195 C 382 195, 404 203, 415 211 C 404 219, 382 227, 360 227 Q 372 211 360 195 Z"
                  fill="#E0F2FE"
                  stroke={wireColor(wireSnapshot.Q0_next)}
                  strokeWidth="2"
                />
                <text
                  x="386"
                  y="215"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#0369A1"
                >
                  OR
                </text>
                <SvgFriendlyWire
                  d="M 415 211 L 490 211"
                  bit={wireSnapshot.Q0_next}
                />
                <SvgBitBadge
                  x={452}
                  y={211}
                  bit={wireSnapshot.Q0_next}
                  label="Q0+"
                />

                {/* Strike Counter W1+, W0+ */}
                <rect
                  x="15"
                  y="252"
                  width="155"
                  height="68"
                  rx="8"
                  fill="#FFE4E6"
                  stroke={wireColor(wireSnapshot.wrongPulse)}
                  strokeWidth="1.8"
                />
                <text
                  x="92"
                  y="278"
                  textAnchor="middle"
                  className="font-sans text-[10px] font-bold"
                  fill="#9F1239"
                >
                  Wrong Press Signal
                </text>
                <text
                  x="92"
                  y="296"
                  textAnchor="middle"
                  className="font-mono text-[10px] font-bold"
                  fill="#9F1239"
                >
                  E = {wireSnapshot.wrongPulse}
                </text>

                <SvgFriendlyWire
                  d="M 170 266 L 365 266"
                  bit={wireSnapshot.w1Carry}
                />
                <SvgBitBadge
                  x={265}
                  y={266}
                  bit={wireSnapshot.w1Carry}
                  label="E·W0"
                />
                <path
                  d="M 360 250 C 382 250, 404 258, 415 266 C 404 274, 382 282, 360 282 Q 372 266 360 250 Z"
                  fill="#E0F2FE"
                  stroke={wireColor(wireSnapshot.W1_next)}
                  strokeWidth="2"
                />
                <text
                  x="386"
                  y="270"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#0369A1"
                >
                  OR
                </text>
                <SvgFriendlyWire
                  d="M 415 266 L 490 266"
                  bit={wireSnapshot.W1_next}
                />
                <SvgBitBadge
                  x={452}
                  y={266}
                  bit={wireSnapshot.W1_next}
                  label="W1+"
                />

                <SvgFriendlyWire
                  d="M 170 312 L 365 312"
                  bit={wireSnapshot.wrongPulse}
                />
                <path
                  d="M 358 296 Q 370 312 358 328"
                  stroke="#64748B"
                  strokeWidth="2"
                  fill="none"
                />
                <path
                  d="M 365 296 C 385 296, 404 304, 415 312 C 404 320, 385 328, 365 328 Q 377 312 365 296 Z"
                  fill="#F3E8FF"
                  stroke={wireColor(wireSnapshot.W0_next)}
                  strokeWidth="2"
                />
                <text
                  x="388"
                  y="316"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#5B21B6"
                >
                  XOR
                </text>
                <SvgFriendlyWire
                  d="M 415 312 L 490 312"
                  bit={wireSnapshot.W0_next}
                />
                <SvgBitBadge
                  x={452}
                  y={312}
                  bit={wireSnapshot.W0_next}
                  label="W0+"
                />

                {/* 5 D Flip-Flop Boxes */}
                {[
                  {
                    name: 'D-FF Q2',
                    y: 109,
                    d: wireSnapshot.Q2_next,
                    q: wireSnapshot.Q2,
                    newQ: latchedSnapshot.Q2,
                  },
                  {
                    name: 'D-FF Q1',
                    y: 160,
                    d: wireSnapshot.Q1_next,
                    q: wireSnapshot.Q1,
                    newQ: latchedSnapshot.Q1,
                  },
                  {
                    name: 'D-FF Q0',
                    y: 211,
                    d: wireSnapshot.Q0_next,
                    q: wireSnapshot.Q0,
                    newQ: latchedSnapshot.Q0,
                  },
                  {
                    name: 'D-FF W1',
                    y: 266,
                    d: wireSnapshot.W1_next,
                    q: wireSnapshot.W1,
                    newQ: latchedSnapshot.W1,
                  },
                  {
                    name: 'D-FF W0',
                    y: 312,
                    d: wireSnapshot.W0_next,
                    q: wireSnapshot.W0,
                    newQ: latchedSnapshot.W0,
                  },
                ].map((ff, i) => (
                  <g
                    key={i}
                    transform={`translate(490, ${ff.y - 20})`}
                    onClick={() =>
                      setActiveGateTip(
                        'D Flip-Flop: Copies its waiting D input into Q when the clock ticks (K=1).'
                      )
                    }
                    className="cursor-pointer"
                  >
                    <rect
                      width="175"
                      height="40"
                      rx="9"
                      fill="#FDF2F8"
                      stroke={ff.q === 1 ? '#10B981' : '#94A3B8'}
                      strokeWidth="2"
                    />
                    <text
                      x="10"
                      y="16"
                      className="font-sans text-[10px] font-bold"
                      fill="#831843"
                    >
                      {ff.name} (Clock K={wireSnapshot.K})
                    </text>
                    <text
                      x="10"
                      y="32"
                      className="font-mono text-[10px] font-bold"
                      fill="#065F46"
                    >
                      D={ff.d} | Q={ff.q} &rarr; New={ff.newQ}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* "What is happening" caption */}
            <div className="mt-3 p-3.5 rounded-2xl bg-violet-50/90 border border-violet-200 text-sm text-violet-950">
              <strong className="font-bold">What is happening: </strong>
              <span>
                Memory starts at <strong>{stateInfo.words}</strong> (
                <code className="font-mono">
                  {stateInfo.stateName} = {stateInfo.bits}
                </code>
                ) with <strong>{strikeInfo.words}</strong> (
                <code className="font-mono">W = {strikeInfo.bits}</code>). The
                gates prepare{' '}
                <strong>
                  {nextStateInfo.words} (Q⁺ = {nextStateInfo.bits})
                </strong>{' '}
                and{' '}
                <strong>
                  {nextStrikeInfo.words} (W⁺ = {nextStrikeInfo.bits})
                </strong>{' '}
                at the D inputs, and the clock tick saves{' '}
                <strong>
                  {latchedStateInfo.stateName} = {latchedStateInfo.bits}, W ={' '}
                  {latchedStrikeInfo.bits}
                </strong>
                .
              </span>
            </div>
          </div>

          {/* Condensed Next-State Truth Table */}
          <div className="rounded-3xl bg-white border-2 border-violet-200 overflow-hidden shadow-xs">
            <div className="px-5 py-3 bg-violet-100/90 border-b border-violet-200">
              <h4 className="text-sm sm:text-base font-bold text-violet-950">
                Truth Table: How Memory Decides the Next Step &amp; Strikes
              </h4>
            </div>
            <div className="overflow-x-auto p-4">
              <table className="w-full text-left border-collapse text-sm min-w-[640px]">
                <thead>
                  <tr className="border-b-2 border-violet-200 text-violet-950 bg-violet-50/70">
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Current State [Q2 Q1 Q0]
                    </th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Current Strikes [W1 W0]
                    </th>
                    <th className="py-2.5 px-3 font-mono whitespace-nowrap align-middle">
                      MATCH [M]
                    </th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Next State [Q2⁺ Q1⁺ Q0⁺]
                    </th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap align-middle">
                      Next Strikes [W1⁺ W0⁺]
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[
                    {
                      id: 's0-match',
                      currState: 'Step 1 of 4 (S0 = 000)',
                      strikes: `${strikeInfo.words} (W = ${strikeInfo.bits})`,
                      m: '1',
                      nextState: 'Step 2 of 4 (S1 = 001)',
                      nextStrikes: `Unchanged (${strikeInfo.bits})`,
                      active:
                        stateInfo.stateName === 'S0' &&
                        wireSnapshot.MATCH === 1,
                    },
                    {
                      id: 's1-match',
                      currState: 'Step 2 of 4 (S1 = 001)',
                      strikes: `${strikeInfo.words} (W = ${strikeInfo.bits})`,
                      m: '1',
                      nextState: 'Step 3 of 4 (S2 = 010)',
                      nextStrikes: `Unchanged (${strikeInfo.bits})`,
                      active:
                        stateInfo.stateName === 'S1' &&
                        wireSnapshot.MATCH === 1,
                    },
                    {
                      id: 's2-match',
                      currState: 'Step 3 of 4 (S2 = 010)',
                      strikes: `${strikeInfo.words} (W = ${strikeInfo.bits})`,
                      m: '1',
                      nextState: 'Step 4 of 4 (S3 = 011)',
                      nextStrikes: `Unchanged (${strikeInfo.bits})`,
                      active:
                        stateInfo.stateName === 'S2' &&
                        wireSnapshot.MATCH === 1,
                    },
                    {
                      id: 's3-match',
                      currState: 'Step 4 of 4 (S3 = 011)',
                      strikes: `${strikeInfo.words} (W = ${strikeInfo.bits})`,
                      m: '1',
                      nextState: 'Unlocked (UNLOCK = 100)',
                      nextStrikes: `Unchanged (${strikeInfo.bits})`,
                      active:
                        stateInfo.stateName === 'S3' &&
                        wireSnapshot.MATCH === 1,
                    },
                    {
                      id: 'wrong-lt2',
                      currState: 'Any Step S0..S3 (000..011)',
                      strikes: 'Fewer than 2 strikes (00 or 01)',
                      m: '0',
                      nextState: 'Reset to Step 1 (S0 = 000)',
                      nextStrikes: 'Add 1 strike (01 or 10)',
                      active:
                        wireSnapshot.ACT === 1 &&
                        wireSnapshot.MATCH === 0 &&
                        wireSnapshot.L2 === 0,
                    },
                    {
                      id: 'wrong-eq2',
                      currState: 'Any Step S0..S3 (000..011)',
                      strikes: '2 strikes (W = 10, L2 = 1)',
                      m: '0',
                      nextState: 'Locked Out (LOCKOUT = 101)',
                      nextStrikes: '3 strikes (W = 11)',
                      active:
                        wireSnapshot.ACT === 1 &&
                        wireSnapshot.MATCH === 0 &&
                        wireSnapshot.L2 === 1,
                    },
                    {
                      id: 'unlock-hold',
                      currState: 'Unlocked (UNLOCK = 100)',
                      strikes: `${strikeInfo.words} (W = ${strikeInfo.bits})`,
                      m: 'Any (ACT=0)',
                      nextState: 'Stay Unlocked (100)',
                      nextStrikes: `Stay (${strikeInfo.bits})`,
                      active: stateInfo.stateName === 'UNLOCK',
                    },
                    {
                      id: 'lockout-hold',
                      currState: 'Locked Out (LOCKOUT = 101)',
                      strikes: '3 strikes (W = 11)',
                      m: 'Any (ACT=0)',
                      nextState: 'Stay Locked Out (101)',
                      nextStrikes: 'Stay 3 strikes (11)',
                      active: stateInfo.stateName === 'LOCKOUT',
                    },
                  ].map((r, idx) => (
                    <tr
                      key={r.id}
                      className={
                        r.active
                          ? 'bg-emerald-100/95 text-slate-900 font-bold'
                          : idx % 2 === 1
                          ? 'bg-slate-50/70 text-slate-700'
                          : 'bg-white text-slate-700'
                      }
                    >
                      <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                        {r.currState}
                      </td>
                      <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                        {r.strikes}
                      </td>
                      <td className="py-2.5 px-3 font-mono align-middle whitespace-nowrap">
                        {r.m}
                      </td>
                      <td className="py-2.5 px-3 text-emerald-800 font-semibold align-middle whitespace-nowrap">
                        {r.nextState}
                      </td>
                      <td className="py-2.5 px-3 align-middle">
                        <div className="flex items-center justify-between gap-3">
                          <span className="whitespace-nowrap">
                            {r.nextStrikes}
                          </span>
                          {r.active && <YouAreHereBadge />}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* BLOCK 5: LOCK / ALARM (PINK #EC4899 THEME)                          */}
      {/* =================================================================== */}
      {blockId === 'output' && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-white border-2 border-pink-200 p-4 sm:p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-sm sm:text-base font-bold text-slate-900">
                Gate Diagram: Lighting Up the Padlock, Alarm &amp; 3 Strike Shields
              </h4>
              <div className="flex items-center gap-2 flex-wrap">
                <StateWordsBadge
                  q2={wireSnapshot.Q2}
                  q1={wireSnapshot.Q1}
                  q0={wireSnapshot.Q0}
                />
                <StrikeWordsBadge
                  w1={wireSnapshot.W1}
                  w0={wireSnapshot.W0}
                />
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-2xl bg-slate-50/70 border border-slate-200/80 p-3">
              <svg
                viewBox="0 0 620 265"
                className="w-full h-auto min-w-[480px] cursor-pointer"
                role="img"
                aria-label="Output decoding gates for Unlock LED, Alarm LED, and 3 Strike Shields"
                onClick={(e) => handleSvgDiagramGateClick(e, onOpenGateGuide)}
              >
                {/* Unlock LED = AND(Q2, NOT Q0) */}
                <text
                  x="15"
                  y="38"
                  className="font-sans text-[11px] font-bold"
                  fill="#0F172A"
                >
                  Q2 = {wireSnapshot.Q2}, NOT(Q0) = {wireSnapshot.notQ0}
                </text>
                <SvgFriendlyWire d="M 195 34 L 255 34" bit={wireSnapshot.Q2} />
                <SvgFriendlyWire
                  d="M 195 52 L 255 52"
                  bit={wireSnapshot.notQ0}
                />
                <path
                  d="M 255 22 L 290 22 A 20 20 0 0 1 290 62 L 255 62 Z"
                  fill="#FEF3C7"
                  stroke={wireColor(wireSnapshot.UNLOCK)}
                  strokeWidth="2.2"
                />
                <text
                  x="278"
                  y="46"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#92400E"
                >
                  AND
                </text>
                <SvgFriendlyWire
                  d="M 310 42 L 430 42"
                  bit={wireSnapshot.UNLOCK}
                />
                <SvgBitBadge
                  x={495}
                  y={42}
                  bit={wireSnapshot.UNLOCK}
                  label="UNLOCK (100)"
                  width={126}
                />

                {/* Alarm LED = AND(Q2, Q0) */}
                <text
                  x="15"
                  y="98"
                  className="font-sans text-[11px] font-bold"
                  fill="#0F172A"
                >
                  Q2 = {wireSnapshot.Q2}, Q0 = {wireSnapshot.Q0}
                </text>
                <SvgFriendlyWire d="M 195 94 L 255 94" bit={wireSnapshot.Q2} />
                <SvgFriendlyWire d="M 195 112 L 255 112" bit={wireSnapshot.Q0} />
                <path
                  d="M 255 82 L 290 82 A 20 20 0 0 1 290 122 L 255 122 Z"
                  fill="#FEF3C7"
                  stroke={wireColor(wireSnapshot.LOCKOUT)}
                  strokeWidth="2.2"
                />
                <text
                  x="278"
                  y="106"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#92400E"
                >
                  AND
                </text>
                <SvgFriendlyWire
                  d="M 310 102 L 430 102"
                  bit={wireSnapshot.LOCKOUT}
                />
                <SvgBitBadge
                  x={495}
                  y={102}
                  bit={wireSnapshot.LOCKOUT}
                  label="ALARM (101)"
                  width={126}
                />

                {/* Strike 1 LED = OR(W1, W0) */}
                <text
                  x="15"
                  y="158"
                  className="font-sans text-[11px] font-bold"
                  fill="#9F1239"
                >
                  Shield 1 = OR(W1={wireSnapshot.W1}, W0={wireSnapshot.W0})
                </text>
                <path
                  d="M 250 138 C 272 138, 294 146, 306 155 C 294 164, 272 172, 250 172 Q 262 155 250 138 Z"
                  fill="#E0F2FE"
                  stroke={wireColor(wireSnapshot.strike1Led)}
                  strokeWidth="2.2"
                />
                <text
                  x="278"
                  y="159"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#0369A1"
                >
                  OR
                </text>
                <SvgFriendlyWire
                  d="M 306 155 L 430 155"
                  bit={wireSnapshot.strike1Led}
                />
                <SvgBitBadge
                  x={495}
                  y={155}
                  bit={wireSnapshot.strike1Led}
                  label="Shield 1 LED"
                  width={126}
                />

                {/* Strike 2 LED = W1 */}
                <text
                  x="15"
                  y="200"
                  className="font-sans text-[11px] font-bold"
                  fill="#9F1239"
                >
                  Shield 2 = Direct Wire W1 ({wireSnapshot.W1})
                </text>
                <SvgFriendlyWire
                  d="M 225 196 L 430 196"
                  bit={wireSnapshot.strike2Led}
                />
                <SvgBitBadge
                  x={495}
                  y={196}
                  bit={wireSnapshot.strike2Led}
                  label="Shield 2 LED"
                  width={126}
                />

                {/* Strike 3 LED = AND(W1, W0) */}
                <text
                  x="15"
                  y="242"
                  className="font-sans text-[11px] font-bold"
                  fill="#9F1239"
                >
                  Shield 3 = AND(W1={wireSnapshot.W1}, W0={wireSnapshot.W0})
                </text>
                <path
                  d="M 255 222 L 290 222 A 18 18 0 0 1 290 256 L 255 256 Z"
                  fill="#FEF3C7"
                  stroke={wireColor(wireSnapshot.strike3Led)}
                  strokeWidth="2.2"
                />
                <text
                  x="278"
                  y="243"
                  textAnchor="middle"
                  className="font-sans text-[9px] font-bold"
                  fill="#92400E"
                >
                  AND
                </text>
                <SvgFriendlyWire
                  d="M 308 239 L 430 239"
                  bit={wireSnapshot.strike3Led}
                />
                <SvgBitBadge
                  x={495}
                  y={239}
                  bit={wireSnapshot.strike3Led}
                  label="Shield 3 LED"
                  width={126}
                />
              </svg>
            </div>

            {/* "What is happening" caption */}
            <div className="mt-3 p-3.5 rounded-2xl bg-pink-50/90 border border-pink-200 text-sm text-pink-950">
              <strong className="font-bold">What is happening: </strong>
              <span>
                In state <strong>{stateInfo.words}</strong> (
                <code className="font-mono">
                  {stateInfo.stateName} = {stateInfo.bits}
                </code>
                ), the Unlock wire is{' '}
                <code className="font-mono font-bold">
                  {wireSnapshot.UNLOCK}
                </code>
                , the Alarm wire is{' '}
                <code className="font-mono font-bold">
                  {wireSnapshot.LOCKOUT}
                </code>
                , and with <strong>{strikeInfo.words}</strong> (
                <code className="font-mono">W = {strikeInfo.bits}</code>),{' '}
                <strong>{strikeInfo.count} of 3</strong> red strike shields are
                lit.
              </span>
            </div>
          </div>

          {/* Truth Tables for Lock / Alarm & Strike Shields */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-white border-2 border-pink-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 bg-pink-100/90 border-b border-pink-200">
                <h4 className="text-sm font-bold text-pink-950">
                  Truth Table: State &rarr; Padlock &amp; Alarm
                </h4>
              </div>
              <div className="overflow-x-auto p-3.5">
                <table className="w-full text-left border-collapse text-sm min-w-[380px]">
                  <thead>
                    <tr className="border-b-2 border-pink-200 text-pink-950 bg-pink-50/70">
                      <th className="py-2 px-2.5 font-bold whitespace-nowrap align-middle">
                        State [Q2 Q1 Q0]
                      </th>
                      <th className="py-2 px-2.5 font-bold whitespace-nowrap align-middle">
                        Unlock
                      </th>
                      <th className="py-2 px-2.5 font-bold whitespace-nowrap align-middle">
                        Alarm
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {[
                      { name: 'Step 1 (S0 = 000)', q2: 0 as Bit, q1: 0 as Bit, q0: 0 as Bit },
                      { name: 'Step 2 (S1 = 001)', q2: 0 as Bit, q1: 0 as Bit, q0: 1 as Bit },
                      { name: 'Step 3 (S2 = 010)', q2: 0 as Bit, q1: 1 as Bit, q0: 0 as Bit },
                      { name: 'Step 4 (S3 = 011)', q2: 0 as Bit, q1: 1 as Bit, q0: 1 as Bit },
                      { name: 'Unlocked (100)', q2: 1 as Bit, q1: 0 as Bit, q0: 0 as Bit },
                      { name: 'Locked Out (101)', q2: 1 as Bit, q1: 0 as Bit, q0: 1 as Bit },
                    ].map((r, idx) => {
                      const u = AND(r.q2, NOT(r.q0));
                      const a = AND(r.q2, r.q0);
                      const isLive =
                        wireSnapshot.Q2 === r.q2 &&
                        wireSnapshot.Q1 === r.q1 &&
                        wireSnapshot.Q0 === r.q0;
                      return (
                        <tr
                          key={idx}
                          className={
                            isLive
                              ? 'bg-emerald-100/95 text-slate-900 font-bold'
                              : idx % 2 === 1
                              ? 'bg-slate-50/70 text-slate-700'
                              : 'bg-white text-slate-700'
                          }
                        >
                          <td className="py-2 px-2.5 align-middle whitespace-nowrap">
                            {r.name}
                          </td>
                          <td className="py-2 px-2.5 align-middle whitespace-nowrap">
                            <BitPill bit={u} label={u ? 'OPEN' : '0'} />
                          </td>
                          <td className="py-2 px-2.5 align-middle">
                            <div className="flex items-center justify-between gap-3">
                              <BitPill bit={a} label={a ? 'SIREN' : '0'} />
                              {isLive && <YouAreHereBadge />}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-3xl bg-white border-2 border-pink-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 bg-pink-100/90 border-b border-pink-200">
                <h4 className="text-sm font-bold text-pink-950">
                  Truth Table: Strikes [W1 W0] &rarr; 3 Red Shields
                </h4>
              </div>
              <div className="overflow-x-auto p-3.5">
                <table className="w-full text-left border-collapse text-sm min-w-[380px]">
                  <thead>
                    <tr className="border-b-2 border-pink-200 text-pink-950 bg-pink-50/70">
                      <th className="py-2 px-2.5 font-bold whitespace-nowrap align-middle">
                        Strikes [W1 W0]
                      </th>
                      <th className="py-2 px-2 font-mono whitespace-nowrap align-middle">
                        S1
                      </th>
                      <th className="py-2 px-2 font-mono whitespace-nowrap align-middle">
                        S2
                      </th>
                      <th className="py-2 px-2 font-mono whitespace-nowrap align-middle">
                        S3
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {[
                      { label: '0 strikes (W = 00)', w1: 0 as Bit, w0: 0 as Bit },
                      { label: '1 strike (W = 01)', w1: 0 as Bit, w0: 1 as Bit },
                      { label: '2 strikes (W = 10)', w1: 1 as Bit, w0: 0 as Bit },
                      { label: '3 strikes (W = 11)', w1: 1 as Bit, w0: 1 as Bit },
                    ].map((r, idx) => {
                      const s1 = OR(r.w1, r.w0);
                      const s2 = r.w1;
                      const s3 = AND(r.w1, r.w0);
                      const isLive =
                        wireSnapshot.W1 === r.w1 && wireSnapshot.W0 === r.w0;
                      return (
                        <tr
                          key={idx}
                          className={
                            isLive
                              ? 'bg-emerald-100/95 text-slate-900 font-bold'
                              : idx % 2 === 1
                              ? 'bg-slate-50/70 text-slate-700'
                              : 'bg-white text-slate-700'
                          }
                        >
                          <td className="py-2 px-2.5 align-middle whitespace-nowrap">
                            {r.label}
                          </td>
                          <td className="py-2 px-2 font-mono align-middle">
                            {s1}
                          </td>
                          <td className="py-2 px-2 font-mono align-middle">
                            {s2}
                          </td>
                          <td className="py-2 px-2 font-mono align-middle">
                            <div className="flex items-center justify-between gap-3">
                              <span>{s3}</span>
                              {isLive && <YouAreHereBadge />}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
