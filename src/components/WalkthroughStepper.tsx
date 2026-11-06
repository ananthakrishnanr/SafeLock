import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  X,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  XCircle,
  Lock,
  LockOpen,
  Shield,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  HelpCircle,
} from 'lucide-react';
import {
  ButtonId,
  BUTTON_CONFIG,
  BUTTON_LIST,
  CircuitWireSnapshot,
  bitsToButton,
} from '../logic/gates';
import {
  BlockId,
  BLOCK_THEMES,
  SolidLetterCircle,
  LetterBitsBadge,
  StateWordsBadge,
  StrikeWordsBadge,
  BitPill,
  TermTooltip,
  GateGuideDrawer,
  GateGuideTab,
  handleSvgDiagramGateClick,
  SvgFriendlyWire,
  SvgBitBadge,
  SvgSolidLetterNode,
  formatStateInWords,
  formatStrikesInWords,
  wireColor,
} from './RealValueBadges';

export interface WalkthroughStepperProps {
  stagedButton: ButtonId;
  preClockSnapshot: CircuitWireSnapshot;
  postClockSnapshot: CircuitWireSnapshot | null;
  secretCode: [ButtonId, ButtonId, ButtonId, ButtonId];
  step: number;
  hasCommitted: boolean;
  predictFirstEnabled: boolean;
  onTogglePredictFirst: (enabled: boolean) => void;
  predictionStats: { correct: number; total: number };
  onRecordPrediction: (wasCorrect: boolean) => void;
  onStepChange: (nextStep: number) => void;
  onSkipToEnd: () => void;
  onClose: () => void;
  onOpenGateGuide?: (gate?: GateGuideTab) => void;
}

const STEP_META: Array<{
  step: number;
  title: string;
  blockId: BlockId;
}> = [
  {
    step: 1,
    title: 'Step 1: You pressed a button',
    blockId: 'buttons',
  },
  {
    step: 2,
    title: 'Step 2: Waking up the circuit',
    blockId: 'buttons',
  },
  {
    step: 3,
    title: 'Step 3: Turning your letter into a 2-bit code',
    blockId: 'encoder',
  },
  {
    step: 4,
    title: 'Step 4: Looking up the expected passcode letter',
    blockId: 'comparator',
  },
  {
    step: 5,
    title: 'Step 5: Does your button match the passcode?',
    blockId: 'comparator',
  },
  {
    step: 6,
    title: 'Step 6: Deciding the next step and strike count',
    blockId: 'memory',
  },
  {
    step: 7,
    title: 'Step 7: The clock ticks — memory updates!',
    blockId: 'memory',
  },
  {
    step: 8,
    title: 'Step 8: Updating the padlock, alarm, and shields',
    blockId: 'output',
  },
];

export const WalkthroughStepper: React.FC<WalkthroughStepperProps> = ({
  stagedButton,
  preClockSnapshot,
  postClockSnapshot,
  secretCode,
  step,
  hasCommitted,
  predictFirstEnabled,
  onTogglePredictFirst,
  predictionStats,
  onRecordPrediction,
  onStepChange,
  onSkipToEnd,
  onClose,
  onOpenGateGuide,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showMaths, setShowMaths] = useState<boolean>(false);
  const [isMobileCollapsed, setIsMobileCollapsed] = useState<boolean>(false);
  const [showSkipConfirm, setShowSkipConfirm] = useState<boolean>(false);

  // Prediction state for the current walkthrough session (Step 5)
  const [predictionStatus, setPredictionStatus] = useState<
    'unanswered' | 'correct' | 'wrong' | 'skipped'
  >('unanswered');

  // Reset prediction and skip-confirm status when a new staged press begins
  useEffect(() => {
    setPredictionStatus('unanswered');
    setIsPlaying(false);
    setShowSkipConfirm(false);
  }, [preClockSnapshot, stagedButton]);

  // Dismiss skip confirm if step changes or press is committed
  useEffect(() => {
    setShowSkipConfirm(false);
  }, [step, hasCommitted]);

  // If Predict First is on and user reaches Step 5 without answering yet, pause Play
  const isWaitingForPrediction =
    step === 5 && predictFirstEnabled && predictionStatus === 'unanswered';

  useEffect(() => {
    if (isWaitingForPrediction && isPlaying) {
      setIsPlaying(false);
    }
  }, [isWaitingForPrediction, isPlaying]);

  // Auto-advance timer when Play is active (every 4 seconds)
  useEffect(() => {
    if (!isPlaying) return;
    if (isWaitingForPrediction) return;
    if (step >= 8) {
      setIsPlaying(false);
      return;
    }

    const timer = window.setTimeout(() => {
      onStepChange(step + 1);
    }, 4000);

    return () => window.clearTimeout(timer);
  }, [isPlaying, isWaitingForPrediction, step, onStepChange]);

  const handleAnswerPrediction = (guessedMatch: boolean) => {
    if (predictionStatus !== 'unanswered') return;
    const actualMatch = preClockSnapshot.MATCH === 1;
    const isCorrect = guessedMatch === actualMatch;
    setPredictionStatus(isCorrect ? 'correct' : 'wrong');
    onRecordPrediction(isCorrect);
  };

  const handleSkipPrediction = () => {
    if (predictionStatus !== 'unanswered') return;
    setPredictionStatus('skipped');
  };

  const currentMeta = STEP_META[step - 1] || STEP_META[0];
  const blockTheme = BLOCK_THEMES[currentMeta.blockId];

  // Useful decoded states & letters from the snapshots
  const preState = formatStateInWords(
    preClockSnapshot.Q2,
    preClockSnapshot.Q1,
    preClockSnapshot.Q0
  );
  const preStrikes = formatStrikesInWords(
    preClockSnapshot.W1,
    preClockSnapshot.W0
  );
  const nextState = formatStateInWords(
    preClockSnapshot.Q2_next,
    preClockSnapshot.Q1_next,
    preClockSnapshot.Q0_next
  );
  const nextStrikes = formatStrikesInWords(
    preClockSnapshot.W1_next,
    preClockSnapshot.W0_next
  );

  const postSnap = postClockSnapshot ?? preClockSnapshot;
  const postState = formatStateInWords(postSnap.Q2, postSnap.Q1, postSnap.Q0);
  const postStrikes = formatStrikesInWords(postSnap.W1, postSnap.W0);

  const pressedBits = `${preClockSnapshot.I1}${preClockSnapshot.I0}`;
  const expectedBtn = bitsToButton(
    preClockSnapshot.E1,
    preClockSnapshot.E0
  );
  const expectedBits = `${preClockSnapshot.E1}${preClockSnapshot.E0}`;

  const activeDecoderIndex =
    preClockSnapshot.D0 === 1
      ? 0
      : preClockSnapshot.D1 === 1
      ? 1
      : preClockSnapshot.D2 === 1
      ? 2
      : 3;

  // Dynamic check of whether ticking the clock will change Q or W
  const willPressChangeLock =
    preClockSnapshot.ACT === 1 &&
    (preState.bits !== nextState.bits || preStrikes.bits !== nextStrikes.bits);

  // Build Step 7 summary line purely from the real before-and-after difference in Q and W
  const stateChangedOnClock = preState.bits !== postState.bits;
  const strikesChangedOnClock = preStrikes.bits !== postStrikes.bits;

  const step7RealDifferenceLine = (() => {
    if (!stateChangedOnClock && !strikesChangedOnClock) {
      return 'Nothing changed, because the lock was already finished.';
    }
    if (postState.stateName === 'UNLOCK') {
      return `This was a real press: the lock is now unlocked (${preState.words} → ${postState.words}).`;
    }
    if (postState.stateName === 'LOCKOUT') {
      return `This was a real press: a strike was added (${preStrikes.words} → ${postStrikes.words}) and the lock is now locked out.`;
    }
    if (strikesChangedOnClock) {
      if (stateChangedOnClock) {
        return `This was a real press: a strike was added (${preStrikes.words} → ${postStrikes.words}) and progress went back to the start (${preState.words} → ${postState.words}).`;
      }
      return `This was a real press: a strike was added (${preStrikes.words} → ${postStrikes.words}) and progress stayed at ${postState.words}.`;
    }
    return `This was a real press: your progress moved from ${preState.words} to ${postState.words}.`;
  })();

  return (
    <section
      aria-label="Walk me through it step-by-step guide"
      className="w-full max-w-4xl mx-auto mt-5 fixed bottom-0 left-0 right-0 z-40 sm:static sm:z-auto px-2 pb-2 sm:px-0 sm:pb-0"
    >
      <div
        className={`rounded-3xl bg-[#FFFDF9] border-2 ${blockTheme.pastelBorder} shadow-[0_20px_50px_rgba(15,23,42,0.35)] overflow-hidden transition-all flex flex-col max-h-[55vh] sm:max-h-none`}
      >
        {/* Top Coloured Accent Bar */}
        <div className={`h-2 w-full ${blockTheme.topBarBg}`} />

        {/* Sticky Header: Progress, Step Tag, Mobile Collapse, Close */}
        <div
          className={`px-4 py-3 sm:px-6 sm:py-4 ${blockTheme.pastelBg} border-b ${blockTheme.pastelBorder} flex flex-col gap-2.5 shrink-0`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            {/* Left: Block Tag + Step Counter */}
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border ${blockTheme.tagBg} ${blockTheme.tagText}`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {blockTheme.number}. {blockTheme.name}
                </span>
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-700">
                Step {step} of 8
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-600 bg-white/90 px-2.5 py-1 rounded-xl border border-slate-200">
                <span>Tracing button</span>
                <SolidLetterCircle btn={stagedButton} size="sm" />
                <span className="font-mono text-[11px] text-slate-500">
                  ({pressedBits})
                </span>
                {hasCommitted ? (
                  <span className="text-emerald-700 font-semibold ml-1">
                    · Clocked!
                  </span>
                ) : (
                  <span className="text-amber-700 font-semibold ml-1">
                    · Paused before clock tick
                  </span>
                )}
              </span>
            </div>

            {/* Right: Predict First Score + Mobile Collapse + Close */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Predict First Toggle & Score */}
              <label className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/90 border border-slate-200 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={predictFirstEnabled}
                  onChange={(e) => onTogglePredictFirst(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-400"
                />
                <span>Predict first</span>
                {predictionStats.total > 0 && (
                  <span className="font-mono text-[11px] bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded-md">
                    {predictionStats.correct}/{predictionStats.total}
                  </span>
                )}
              </label>

              {/* Mobile Collapse/Expand Button */}
              <button
                type="button"
                onClick={() => setIsMobileCollapsed(!isMobileCollapsed)}
                className="sm:hidden min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                aria-label={
                  isMobileCollapsed
                    ? 'Expand walkthrough sheet'
                    : 'Minimize walkthrough sheet'
                }
              >
                {isMobileCollapsed ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                    <span>Expand</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    <span>Peek lock</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                title={
                  hasCommitted
                    ? 'Close walkthrough'
                    : 'Cancel this uncommitted button press and close'
                }
                className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span>{hasCommitted ? 'Close' : 'Cancel'}</span>
              </button>
            </div>
          </div>

          {/* 8-Step Progress Bar */}
          <div className="grid grid-cols-8 gap-1.5">
            {STEP_META.map((item) => {
              const itemTheme = BLOCK_THEMES[item.blockId];
              const isCurrent = item.step === step;
              const isDone = item.step < step;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => onStepChange(item.step)}
                  title={item.title}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    isCurrent
                      ? `${itemTheme.topBarBg} ring-2 ring-offset-1 ring-slate-400 scale-y-110`
                      : isDone
                      ? 'bg-emerald-500'
                      : 'bg-slate-200 hover:bg-slate-300'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Scrollable Body (Hidden when Mobile Sheet is Minimized) */}
        {!isMobileCollapsed && (
          <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-slate-800">
            {/* Step Title + Optional Maths & Gate Guide Toggles */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                {currentMeta.title}
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowMaths(!showMaths)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    showMaths
                      ? 'bg-violet-100 text-violet-900 border-violet-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{showMaths ? 'Hide the maths' : 'Show the maths'}</span>
                </button>
              </div>
            </div>

            {/* ============================================================= */}
            {/* STEP 1: BUTTON PRESS (ONE-HOT)                                */}
            {/* ============================================================= */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="text-sm leading-relaxed space-y-2 bg-teal-50/70 border border-teal-200 rounded-2xl p-4">
                  <p>
                    You pressed{' '}
                    <LetterBitsBadge
                      b1={preClockSnapshot.I1}
                      b0={preClockSnapshot.I0}
                      varName={stagedButton}
                    />
                    . Inside the keypad, each button has its own wire: pressing{' '}
                    <strong>{stagedButton}</strong> turns wire{' '}
                    <strong>{stagedButton} = 1 (ON)</strong> while the other
                    three wires stay <strong>0 (OFF)</strong>.
                  </p>
                  <p>
                    This pattern is called <TermTooltip term="one-hot" />{' '}
                    because only one wire is ON. Each button press creates{' '}
                    <strong>one single tick of the circuit&apos;s clock</strong>{' '}
                    — right now we have frozen time just before that tick so you
                    can watch the signal travel!
                  </p>
                </div>

                {/* Compact SVG for Step 1 */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4">
                  <svg
                    viewBox="0 0 560 155"
                    className="w-full h-auto min-w-[360px] cursor-pointer"
                    onClick={(e) =>
                      handleSvgDiagramGateClick(e, onOpenGateGuide)
                    }
                  >
                    {BUTTON_LIST.map((btn, idx) => {
                      const y = 24 + idx * 34;
                      const val = preClockSnapshot[btn];
                      return (
                        <g key={btn}>
                          <SvgSolidLetterNode
                            btn={btn}
                            cx={35}
                            cy={y}
                            r={13}
                          />
                          <text
                            x="60"
                            y={y + 4}
                            className="font-sans text-[12px] font-bold"
                            fill="#0F172A"
                          >
                            Button {btn} ({BUTTON_CONFIG[btn].bits.join('')})
                          </text>
                          <SvgFriendlyWire
                            d={`M 165 ${y} L 420 ${y}`}
                            bit={val}
                          />
                          <SvgBitBadge
                            bit={val}
                            x={475}
                            y={y}
                            label={btn}
                          />
                        </g>
                      );
                    })}
                  </svg>
                  <p className="mt-2 text-xs sm:text-sm font-medium text-teal-900 bg-teal-50 px-3 py-2 rounded-xl border border-teal-200">
                    <strong>What is happening:</strong> Wire{' '}
                    <strong>{stagedButton}</strong> is glowing green (1) while
                    the other three button wires stay dashed grey (0).
                  </p>
                </div>

                {showMaths && (
                  <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 font-mono text-xs text-slate-700">
                    One-hot input wires: A={preClockSnapshot.A}, B=
                    {preClockSnapshot.B}, C={preClockSnapshot.C}, D=
                    {preClockSnapshot.D} (exactly one wire is 1).
                  </div>
                )}
              </div>
            )}

            {/* ============================================================= */}
            {/* STEP 2: KEY-DETECT OR GATE (K = A + B + C + D)                */}
            {/* ============================================================= */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="text-sm leading-relaxed space-y-2 bg-teal-50/70 border border-teal-200 rounded-2xl p-4">
                  <p>
                    All four button wires feed into a single{' '}
                    <TermTooltip term="OR" label="OR gate" /> called{' '}
                    <strong>Key-Detect (K)</strong>. An OR gate outputs{' '}
                    <strong>1</strong> if <em>any</em> input is 1 — so because{' '}
                    <strong>{stagedButton} = 1</strong>, the output{' '}
                    <BitPill bit={preClockSnapshot.K} label="K" /> turns ON!
                  </p>
                  <p>
                    Why do we need <strong>K</strong>? Because button{' '}
                    <strong>A</strong> has the code <strong>00</strong>, which
                    looks identical to &ldquo;no button pressed&rdquo; (also{' '}
                    <strong>00</strong>)! Having <strong>K = 1</strong> tells
                    the circuit &ldquo;a real button is being pressed right
                    now&rdquo; and prepares the clock tick.
                  </p>
                </div>

                {/* Compact SVG for Step 2 */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4">
                  <svg
                    viewBox="0 0 560 155"
                    className="w-full h-auto min-w-[360px] cursor-pointer"
                    onClick={(e) =>
                      handleSvgDiagramGateClick(e, onOpenGateGuide)
                    }
                  >
                    {BUTTON_LIST.map((btn, idx) => {
                      const y = 25 + idx * 32;
                      const val = preClockSnapshot[btn];
                      const targetY = 60 + idx * 12;
                      return (
                        <g key={btn}>
                          <SvgSolidLetterNode
                            btn={btn}
                            cx={32}
                            cy={y}
                            r={12}
                          />
                          <SvgFriendlyWire
                            d={`M 50 ${y} L 180 ${y} L 235 ${targetY}`}
                            bit={val}
                          />
                          <SvgBitBadge
                            bit={val}
                            x={115}
                            y={y}
                            label={btn}
                          />
                        </g>
                      );
                    })}

                    {/* 4-input OR Gate */}
                    <path
                      d="M 230 48 C 265 48, 295 62, 315 78 C 295 94, 265 108, 230 108 Q 250 78 230 48 Z"
                      fill="#F0FDFA"
                      stroke={wireColor(preClockSnapshot.K)}
                      strokeWidth="2.5"
                    />
                    <text
                      x="268"
                      y="76"
                      textAnchor="middle"
                      className="font-sans text-[11px] font-bold"
                      fill="#0F172A"
                    >
                      OR
                    </text>
                    <text
                      x="268"
                      y="90"
                      textAnchor="middle"
                      className="font-mono text-[9px]"
                      fill="#475569"
                    >
                      Any press?
                    </text>

                    <SvgFriendlyWire
                      d="M 315 78 L 445 78"
                      bit={preClockSnapshot.K}
                    />
                    <SvgBitBadge
                      bit={preClockSnapshot.K}
                      x={490}
                      y={78}
                      label="K"
                    />
                  </svg>
                  <p className="mt-2 text-xs sm:text-sm font-medium text-teal-900 bg-teal-50 px-3 py-2 rounded-xl border border-teal-200">
                    <strong>What is happening:</strong> Wire{' '}
                    <strong>{stagedButton} = 1</strong> enters the OR gate, so{' '}
                    <strong>K = 1</strong> lights up to tell the memory
                    flip-flops that a real press occurred.
                  </p>
                </div>

                {showMaths && (
                  <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 font-mono text-xs text-slate-700">
                    K = OR(A, B, C, D) = OR({preClockSnapshot.A},{' '}
                    {preClockSnapshot.B}, {preClockSnapshot.C},{' '}
                    {preClockSnapshot.D}) = {preClockSnapshot.K}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================= */}
            {/* STEP 3: 4-TO-2 ENCODER (I1 = C+D, I0 = B+D)                   */}
            {/* ============================================================= */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="text-sm leading-relaxed space-y-2 bg-sky-50/70 border border-sky-200 rounded-2xl p-4">
                  <p>
                    Instead of comparing four separate button wires everywhere,
                    the <TermTooltip term="encoder" /> turns your button into a
                    2-digit binary number{' '}
                    <LetterBitsBadge
                      b1={preClockSnapshot.I1}
                      b0={preClockSnapshot.I0}
                      varName="I1 I0"
                    />
                    .
                  </p>
                  <p>
                    Two <strong>OR gates</strong> do the job: the left bit{' '}
                    <strong>I1</strong> turns ON for <strong>C or D</strong> (so{' '}
                    <strong>I1 = {preClockSnapshot.I1}</strong>), and the right
                    bit <strong>I0</strong> turns ON for <strong>B or D</strong>{' '}
                    (so <strong>I0 = {preClockSnapshot.I0}</strong>). Notice
                    that button <strong>A</strong> doesn&apos;t need a wire at
                    all — when C, D, and B are 0, both OR gates naturally output{' '}
                    <strong>00</strong>!
                  </p>
                </div>

                {/* Compact SVG for Step 3 */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4">
                  <svg
                    viewBox="0 0 560 165"
                    className="w-full h-auto min-w-[360px] cursor-pointer"
                    onClick={(e) =>
                      handleSvgDiagramGateClick(e, onOpenGateGuide)
                    }
                  >
                    {/* I1 = OR(C, D) */}
                    <SvgSolidLetterNode
                      btn="C"
                      cx={35}
                      cy={32}
                      r={12}
                    />
                    <SvgFriendlyWire
                      d="M 52 32 L 210 32"
                      bit={preClockSnapshot.C}
                    />
                    <SvgBitBadge
                      bit={preClockSnapshot.C}
                      x={120}
                      y={32}
                      label="C"
                    />

                    <SvgSolidLetterNode
                      btn="D"
                      cx={35}
                      cy={68}
                      r={12}
                    />
                    <SvgFriendlyWire
                      d="M 52 68 L 210 68"
                      bit={preClockSnapshot.D}
                    />
                    <SvgBitBadge
                      bit={preClockSnapshot.D}
                      x={120}
                      y={68}
                      label="D"
                    />

                    <path
                      d="M 210 22 C 240 22, 265 34, 282 50 C 265 66, 240 78, 210 78 Q 226 50 210 22 Z"
                      fill="#F0F9FF"
                      stroke={wireColor(preClockSnapshot.I1)}
                      strokeWidth="2.5"
                    />
                    <text
                      x="244"
                      y="54"
                      textAnchor="middle"
                      className="font-sans text-[11px] font-bold"
                      fill="#0F172A"
                    >
                      OR (C,D)
                    </text>
                    <SvgFriendlyWire
                      d="M 282 50 L 430 50"
                      bit={preClockSnapshot.I1}
                    />
                    <SvgBitBadge
                      bit={preClockSnapshot.I1}
                      x={485}
                      y={50}
                      label="I1"
                    />

                    {/* I0 = OR(B, D) */}
                    <SvgSolidLetterNode
                      btn="B"
                      cx={35}
                      cy={108}
                      r={12}
                    />
                    <SvgFriendlyWire
                      d="M 52 108 L 210 108"
                      bit={preClockSnapshot.B}
                    />
                    <SvgBitBadge
                      bit={preClockSnapshot.B}
                      x={120}
                      y={108}
                      label="B"
                    />

                    <SvgSolidLetterNode
                      btn="D"
                      cx={35}
                      cy={144}
                      r={12}
                    />
                    <SvgFriendlyWire
                      d="M 52 144 L 210 144"
                      bit={preClockSnapshot.D}
                    />
                    <SvgBitBadge
                      bit={preClockSnapshot.D}
                      x={120}
                      y={144}
                      label="D"
                    />

                    <path
                      d="M 210 98 C 240 98, 265 110, 282 126 C 265 142, 240 154, 210 154 Q 226 126 210 98 Z"
                      fill="#F0F9FF"
                      stroke={wireColor(preClockSnapshot.I0)}
                      strokeWidth="2.5"
                    />
                    <text
                      x="244"
                      y="130"
                      textAnchor="middle"
                      className="font-sans text-[11px] font-bold"
                      fill="#0F172A"
                    >
                      OR (B,D)
                    </text>
                    <SvgFriendlyWire
                      d="M 282 126 L 430 126"
                      bit={preClockSnapshot.I0}
                    />
                    <SvgBitBadge
                      bit={preClockSnapshot.I0}
                      x={485}
                      y={126}
                      label="I0"
                    />
                  </svg>
                  <p className="mt-2 text-xs sm:text-sm font-medium text-sky-900 bg-sky-50 px-3 py-2 rounded-xl border border-sky-200">
                    <strong>What is happening:</strong> Button{' '}
                    <strong>{stagedButton}</strong> is encoded into the 2-bit
                    number <strong>{pressedBits}</strong> (I1 ={' '}
                    {preClockSnapshot.I1}, I0 = {preClockSnapshot.I0}).
                  </p>
                </div>

                {showMaths && (
                  <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 font-mono text-xs text-slate-700 space-y-1">
                    <div>
                      I1 = OR(C, D) = OR({preClockSnapshot.C},{' '}
                      {preClockSnapshot.D}) = {preClockSnapshot.I1}
                    </div>
                    <div>
                      I0 = OR(B, D) = OR({preClockSnapshot.B},{' '}
                      {preClockSnapshot.D}) = {preClockSnapshot.I0}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================= */}
            {/* STEP 4: MULTIPLEXER (LOOKING UP THE EXPECTED CODE DIGIT)      */}
            {/* ============================================================= */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="text-sm leading-relaxed space-y-2 bg-amber-50/70 border border-amber-200 rounded-2xl p-4">
                  <p>
                    Your 4-letter secret passcode is{' '}
                    <strong>{secretCode.join(' - ')}</strong>. How does the
                    circuit know which of those 4 letters to check right now? It
                    looks at the current progress state:{' '}
                    <StateWordsBadge
                      q2={preClockSnapshot.Q2}
                      q1={preClockSnapshot.Q1}
                      q0={preClockSnapshot.Q0}
                    />
                    .
                  </p>
                  {preClockSnapshot.ACT === 1 ? (
                    <p>
                      A <TermTooltip term="MUX" label="multiplexer (MUX)" />{' '}
                      turns on selector wire{' '}
                      <strong>D{activeDecoderIndex} = 1</strong> for{' '}
                      <strong>Step {activeDecoderIndex + 1} of 4</strong>, which
                      routes stored passcode letter{' '}
                      <LetterBitsBadge
                        b1={preClockSnapshot.E1}
                        b0={preClockSnapshot.E0}
                        varName="E1 E0"
                      />{' '}
                      out to the comparator!
                    </p>
                  ) : (
                    <p>
                      Even though the lock is currently in{' '}
                      <strong>{preState.words}</strong>, the decoder and MUX
                      still operate: selector line{' '}
                      <strong>D{activeDecoderIndex} = 1</strong> outputs{' '}
                      <LetterBitsBadge
                        b1={preClockSnapshot.E1}
                        b0={preClockSnapshot.E0}
                        varName="E1 E0"
                      />
                      . (As we will see in Step 6,{' '}
                      <strong>ACT = NOT(Q2) = 0</strong> will gate the
                      next-state and strike logic so this result is ignored.)
                    </p>
                  )}
                </div>

                {/* Compact SVG for Step 4: 4 Passcode Slots -> MUX -> E1 E0 */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4">
                  <svg
                    viewBox="0 0 580 175"
                    className="w-full h-auto min-w-[380px] cursor-pointer"
                    onClick={(e) =>
                      handleSvgDiagramGateClick(e, onOpenGateGuide)
                    }
                  >
                    {secretCode.map((slotBtn, idx) => {
                      const y = 26 + idx * 36;
                      const isSelected = idx === activeDecoderIndex;
                      const dVal = isSelected ? 1 : 0;
                      const [s1, s0] = BUTTON_CONFIG[slotBtn].bits;
                      return (
                        <g key={idx}>
                          <rect
                            x="12"
                            y={y - 14}
                            width="165"
                            height="28"
                            rx="8"
                            fill={isSelected ? '#FEF3C7' : '#F8FAFC'}
                            stroke={isSelected ? '#F59E0B' : '#CBD5E1'}
                            strokeWidth={isSelected ? '2' : '1.2'}
                          />
                          <SvgSolidLetterNode
                            btn={slotBtn}
                            cx={30}
                            cy={y}
                            r={10}
                          />
                          <text
                            x="48"
                            y={y + 4}
                            className="font-sans text-[11px] font-bold"
                            fill="#0F172A"
                          >
                            Step {idx + 1}: {slotBtn} ({s1}
                            {s0})
                          </text>
                          <text
                            x="148"
                            y={y + 4}
                            textAnchor="middle"
                            className="font-mono text-[10px] font-bold"
                            fill={isSelected ? '#B45309' : '#64748B'}
                          >
                            D{idx}={dVal}
                          </text>

                          <SvgFriendlyWire
                            d={`M 177 ${y} L 285 ${y} L 325 82`}
                            bit={dVal}
                          />
                        </g>
                      );
                    })}

                    {/* MUX Box */}
                    <rect
                      x="325"
                      y="46"
                      width="95"
                      height="74"
                      rx="14"
                      fill="#FFFBEB"
                      stroke="#F59E0B"
                      strokeWidth="2.5"
                    />
                    <text
                      x="372"
                      y="76"
                      textAnchor="middle"
                      className="font-sans text-[12px] font-bold"
                      fill="#92400E"
                    >
                      4-to-1 MUX
                    </text>
                    <text
                      x="372"
                      y="94"
                      textAnchor="middle"
                      className="font-mono text-[10px] font-semibold"
                      fill="#B45309"
                    >
                      Picks D{activeDecoderIndex}
                    </text>

                    {/* Output E1, E0 */}
                    <SvgFriendlyWire
                      d="M 420 68 L 485 68"
                      bit={preClockSnapshot.E1}
                    />
                    <SvgBitBadge
                      bit={preClockSnapshot.E1}
                      x={528}
                      y={68}
                      label="E1"
                    />

                    <SvgFriendlyWire
                      d="M 420 98 L 485 98"
                      bit={preClockSnapshot.E0}
                    />
                    <SvgBitBadge
                      bit={preClockSnapshot.E0}
                      x={528}
                      y={98}
                      label="E0"
                    />
                  </svg>
                  <p className="mt-2 text-xs sm:text-sm font-medium text-amber-900 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200">
                    <strong>What is happening:</strong> Because the state bits
                    Q1 Q0 = {preClockSnapshot.Q1}
                    {preClockSnapshot.Q0} select line{' '}
                    <strong>D{activeDecoderIndex} = 1</strong>, the MUX outputs
                    Step {activeDecoderIndex + 1}&apos;s passcode letter:{' '}
                    <strong>
                      {expectedBtn} ({expectedBits})
                    </strong>
                    .
                  </p>
                </div>

                {showMaths && (
                  <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 font-mono text-xs text-slate-700 space-y-1">
                    <div>
                      Decoder: D0={preClockSnapshot.D0}, D1=
                      {preClockSnapshot.D1}, D2={preClockSnapshot.D2}, D3=
                      {preClockSnapshot.D3}
                    </div>
                    <div>
                      E1 = OR(D0·S0_1, D1·S1_1, D2·S2_1, D3·S3_1) ={' '}
                      {preClockSnapshot.E1}
                    </div>
                    <div>
                      E0 = OR(D0·S0_0, D1·S1_0, D2·S2_0, D3·S3_0) ={' '}
                      {preClockSnapshot.E0}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================= */}
            {/* STEP 5: COMPARATOR (WITH OPTIONAL "PREDICT FIRST" QUIZ)       */}
            {/* ============================================================= */}
            {step === 5 && (
              <div className="space-y-4">
                {/* Interactive Prediction Prompt if enabled and unanswered */}
                {predictFirstEnabled && predictionStatus === 'unanswered' ? (
                  <div className="rounded-2xl bg-amber-50 border-2 border-amber-400 p-5 space-y-3 shadow-md">
                    <div className="flex items-center gap-2 text-amber-900 font-bold text-sm sm:text-base">
                      <HelpCircle className="w-5 h-5 text-amber-600 shrink-0" />
                      <span>Quick prediction before we peek at the gates!</span>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      You pressed{' '}
                      <LetterBitsBadge
                        b1={preClockSnapshot.I1}
                        b0={preClockSnapshot.I0}
                        varName="I1 I0"
                      />{' '}
                      and the MUX selected{' '}
                      <LetterBitsBadge
                        b1={preClockSnapshot.E1}
                        b0={preClockSnapshot.E0}
                        varName="E1 E0"
                      />
                      . Will the comparator output <strong>MATCH = 1</strong>?
                    </p>
                    <div className="flex items-center gap-2.5 flex-wrap pt-1">
                      <button
                        type="button"
                        onClick={() => handleAnswerPrediction(true)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
                      >
                        Yes, it matches! (MATCH = 1)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAnswerPrediction(false)}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
                      >
                        No, wrong button (MATCH = 0)
                      </button>
                      <button
                        type="button"
                        onClick={handleSkipPrediction}
                        className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Skip question
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Feedback banner if user answered the prediction */}
                    {predictionStatus === 'correct' && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-900">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Spot on! Your prediction was right — here is how the
                          gates proved it:
                        </span>
                      </div>
                    )}
                    {predictionStatus === 'wrong' && (
                      <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-900">
                        <XCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>
                          Good try! Let&apos;s look closely at the two bits to
                          see why{' '}
                          <strong>MATCH = {preClockSnapshot.MATCH}</strong>:
                        </span>
                      </div>
                    )}

                    <div className="text-sm leading-relaxed space-y-2 bg-amber-50/70 border border-amber-200 rounded-2xl p-4">
                      <p>
                        Now the comparator compares your button{' '}
                        <LetterBitsBadge
                          b1={preClockSnapshot.I1}
                          b0={preClockSnapshot.I0}
                          varName="I1 I0"
                        />{' '}
                        against expected{' '}
                        <LetterBitsBadge
                          b1={preClockSnapshot.E1}
                          b0={preClockSnapshot.E0}
                          varName="E1 E0"
                        />{' '}
                        one bit at a time using two{' '}
                        <TermTooltip term="XNOR" label="XNOR" /> (&ldquo;both
                        bits equal&rdquo;) gates:
                      </p>
                      <ul className="list-disc list-inside space-y-1 text-slate-800">
                        <li>
                          Left bit: <strong>I1 = {preClockSnapshot.I1}</strong>{' '}
                          and <strong>E1 = {preClockSnapshot.E1}</strong> are{' '}
                          {preClockSnapshot.Eq1 === 1
                            ? 'the same, so Eq1 = 1'
                            : 'different, so Eq1 = 0'}
                          .
                        </li>
                        <li>
                          Right bit: <strong>I0 = {preClockSnapshot.I0}</strong>{' '}
                          and <strong>E0 = {preClockSnapshot.E0}</strong> are{' '}
                          {preClockSnapshot.Eq0 === 1
                            ? 'the same, so Eq0 = 1'
                            : 'different, so Eq0 = 0'}
                          .
                        </li>
                      </ul>
                      <p>
                        Finally, an <TermTooltip term="AND" label="AND gate" />{' '}
                        checks if <em>both</em> bits matched:{' '}
                        <BitPill bit={preClockSnapshot.MATCH} label="MATCH" />!
                      </p>
                    </div>

                    {/* Compact SVG for Step 5 */}
                    <div className="rounded-2xl bg-white border border-slate-200 p-4">
                      <svg
                        viewBox="0 0 560 165"
                        className="w-full h-auto min-w-[360px] cursor-pointer"
                        onClick={(e) =>
                          handleSvgDiagramGateClick(e, onOpenGateGuide)
                        }
                      >
                        {/* Top XNOR: I1 vs E1 */}
                        <text
                          x="14"
                          y="34"
                          className="font-mono text-[11px] font-bold"
                          fill="#0F172A"
                        >
                          I1 ({stagedButton}) = {preClockSnapshot.I1}
                        </text>
                        <SvgFriendlyWire
                          d="M 110 30 L 185 30"
                          bit={preClockSnapshot.I1}
                        />
                        <text
                          x="14"
                          y="66"
                          className="font-mono text-[11px] font-bold"
                          fill="#0F172A"
                        >
                          E1 ({expectedBtn}) = {preClockSnapshot.E1}
                        </text>
                        <SvgFriendlyWire
                          d="M 110 62 L 185 62"
                          bit={preClockSnapshot.E1}
                        />

                        <path
                          d="M 178 20 Q 190 46 178 72"
                          fill="none"
                          stroke={wireColor(preClockSnapshot.Eq1)}
                          strokeWidth="2.2"
                        />
                        <path
                          d="M 185 20 C 210 20, 232 32, 245 46 C 232 60, 210 72, 185 72 Q 198 46 185 20 Z"
                          fill="#FFFBEB"
                          stroke={wireColor(preClockSnapshot.Eq1)}
                          strokeWidth="2.2"
                        />
                        <circle
                          cx="250"
                          cy="46"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(preClockSnapshot.Eq1)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="212"
                          y="50"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          XNOR
                        </text>

                        <SvgFriendlyWire
                          d="M 254 46 L 340 46 L 340 72 L 370 72"
                          bit={preClockSnapshot.Eq1}
                        />
                        <SvgBitBadge
                          bit={preClockSnapshot.Eq1}
                          x={300}
                          y={46}
                          label="Eq1"
                        />

                        {/* Bottom XNOR: I0 vs E0 */}
                        <text
                          x="14"
                          y="108"
                          className="font-mono text-[11px] font-bold"
                          fill="#0F172A"
                        >
                          I0 ({stagedButton}) = {preClockSnapshot.I0}
                        </text>
                        <SvgFriendlyWire
                          d="M 110 104 L 185 104"
                          bit={preClockSnapshot.I0}
                        />
                        <text
                          x="14"
                          y="140"
                          className="font-mono text-[11px] font-bold"
                          fill="#0F172A"
                        >
                          E0 ({expectedBtn}) = {preClockSnapshot.E0}
                        </text>
                        <SvgFriendlyWire
                          d="M 110 136 L 185 136"
                          bit={preClockSnapshot.E0}
                        />

                        <path
                          d="M 178 94 Q 190 120 178 146"
                          fill="none"
                          stroke={wireColor(preClockSnapshot.Eq0)}
                          strokeWidth="2.2"
                        />
                        <path
                          d="M 185 94 C 210 94, 232 106, 245 120 C 232 134, 210 146, 185 146 Q 198 120 185 94 Z"
                          fill="#FFFBEB"
                          stroke={wireColor(preClockSnapshot.Eq0)}
                          strokeWidth="2.2"
                        />
                        <circle
                          cx="250"
                          cy="120"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(preClockSnapshot.Eq0)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="212"
                          y="124"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          XNOR
                        </text>

                        <SvgFriendlyWire
                          d="M 254 120 L 340 120 L 340 96 L 370 96"
                          bit={preClockSnapshot.Eq0}
                        />
                        <SvgBitBadge
                          bit={preClockSnapshot.Eq0}
                          x={300}
                          y={120}
                          label="Eq0"
                        />

                        {/* Final AND gate */}
                        <path
                          d="M 370 60 L 398 60 A 24 24 0 0 1 398 108 L 370 108 Z"
                          fill={
                            preClockSnapshot.MATCH === 1 ? '#ECFDF5' : '#FFFBEB'
                          }
                          stroke={wireColor(preClockSnapshot.MATCH)}
                          strokeWidth="2.5"
                        />
                        <text
                          x="394"
                          y="88"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          AND
                        </text>
                        <SvgFriendlyWire
                          d="M 422 84 L 475 84"
                          bit={preClockSnapshot.MATCH}
                        />
                        <SvgBitBadge
                          bit={preClockSnapshot.MATCH}
                          x={515}
                          y={84}
                          label="MATCH"
                        />
                      </svg>
                      <p className="mt-2 text-xs sm:text-sm font-medium text-amber-900 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200">
                        <strong>What is happening:</strong>{' '}
                        {preClockSnapshot.MATCH === 1
                          ? `Both bits match (Eq1=1 and Eq0=1), so the AND gate turns MATCH = 1 ON!`
                          : `At least one bit differs (Eq1=${preClockSnapshot.Eq1}, Eq0=${preClockSnapshot.Eq0}), so MATCH stays 0 (OFF).`}
                      </p>
                    </div>
                  </>
                )}

                {showMaths && (
                  <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 font-mono text-xs text-slate-700 space-y-1">
                    <div>
                      Eq1 = XNOR(I1, E1) = XNOR({preClockSnapshot.I1},{' '}
                      {preClockSnapshot.E1}) = {preClockSnapshot.Eq1}
                    </div>
                    <div>
                      Eq0 = XNOR(I0, E0) = XNOR({preClockSnapshot.I0},{' '}
                      {preClockSnapshot.E0}) = {preClockSnapshot.Eq0}
                    </div>
                    <div>
                      MATCH = AND(Eq1, Eq0) = AND({preClockSnapshot.Eq1},{' '}
                      {preClockSnapshot.Eq0}) = {preClockSnapshot.MATCH}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================= */}
            {/* STEP 6: NEXT-STATE & STRIKE LOGIC (WAITING AT D INPUTS)       */}
            {/* ============================================================= */}
            {step === 6 && (
              <div className="space-y-4">
                <div className="text-sm leading-relaxed space-y-2 bg-violet-50/70 border border-violet-200 rounded-2xl p-4">
                  {preClockSnapshot.ACT === 0 ? (
                    <>
                      <p>
                        Notice that the lock is already in{' '}
                        <strong>
                          {preState.words} ({preState.stateName} ={' '}
                          {preState.bits})
                        </strong>
                        , where <strong>Q2 = 1</strong>. That makes the helper
                        wire <strong>ACT = NOT(Q2) = 0</strong>.
                      </p>
                      <p>
                        Even though the MUX and comparator still operated in
                        Steps 4 and 5, <strong>ACT = 0</strong> gates the
                        next-state and strike logic so their result is ignored!
                        The waiting <strong>D inputs</strong> simply hold the
                        current state (
                        <strong>
                          {nextState.words} = {nextState.bits}
                        </strong>
                        ) and strikes (
                        <strong>
                          {nextStrikes.words} = {nextStrikes.bits}
                        </strong>
                        ).
                      </p>
                    </>
                  ) : preClockSnapshot.MATCH === 1 ? (
                    <>
                      <p>
                        Because <strong>ACT = NOT(Q2) = 1</strong> (the lock is
                        actively checking digits) and <strong>MATCH = 1</strong>
                        , the next-state gates prepare to advance your progress
                        from{' '}
                        <strong>
                          {preState.words} ({preState.bits})
                        </strong>{' '}
                        to{' '}
                        <strong className="text-emerald-700">
                          {nextState.words} ({nextState.bits})
                        </strong>
                        !
                      </p>
                      <p>
                        Meanwhile, the wrong-press wire{' '}
                        <strong>E = ACT · NOT(MATCH) = 0</strong> stays OFF, so
                        your strike count stays unchanged at{' '}
                        <strong>
                          {nextStrikes.words} (W⁺ = {nextStrikes.bits})
                        </strong>
                        . These new values are now sitting at the{' '}
                        <strong>D inputs</strong> of the 5 flip-flops, waiting
                        for the clock edge in Step 7.
                      </p>
                    </>
                  ) : (
                    <>
                      <p>
                        Because <strong>ACT = NOT(Q2) = 1</strong> and{' '}
                        <strong>MATCH = 0</strong>, the wrong-press wire{' '}
                        <strong>E = ACT · NOT(MATCH) = 1</strong> turns ON!
                        {preClockSnapshot.L2 === 1 ? (
                          <span>
                            {' '}
                            Since you already have 2 strikes (
                            <strong>L2 = W1 · NOT(W0) = 1</strong>), this 3rd
                            wrong press prepares to send the lock straight into{' '}
                            <strong className="text-rose-700">
                              LOCKOUT (101)
                            </strong>{' '}
                            with <strong>3 strikes (W⁺ = 11)</strong>!
                          </span>
                        ) : (
                          <span>
                            {' '}
                            Since you had fewer than 2 strikes (
                            <strong>L2 = 0</strong>), your progress resets back
                            to{' '}
                            <strong className="text-rose-700">
                              Step 1 of 4 (S0 = 000)
                            </strong>{' '}
                            and your strike counter adds 1 strike to become{' '}
                            <strong className="text-rose-700">
                              {nextStrikes.words} (W⁺ = {nextStrikes.bits})
                            </strong>
                            .
                          </span>
                        )}
                      </p>
                      <p>
                        Right now these new values (<strong>Q⁺, W⁺</strong>) are
                        waiting at the <strong>D inputs</strong> of the memory
                        flip-flops — they haven&apos;t been saved yet!
                      </p>
                    </>
                  )}
                </div>

                {/* Before vs Waiting at D Inputs Comparison Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0 rounded-2xl bg-white border border-slate-200 p-3.5 overflow-x-auto">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      1. Currently Stored (Q, W)
                    </div>
                    <div className="mt-2 space-y-1.5">
                      <StateWordsBadge
                        q2={preClockSnapshot.Q2}
                        q1={preClockSnapshot.Q1}
                        q0={preClockSnapshot.Q0}
                      />
                      <div>
                        <StrikeWordsBadge
                          w1={preClockSnapshot.W1}
                          w0={preClockSnapshot.W0}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0 rounded-2xl bg-violet-50 border-2 border-violet-300 p-3.5 overflow-x-auto">
                    <div className="text-xs font-bold uppercase tracking-wider text-violet-900">
                      2. Waiting at D Inputs (Q⁺, W⁺)
                    </div>
                    <div className="mt-2 space-y-1.5">
                      <StateWordsBadge
                        q2={preClockSnapshot.Q2_next}
                        q1={preClockSnapshot.Q1_next}
                        q0={preClockSnapshot.Q0_next}
                        varName="Q2⁺ Q1⁺ Q0⁺"
                      />
                      <div>
                        <StrikeWordsBadge
                          w1={preClockSnapshot.W1_next}
                          w0={preClockSnapshot.W0_next}
                          varName="W1⁺ W0⁺"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm font-medium text-violet-900 bg-violet-50 px-3 py-2 rounded-xl border border-violet-200">
                  <strong>What is happening:</strong> The combinational gates
                  have calculated <strong>Q⁺ = {nextState.bits}</strong> and{' '}
                  <strong>W⁺ = {nextStrikes.bits}</strong> at the D inputs,
                  waiting for the clock tick in Step 7.
                </p>

                {showMaths && (
                  <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 font-mono text-xs text-slate-700 space-y-1">
                    <div>
                      ACT = NOT(Q2) = {preClockSnapshot.ACT}, L2 = AND(W1, NOT
                      W0) = {preClockSnapshot.L2}
                    </div>
                    <div>
                      Q2⁺ = OR(Q2, AND(ACT, MATCH, Q1, Q0), AND(ACT, NOT MATCH,
                      L2)) = {preClockSnapshot.Q2_next}
                    </div>
                    <div>
                      Q1⁺ = AND(ACT, MATCH, XOR(Q1, Q0)) ={' '}
                      {preClockSnapshot.Q1_next}
                    </div>
                    <div>
                      Q0⁺ = OR(AND(Q2, Q0), AND(ACT, MATCH, NOT Q0), AND(ACT,
                      NOT MATCH, L2)) = {preClockSnapshot.Q0_next}
                    </div>
                    <div>
                      W1⁺ = OR(W1, AND(ACT, NOT MATCH, W0)) ={' '}
                      {preClockSnapshot.W1_next}, W0⁺ = XOR(W0, AND(ACT, NOT
                      MATCH)) = {preClockSnapshot.W0_next}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================= */}
            {/* STEP 7: THE CLOCK EDGE (5 D FLIP-FLOPS LATCH SIMULTANEOUSLY)  */}
            {/* ============================================================= */}
            {step === 7 && (
              <div className="space-y-4">
                <div className="text-sm leading-relaxed space-y-2.5 bg-violet-50/70 border border-violet-200 rounded-2xl p-4">
                  <p className="font-bold text-violet-950">
                    {step7RealDifferenceLine}
                  </p>
                  <p>
                    Until now the answer was only waiting at the D inputs (
                    <strong className="font-mono">
                      Q⁺ = {nextState.bits}
                    </strong>
                    { ` — ${nextState.words}, ` }
                    <strong className="font-mono">
                      W⁺ = {nextStrikes.bits}
                    </strong>
                    { ` — ${nextStrikes.words}` }
                    ). The <TermTooltip term="clock edge" label="clock tick" />{' '}
                    copies it into the{' '}
                    <TermTooltip term="flip-flop" label="flip-flops" /> (
                    <strong className="font-mono">Q = {postState.bits}</strong>
                    { ` — ${postState.words}, ` }
                    <strong className="font-mono">
                      W = {postStrikes.bits}
                    </strong>
                    { ` — ${postStrikes.words}` }
                    ), which is how the lock remembers.
                  </p>
                </div>

                {/* Inline Mini-Lock Status Preview (Requirement A.2: visible even on mobile bottom sheet) */}
                <div className="rounded-2xl bg-white border-2 border-violet-300 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                        postSnap.UNLOCK === 1
                          ? 'bg-emerald-100 text-emerald-600 ring-2 ring-emerald-400'
                          : postSnap.LOCKOUT === 1
                          ? 'bg-rose-100 text-rose-600 ring-2 ring-rose-400 animate-pulse'
                          : 'bg-violet-100 text-violet-700 ring-2 ring-violet-300'
                      }`}
                    >
                      {postSnap.UNLOCK === 1 ? (
                        <LockOpen className="w-6 h-6" />
                      ) : (
                        <Lock className="w-6 h-6" />
                      )}
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Live Lock Updated on Clock Edge
                      </div>
                      <div className="text-sm sm:text-base font-bold text-slate-900">
                        {postState.words} · {postStrikes.words}
                      </div>
                    </div>
                  </div>

                  {/* Mini Progress Dots & Strike Shields */}
                  <div className="flex items-center gap-4 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-500 mr-1">
                        Dots:
                      </span>
                      {[0, 1, 2, 3].map((dotIdx) => {
                        const progress =
                          postSnap.UNLOCK === 1
                            ? 4
                            : postSnap.LOCKOUT === 1
                            ? 0
                            : postSnap.Q1 * 2 + postSnap.Q0;
                        const filled = dotIdx < progress;
                        return (
                          <span
                            key={dotIdx}
                            className={`w-3 h-3 rounded-full ${
                              filled
                                ? postSnap.UNLOCK === 1
                                  ? 'bg-emerald-500'
                                  : 'bg-amber-500'
                                : 'bg-slate-300'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="text-xs font-semibold text-slate-500 mr-1">
                        Strikes:
                      </span>
                      {[0, 1, 2].map((sIdx) => {
                        const strikes = postSnap.W1 * 2 + postSnap.W0;
                        return sIdx < strikes ? (
                          <ShieldAlert
                            key={sIdx}
                            className="w-4 h-4 text-rose-500 fill-rose-500/20"
                          />
                        ) : (
                          <Shield
                            key={sIdx}
                            className="w-4 h-4 text-slate-300"
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Compact SVG of the 5 D Flip-Flops Latching */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4">
                  <svg
                    viewBox="0 0 580 135"
                    className="w-full h-auto min-w-[380px] cursor-pointer"
                    onClick={(e) =>
                      handleSvgDiagramGateClick(e, onOpenGateGuide)
                    }
                  >
                    {[
                      {
                        name: 'Q2',
                        oldVal: preClockSnapshot.Q2,
                        newVal: postSnap.Q2,
                      },
                      {
                        name: 'Q1',
                        oldVal: preClockSnapshot.Q1,
                        newVal: postSnap.Q1,
                      },
                      {
                        name: 'Q0',
                        oldVal: preClockSnapshot.Q0,
                        newVal: postSnap.Q0,
                      },
                      {
                        name: 'W1',
                        oldVal: preClockSnapshot.W1,
                        newVal: postSnap.W1,
                      },
                      {
                        name: 'W0',
                        oldVal: preClockSnapshot.W0,
                        newVal: postSnap.W0,
                      },
                    ].map((ff, idx) => {
                      const x = 18 + idx * 112;
                      const changed = ff.oldVal !== ff.newVal;
                      return (
                        <g key={ff.name}>
                          <rect
                            x={x}
                            y="16"
                            width="96"
                            height="98"
                            rx="12"
                            fill={changed ? '#F5F3FF' : '#F8FAFC'}
                            stroke={
                              ff.newVal === 1 ? '#10B981' : '#8B5CF6'
                            }
                            strokeWidth="2.2"
                          />
                          <text
                            x={x + 48}
                            y="38"
                            textAnchor="middle"
                            className="font-sans text-[12px] font-bold"
                            fill="#4C1D95"
                          >
                            D-FF {ff.name}
                          </text>
                          <text
                            x={x + 48}
                            y="60"
                            textAnchor="middle"
                            className="font-mono text-[11px] font-semibold"
                            fill="#475569"
                          >
                            Old: {ff.oldVal} &rarr; D: {ff.newVal}
                          </text>
                          <rect
                            x={x + 14}
                            y="72"
                            width="68"
                            height="28"
                            rx="8"
                            fill={ff.newVal === 1 ? '#10B981' : '#E2E8F0'}
                          />
                          <text
                            x={x + 48}
                            y="90"
                            textAnchor="middle"
                            className="font-mono text-[11px] font-bold"
                            fill={ff.newVal === 1 ? '#FFFFFF' : '#334155'}
                          >
                            New {ff.name}={ff.newVal}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                  <p className="mt-2 text-xs sm:text-sm font-medium text-violet-900 bg-violet-50 px-3 py-2 rounded-xl border border-violet-200">
                    <strong>What is happening:</strong> On the clock tick, the
                    5 flip-flops latched their D inputs so Q2 Q1 Q0 is now{' '}
                    <strong>{postState.bits}</strong> and W1 W0 is now{' '}
                    <strong>{postStrikes.bits}</strong>.
                  </p>
                </div>
              </div>
            )}

            {/* ============================================================= */}
            {/* STEP 8: OUTPUT DECODE GATES & ONE-SENTENCE RECAP              */}
            {/* ============================================================= */}
            {step === 8 && (
              <div className="space-y-4">
                <div className="text-sm leading-relaxed space-y-2 bg-pink-50/70 border border-pink-200 rounded-2xl p-4">
                  {postSnap.UNLOCK === 1 ? (
                    <p className="text-emerald-800 font-semibold">
                      🎉 <strong>UNLOCKED!</strong> Because the state is now{' '}
                      <strong>UNLOCK (Q2=1, Q1=0, Q0=0)</strong>, the output
                      gate <strong>Unlock = AND(Q2, NOT Q0) = 1</strong> turns
                      ON and pops the green padlock open!
                    </p>
                  ) : postSnap.LOCKOUT === 1 ? (
                    <p className="text-rose-800 font-semibold">
                      🚨 <strong>ALARM / LOCKED OUT!</strong> Because the state
                      is now <strong>LOCKOUT (Q2=1, Q1=0, Q0=1)</strong>, the
                      output gate <strong>Alarm = AND(Q2, Q0) = 1</strong> turns
                      ON and sounds the lockout siren until Admin Reset is
                      pressed.
                    </p>
                  ) : (
                    <p>
                      The output gates check the new state{' '}
                      <StateWordsBadge
                        q2={postSnap.Q2}
                        q1={postSnap.Q1}
                        q0={postSnap.Q0}
                      />
                      : since <strong>Q2 = 0</strong>, both{' '}
                      <strong>Unlock = {postSnap.UNLOCK}</strong> and{' '}
                      <strong>Alarm = {postSnap.LOCKOUT}</strong> stay OFF while
                      you continue entering the code.
                    </p>
                  )}

                  <p>
                    At the same time, the three strike shield lights decode{' '}
                    <StrikeWordsBadge w1={postSnap.W1} w0={postSnap.W0} />:
                    Shield 1 = <strong>{postSnap.strike1Led}</strong>, Shield 2
                    = <strong>{postSnap.strike2Led}</strong>, Shield 3 ={' '}
                    <strong>{postSnap.strike3Led}</strong>.
                  </p>
                </div>

                {/* Compact SVG for Step 8 */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4">
                  <svg
                    viewBox="0 0 560 150"
                    className="w-full h-auto min-w-[360px] cursor-pointer"
                    onClick={(e) =>
                      handleSvgDiagramGateClick(e, onOpenGateGuide)
                    }
                  >
                    {/* Unlock = AND(Q2, NOT Q0) */}
                    <text
                      x="16"
                      y="38"
                      className="font-mono text-[11px] font-bold"
                      fill="#0F172A"
                    >
                      Q2 = {postSnap.Q2}, NOT(Q0) = {postSnap.notQ0}
                    </text>
                    <SvgFriendlyWire
                      d="M 165 34 L 245 34"
                      bit={postSnap.UNLOCK}
                    />
                    <path
                      d="M 245 16 L 275 16 A 18 18 0 0 1 275 52 L 245 52 Z"
                      fill={postSnap.UNLOCK === 1 ? '#ECFDF5' : '#FDF2F8'}
                      stroke={wireColor(postSnap.UNLOCK)}
                      strokeWidth="2.2"
                    />
                    <text
                      x="268"
                      y="38"
                      textAnchor="middle"
                      className="font-sans text-[10px] font-bold"
                      fill="#0F172A"
                    >
                      AND
                    </text>
                    <SvgFriendlyWire
                      d="M 293 34 L 415 34"
                      bit={postSnap.UNLOCK}
                    />
                    <SvgBitBadge
                      bit={postSnap.UNLOCK}
                      x={475}
                      y={34}
                      label="UNLOCK"
                    />

                    {/* Alarm = AND(Q2, Q0) */}
                    <text
                      x="16"
                      y="86"
                      className="font-mono text-[11px] font-bold"
                      fill="#0F172A"
                    >
                      Q2 = {postSnap.Q2}, Q0 = {postSnap.Q0}
                    </text>
                    <SvgFriendlyWire
                      d="M 165 82 L 245 82"
                      bit={postSnap.LOCKOUT}
                    />
                    <path
                      d="M 245 64 L 275 64 A 18 18 0 0 1 275 100 L 245 100 Z"
                      fill={postSnap.LOCKOUT === 1 ? '#FEF2F2' : '#FDF2F8'}
                      stroke={wireColor(postSnap.LOCKOUT)}
                      strokeWidth="2.2"
                    />
                    <text
                      x="268"
                      y="86"
                      textAnchor="middle"
                      className="font-sans text-[10px] font-bold"
                      fill="#0F172A"
                    >
                      AND
                    </text>
                    <SvgFriendlyWire
                      d="M 293 82 L 415 82"
                      bit={postSnap.LOCKOUT}
                    />
                    <SvgBitBadge
                      bit={postSnap.LOCKOUT}
                      x={475}
                      y={82}
                      label="ALARM"
                    />

                    {/* Strike Shields Row */}
                    <text
                      x="16"
                      y="132"
                      className="font-sans text-[11px] font-bold"
                      fill="#0F172A"
                    >
                      Strike Shields (W1={postSnap.W1}, W0={postSnap.W0}):
                    </text>
                    <SvgBitBadge
                      bit={postSnap.strike1Led}
                      x={260}
                      y={128}
                      label="S1"
                    />
                    <SvgBitBadge
                      bit={postSnap.strike2Led}
                      x={365}
                      y={128}
                      label="S2"
                    />
                    <SvgBitBadge
                      bit={postSnap.strike3Led}
                      x={475}
                      y={128}
                      label="S3"
                    />
                  </svg>
                  <p className="mt-2 text-xs sm:text-sm font-medium text-pink-900 bg-pink-50 px-3 py-2 rounded-xl border border-pink-200">
                    <strong>One-sentence recap:</strong> You pressed{' '}
                    <strong>
                      {stagedButton} ({pressedBits})
                    </strong>
                    , the circuit compared it with expected{' '}
                    <strong>
                      {expectedBtn} ({expectedBits})
                    </strong>{' '}
                    (<strong>MATCH = {preClockSnapshot.MATCH}</strong>), and the
                    clock edge updated the lock from{' '}
                    <strong>{preState.words}</strong> to{' '}
                    <strong>{postState.words}</strong> ({postStrikes.words}).
                  </p>
                </div>

                {showMaths && (
                  <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 font-mono text-xs text-slate-700 space-y-1">
                    <div>
                      UNLOCK = AND(Q2, NOT Q0) = AND({postSnap.Q2},{' '}
                      {postSnap.notQ0}) = {postSnap.UNLOCK}
                    </div>
                    <div>
                      ALARM = AND(Q2, Q0) = AND({postSnap.Q2}, {postSnap.Q0}) ={' '}
                      {postSnap.LOCKOUT}
                    </div>
                    <div>
                      Shields: S1 = OR(W1, W0) = {postSnap.strike1Led}, S2 = W1
                      = {postSnap.strike2Led}, S3 = AND(W1, W0) ={' '}
                      {postSnap.strike3Led}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Gate Guide Button inside the Stepper */}
            <div className="pt-1 flex justify-end">
              <GateGuideDrawer onOpenGateGuide={onOpenGateGuide} />
            </div>
          </div>
        )}

        {/* Step 6 Pre-Commit Note Above the Next Button */}
        {step === 6 && !hasCommitted && !showSkipConfirm && (
          <div
            className={`px-4 py-2.5 sm:px-6 border-t text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 shrink-0 ${
              willPressChangeLock
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            <span>
              {willPressChangeLock
                ? 'Next step ticks the clock and updates the real lock. Cancel now if you only wanted to look.'
                : 'Next step ticks the clock, but the lock is already finished, so nothing will change.'}
            </span>
          </div>
        )}

        {/* Inline Confirmation Bar When Clicking "Skip to end" Before the Clock Has Ticked */}
        {showSkipConfirm && !hasCommitted && (
          <div className="px-4 py-2.5 sm:px-6 bg-amber-100/95 border-t border-amber-300 flex items-center justify-between gap-3 flex-wrap shrink-0">
            <span className="text-xs sm:text-sm font-bold text-amber-950">
              Skipping will tick the clock and update the real lock. Continue?
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowSkipConfirm(false);
                  onSkipToEnd();
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={() => setShowSkipConfirm(false)}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Bottom Navigation Bar: Back, Play/Pause, Skip to End, Next/Done */}
        <div className="px-4 py-3 sm:px-6 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onStepChange(Math.max(1, step - 1))}
              disabled={step <= 1}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border whitespace-nowrap shrink-0 transition-colors ${
                step <= 1
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 cursor-pointer'
              }`}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              disabled={step >= 8 || isWaitingForPrediction}
              title={
                isWaitingForPrediction
                  ? 'Answer or skip the prediction question to continue auto-play'
                  : 'Auto-advance every 4 seconds'
              }
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border whitespace-nowrap shrink-0 transition-colors ${
                step >= 8 || isWaitingForPrediction
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                  : isPlaying
                  ? 'bg-amber-100 text-amber-900 border-amber-300 cursor-pointer'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 cursor-pointer'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4 shrink-0" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 shrink-0" />
                  <span>Play</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {step < 8 && (
              <button
                type="button"
                onClick={() => {
                  if (hasCommitted) {
                    onSkipToEnd();
                  } else {
                    setIsPlaying(false);
                    setShowSkipConfirm(true);
                  }
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <SkipForward className="w-4 h-4 shrink-0" />
                <span>Skip to end</span>
              </button>
            )}

            {step < 8 ? (
              <button
                type="button"
                onClick={() => onStepChange(step + 1)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 shadow-sm transition-colors cursor-pointer"
              >
                <span>
                  {step === 6 && !hasCommitted
                    ? 'Next: Tick the Clock! (Step 7)'
                    : 'Next'}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 shadow-sm transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Done — Press another button</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
