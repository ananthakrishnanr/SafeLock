import React, { useState, useEffect } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Cpu,
  ArrowRight,
  Maximize2,
  ZoomIn,
  Gamepad2,
  Binary,
  Scale,
  Database,
  BellRing,
} from 'lucide-react';
import {
  ButtonId,
  BUTTON_CONFIG,
  CircuitWireSnapshot,
} from '../logic/gates';
import {
  BlockId,
  BLOCK_THEMES,
  LetterBitsBadge,
  StateWordsBadge,
  StrikeWordsBadge,
  BitPill,
  GateGuideDrawer,
  GateGuideTab,
  handleSvgDiagramGateClick,
  SvgFriendlyWire,
  SvgBitBadge,
  formatStateInWords,
  formatStrikesInWords,
  wireColor,
} from './RealValueBadges';
import { BlockDetailView } from './BlockDetailView';
import { FullCircuitView } from './FullCircuitView';

interface HowItWorksProps {
  wireSnapshot: CircuitWireSnapshot;
  latchedSnapshot: CircuitWireSnapshot;
  secretCode: [ButtonId, ButtonId, ButtonId, ButtonId];
  isFrozenPreEdge: boolean;
  activeWalkthroughBlockId?: BlockId | null;
  onOpenGateGuide?: (gate?: GateGuideTab) => void;
  jumpToBlockRequest?: { blockId: BlockId; seq: number } | null;
}

type PanelMode = 'overview' | 'detail' | 'full';

export const HowItWorks: React.FC<HowItWorksProps> = ({
  wireSnapshot,
  latchedSnapshot,
  secretCode,
  isFrozenPreEdge,
  activeWalkthroughBlockId = null,
  onOpenGateGuide,
  jumpToBlockRequest = null,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<PanelMode>('overview');
  const [selectedBlock, setSelectedBlock] = useState<BlockId>('comparator');
  const [showRealGates, setShowRealGates] = useState(false);

  // When a block tag is clicked inside Gate Guide Modal ("Where SafeLock uses it"),
  // open How It Works directly on that block's detail view
  useEffect(() => {
    if (!jumpToBlockRequest) return;
    setIsOpen(true);
    setSelectedBlock(jumpToBlockRequest.blockId);
    setMode('detail');
  }, [jumpToBlockRequest]);

  const handleOpenBlockDetail = (blockId: BlockId) => {
    setSelectedBlock(blockId);
    setMode('detail');
  };

  const stateInfo = formatStateInWords(
    wireSnapshot.Q2,
    wireSnapshot.Q1,
    wireSnapshot.Q0
  );
  const nextStateInfo = formatStateInWords(
    wireSnapshot.Q2_next,
    wireSnapshot.Q1_next,
    wireSnapshot.Q0_next
  );
  const strikeInfo = formatStrikesInWords(wireSnapshot.W1, wireSnapshot.W0);
  const nextStrikeInfo = formatStrikesInWords(
    wireSnapshot.W1_next,
    wireSnapshot.W0_next
  );

  // Build plain-English 1-sentence "What is happening" caption for the 5-block overview
  const overviewCaption =
    wireSnapshot.K === 1
      ? `You pressed ${wireSnapshot.pressedButton} (${wireSnapshot.I1}${wireSnapshot.I0}), the Encoder turned it into bits ${wireSnapshot.I1}${wireSnapshot.I0}, the Comparator checked it against expected ${wireSnapshot.expectedButton} (${wireSnapshot.E1}${wireSnapshot.E0}) -> MATCH = ${wireSnapshot.MATCH}, and Memory is preparing ${nextStateInfo.words} (${nextStateInfo.bits}).`
      : `No button is currently pressed (K = 0); Memory is holding ${stateInfo.words} (${stateInfo.stateName} = ${stateInfo.bits}) with ${strikeInfo.words} (W = ${strikeInfo.bits}), waiting for expected ${wireSnapshot.expectedButton} (${wireSnapshot.E1}${wireSnapshot.E0}).`;

  const isBlockHighlighted = (id: BlockId) => {
    if (activeWalkthroughBlockId) {
      return activeWalkthroughBlockId === id;
    }
    return isFrozenPreEdge && wireSnapshot.K === 1;
  };

  return (
    <section className="w-full max-w-5xl mx-auto mt-6">
      {/* Collapsible Trigger Button */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl bg-white/95 hover:bg-white text-slate-800 text-xs sm:text-sm font-bold border-2 border-sky-200 shadow-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Cpu className="w-4 h-4 text-sky-600 shrink-0" />
          <span>How It Works (Explore the 5 Circuit Blocks)</span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 rounded-3xl bg-[#FFFDF9] border-2 border-slate-200 p-5 sm:p-7 text-slate-800 shadow-[0_24px_60px_rgba(15,23,42,0.35)] transition-all">
          {/* Top Header Bar */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  {mode === 'overview'
                    ? 'How SafeLock Works — 5 Simple Blocks'
                    : mode === 'detail'
                    ? 'Inside the Block — Real Gates & Truth Table'
                    : 'Full Circuit Map — All 5 Blocks Together'}
                </h2>
                {isFrozenPreEdge && (
                  <span className="font-mono text-xs font-bold text-amber-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-xl">
                    Live Button Pulse (1s Hold)
                  </span>
                )}
              </div>

              {/* Live Secret Passcode Reference Strip */}
              <div className="mt-2.5 flex items-center gap-2 flex-wrap text-sm text-slate-700">
                <span className="text-slate-600 font-bold text-xs uppercase tracking-wider">
                  Your Secret Passcode:
                </span>
                {secretCode.map((btn, idx) => {
                  const [b1, b0] = BUTTON_CONFIG[btn].bits;
                  const isCurrentStep =
                    wireSnapshot.ACT === 1 && stateInfo.stepIndex === idx;
                  return (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 border transition-all ${
                        isCurrentStep
                          ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300/60 shadow-sm'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-600">
                        Step {idx + 1}:
                      </span>
                      <LetterBitsBadge
                        b1={b1}
                        b0={b0}
                        varName={`S${idx}`}
                        compact
                      />
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons: Gate Guide, Show Real Gates Toggle & View Full Circuit */}
            <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
              <GateGuideDrawer onOpenGateGuide={onOpenGateGuide} />

              {mode === 'overview' && (
                <label className="min-h-[40px] inline-flex items-center gap-2 cursor-pointer select-none bg-slate-100 hover:bg-slate-200/70 px-3 py-2 rounded-xl border border-slate-300 transition-colors shrink-0">
                  <input
                    type="checkbox"
                    checked={showRealGates}
                    onChange={(e) => setShowRealGates(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-8 h-4.5 bg-slate-300 rounded-full peer peer-checked:bg-emerald-500 relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:after:translate-x-3.5" />
                  <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                    Peek inside gates
                  </span>
                </label>
              )}

              <button
                type="button"
                onClick={() =>
                  setMode(mode === 'full' ? 'overview' : 'full')
                }
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'full'
                    ? 'bg-slate-800 text-white border-slate-900 hover:bg-slate-700'
                    : 'bg-sky-50 text-sky-900 border-sky-300 hover:bg-sky-100'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {mode === 'full'
                    ? 'Back to 5-Block Overview'
                    : 'View full circuit map'}
                </span>
              </button>
            </div>
          </div>

          {/* =============================================================== */}
          {/* MODE 1: 5-BLOCK OVERVIEW (Click any block for Zoomed Detail)     */}
          {/* =============================================================== */}
          {mode === 'overview' && (
            <>
              <p className="mt-3 text-sm text-slate-600">
                Click any colourful block below to zoom inside its{' '}
                <strong className="text-slate-900">
                  real logic gates and live truth table
                </strong>
                , or press a button on the lock above to watch your letter flow
                from left to right!
              </p>

              <div className="mt-4 grid grid-cols-1 lg:grid-cols-5 gap-3.5 items-stretch">
                {/* Block 1: Buttons (Teal) */}
                <button
                  type="button"
                  onClick={() => handleOpenBlockDetail('buttons')}
                  className={`text-left rounded-2xl overflow-hidden border-2 transition-all flex flex-col justify-between cursor-pointer group ${
                    BLOCK_THEMES.buttons.pastelBg
                  } ${BLOCK_THEMES.buttons.pastelBorder} hover:border-teal-500 shadow-sm hover:shadow-md ${
                    isBlockHighlighted('buttons')
                      ? 'ring-4 ring-teal-300/70 scale-[1.01]'
                      : ''
                  }`}
                >
                  <div className={`h-2 w-full ${BLOCK_THEMES.buttons.topBarBg}`} />
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-950">
                          <Gamepad2 className="w-4 h-4 text-teal-600 shrink-0" />
                          <span>1. {BLOCK_THEMES.buttons.name}</span>
                        </span>
                        <ArrowRight
                          className={`w-4 h-4 ${
                            isBlockHighlighted('buttons')
                              ? 'text-emerald-600 animate-pulse'
                              : 'text-teal-500 group-hover:translate-x-0.5 transition-transform'
                          }`}
                        />
                      </div>
                      <p className="text-xs font-semibold text-teal-800 mt-0.5">
                        {BLOCK_THEMES.buttons.friendlySubtitle}
                      </p>
                    </div>

                    <div className="mt-3.5 space-y-2 bg-white/90 rounded-xl p-2.5 border border-teal-200/80">
                      <LetterBitsBadge
                        b1={wireSnapshot.I1}
                        b0={wireSnapshot.I0}
                        varName="A B C D"
                        prefix="Pressed:"
                        isNone={wireSnapshot.K === 0}
                        compact
                      />
                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-200 text-xs">
                        <span className="text-slate-600 font-medium">
                          Wires [A B C D]:
                        </span>
                        <span className="font-mono font-bold text-teal-900">
                          {wireSnapshot.A}
                          {wireSnapshot.B}
                          {wireSnapshot.C}
                          {wireSnapshot.D}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>

                {/* Block 2: Encoder (Sky Blue) */}
                <button
                  type="button"
                  onClick={() => handleOpenBlockDetail('encoder')}
                  className={`text-left rounded-2xl overflow-hidden border-2 transition-all flex flex-col justify-between cursor-pointer group ${
                    BLOCK_THEMES.encoder.pastelBg
                  } ${BLOCK_THEMES.encoder.pastelBorder} hover:border-sky-500 shadow-sm hover:shadow-md ${
                    isBlockHighlighted('encoder')
                      ? 'ring-4 ring-sky-300/70 scale-[1.01]'
                      : ''
                  }`}
                >
                  <div className={`h-2 w-full ${BLOCK_THEMES.encoder.topBarBg}`} />
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-950">
                          <Binary className="w-4 h-4 text-sky-600 shrink-0" />
                          <span>2. {BLOCK_THEMES.encoder.name}</span>
                        </span>
                        <ArrowRight
                          className={`w-4 h-4 ${
                            isBlockHighlighted('encoder')
                              ? 'text-emerald-600 animate-pulse'
                              : 'text-sky-500 group-hover:translate-x-0.5 transition-transform'
                          }`}
                        />
                      </div>
                      <p className="text-xs font-semibold text-sky-800 mt-0.5">
                        {BLOCK_THEMES.encoder.friendlySubtitle}
                      </p>
                    </div>

                    <div className="mt-3.5 space-y-2 bg-white/90 rounded-xl p-2.5 border border-sky-200/80">
                      <LetterBitsBadge
                        b1={wireSnapshot.I1}
                        b0={wireSnapshot.I0}
                        varName="I1 I0"
                        prefix="Code:"
                        isNone={wireSnapshot.K === 0}
                        compact
                      />
                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-200 text-xs">
                        <span className="text-slate-600 font-medium">
                          Key pressed?
                        </span>
                        <BitPill bit={wireSnapshot.K} label="K" />
                      </div>
                    </div>
                  </div>
                </button>

                {/* Block 3: Comparator & MUX (Amber) */}
                <button
                  type="button"
                  onClick={() => handleOpenBlockDetail('comparator')}
                  className={`text-left rounded-2xl overflow-hidden border-2 transition-all flex flex-col justify-between cursor-pointer group ${
                    BLOCK_THEMES.comparator.pastelBg
                  } ${BLOCK_THEMES.comparator.pastelBorder} hover:border-amber-500 shadow-sm hover:shadow-md ${
                    isBlockHighlighted('comparator')
                      ? 'ring-4 ring-amber-300/70 scale-[1.01]'
                      : ''
                  }`}
                >
                  <div
                    className={`h-2 w-full ${BLOCK_THEMES.comparator.topBarBg}`}
                  />
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-950">
                          <Scale className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>3. {BLOCK_THEMES.comparator.name}</span>
                        </span>
                        <ArrowRight
                          className={`w-4 h-4 ${
                            isBlockHighlighted('comparator')
                              ? 'text-emerald-600 animate-pulse'
                              : 'text-amber-500 group-hover:translate-x-0.5 transition-transform'
                          }`}
                        />
                      </div>
                      <p className="text-xs font-semibold text-amber-800 mt-0.5">
                        {BLOCK_THEMES.comparator.friendlySubtitle}
                      </p>
                    </div>

                    <div className="mt-3.5 space-y-2 bg-white/90 rounded-xl p-2.5 border border-amber-200/80">
                      <LetterBitsBadge
                        b1={wireSnapshot.E1}
                        b0={wireSnapshot.E0}
                        varName="E1 E0"
                        prefix="Expected:"
                        compact
                      />
                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-200 text-xs">
                        <span className="text-slate-600 font-medium">
                          Does it match?
                        </span>
                        <BitPill
                          bit={wireSnapshot.MATCH}
                          label="MATCH"
                        />
                      </div>
                    </div>
                  </div>
                </button>

                {/* Block 4: Memory (Violet) */}
                <button
                  type="button"
                  onClick={() => handleOpenBlockDetail('memory')}
                  className={`text-left rounded-2xl overflow-hidden border-2 transition-all flex flex-col justify-between cursor-pointer group ${
                    BLOCK_THEMES.memory.pastelBg
                  } ${BLOCK_THEMES.memory.pastelBorder} hover:border-violet-500 shadow-sm hover:shadow-md ${
                    isBlockHighlighted('memory')
                      ? 'ring-4 ring-violet-300/70 scale-[1.01]'
                      : ''
                  }`}
                >
                  <div className={`h-2 w-full ${BLOCK_THEMES.memory.topBarBg}`} />
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-violet-950">
                          <Database className="w-4 h-4 text-violet-600 shrink-0" />
                          <span>4. {BLOCK_THEMES.memory.name}</span>
                        </span>
                        <ArrowRight
                          className={`w-4 h-4 ${
                            isBlockHighlighted('memory')
                              ? 'text-emerald-600 animate-pulse'
                              : 'text-violet-500 group-hover:translate-x-0.5 transition-transform'
                          }`}
                        />
                      </div>
                      <p className="text-xs font-semibold text-violet-800 mt-0.5">
                        {BLOCK_THEMES.memory.friendlySubtitle}
                      </p>
                    </div>

                    <div className="mt-3.5 space-y-1.5 bg-white/90 rounded-xl p-2.5 border border-violet-200/80 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600 font-medium">
                          Progress:
                        </span>
                        <span className="font-bold text-violet-950">
                          {stateInfo.words} ({stateInfo.bits})
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-200">
                        <span className="text-slate-600 font-medium">
                          Strikes:
                        </span>
                        <span
                          className={`font-bold ${
                            wireSnapshot.W1 * 2 + wireSnapshot.W0 > 0
                              ? 'text-rose-700'
                              : 'text-slate-700'
                          }`}
                        >
                          {strikeInfo.words} ({strikeInfo.bits})
                        </span>
                      </div>
                    </div>
                  </div>
                </button>

                {/* Block 5: Lock / Alarm Output (Pink #EC4899) */}
                <button
                  type="button"
                  onClick={() => handleOpenBlockDetail('output')}
                  className={`text-left rounded-2xl overflow-hidden border-2 transition-all flex flex-col justify-between cursor-pointer group ${
                    BLOCK_THEMES.output.pastelBg
                  } ${BLOCK_THEMES.output.pastelBorder} hover:border-pink-500 shadow-sm hover:shadow-md ${
                    isBlockHighlighted('output') ||
                    wireSnapshot.UNLOCK === 1 ||
                    wireSnapshot.LOCKOUT === 1
                      ? 'ring-4 ring-pink-300/70 scale-[1.01]'
                      : ''
                  }`}
                >
                  <div className={`h-2 w-full ${BLOCK_THEMES.output.topBarBg}`} />
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-pink-950">
                          <BellRing className="w-4 h-4 text-pink-600 shrink-0" />
                          <span>5. {BLOCK_THEMES.output.name}</span>
                        </span>
                        <ZoomIn className="w-4 h-4 text-pink-500 group-hover:scale-110 transition-transform" />
                      </div>
                      <p className="text-xs font-semibold text-pink-800 mt-0.5">
                        {BLOCK_THEMES.output.friendlySubtitle}
                      </p>
                    </div>

                    <div className="mt-3.5 space-y-1.5 bg-white/90 rounded-xl p-2.5 border border-pink-200/80 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600 font-medium">
                          Green Lock (100):
                        </span>
                        <BitPill bit={wireSnapshot.UNLOCK} label="UNLOCK" />
                      </div>
                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-200">
                        <span className="text-slate-600 font-medium">
                          Red Alarm (101):
                        </span>
                        <BitPill bit={wireSnapshot.LOCKOUT} label="ALARM" />
                      </div>
                    </div>
                  </div>
                </button>
              </div>

              {/* "What is happening" Plain-English Caption under the 5-Block Diagram */}
              <div className="mt-4 rounded-2xl bg-amber-50/90 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="text-sm text-slate-800 leading-relaxed">
                    <strong className="text-amber-900">
                      What is happening right now:{' '}
                    </strong>
                    {overviewCaption}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <LetterBitsBadge
                      b1={wireSnapshot.I1}
                      b0={wireSnapshot.I0}
                      varName="I1 I0"
                      prefix="Pressed:"
                      isNone={wireSnapshot.K === 0}
                      compact
                    />
                    <span className="text-slate-400">·</span>
                    <LetterBitsBadge
                      b1={wireSnapshot.E1}
                      b0={wireSnapshot.E0}
                      varName="E1 E0"
                      prefix="Expected:"
                      compact
                    />
                    <span className="text-slate-400">·</span>
                    <StateWordsBadge
                      q2={wireSnapshot.Q2}
                      q1={wireSnapshot.Q1}
                      q0={wireSnapshot.Q0}
                    />
                    <span className="text-slate-400">·</span>
                    <StrikeWordsBadge
                      w1={wireSnapshot.W1}
                      w0={wireSnapshot.W0}
                    />
                  </div>
                </div>

                <span className="text-xs font-bold text-sky-800 bg-sky-100 border border-sky-200 px-3 py-1.5 rounded-xl shrink-0">
                  Click any block above to open its gates &rarr;
                </span>
              </div>

              {/* Optional "Peek inside gates" Quick Preview on Overview (Light Surface) */}
              {showRealGates && (
                <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Quick Schematic 1: Comparator */}
                  <div className="rounded-2xl bg-amber-50/50 border-2 border-amber-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-bold text-amber-950">
                        3. Comparator Gates: Pressed{' '}
                        {wireSnapshot.pressedButton
                          ? `${wireSnapshot.pressedButton} (${wireSnapshot.I1}${wireSnapshot.I0})`
                          : `None (00)`}{' '}
                        vs. Expected {wireSnapshot.expectedButton} (
                        {wireSnapshot.E1}
                        {wireSnapshot.E0})
                      </h3>
                    </div>
                    <div className="w-full overflow-x-auto bg-white rounded-xl border border-amber-200 p-3">
                      <svg
                        viewBox="0 0 440 185"
                        className="w-full h-auto min-w-[340px] cursor-pointer"
                        onClick={(e) =>
                          handleSvgDiagramGateClick(e, onOpenGateGuide)
                        }
                      >
                        <g className="font-mono text-[11px] font-bold" fill="#0F172A">
                          <text x="8" y="39">
                            I1 ({wireSnapshot.pressedButton ?? 'None'}) ={' '}
                            {wireSnapshot.I1}
                          </text>
                          <text x="8" y="70">
                            E1 ({wireSnapshot.expectedButton}) ={' '}
                            {wireSnapshot.E1}
                          </text>
                          <text x="8" y="124">
                            I0 ({wireSnapshot.pressedButton ?? 'None'}) ={' '}
                            {wireSnapshot.I0}
                          </text>
                          <text x="8" y="155">
                            E0 ({wireSnapshot.expectedButton}) ={' '}
                            {wireSnapshot.E0}
                          </text>
                        </g>
                        <SvgFriendlyWire
                          d="M 135 35 L 185 35"
                          bit={wireSnapshot.I1}
                        />
                        <SvgFriendlyWire
                          d="M 135 66 L 185 66"
                          bit={wireSnapshot.E1}
                        />
                        <SvgFriendlyWire
                          d="M 135 120 L 185 120"
                          bit={wireSnapshot.I0}
                        />
                        <SvgFriendlyWire
                          d="M 135 151 L 185 151"
                          bit={wireSnapshot.E0}
                        />
                        <path
                          d="M 185 24 C 205 24, 225 34, 235 50.5 C 225 67, 205 77, 185 77 Q 197 50.5 185 24 Z"
                          fill="#FFFBEB"
                          stroke={wireColor(wireSnapshot.Eq1)}
                          strokeWidth="2.2"
                        />
                        <circle
                          cx="240"
                          cy="50.5"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(wireSnapshot.Eq1)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="208"
                          y="54"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          XNOR
                        </text>
                        <path
                          d="M 185 109 C 205 109, 225 119, 235 135.5 C 225 152, 205 162, 185 162 Q 197 135.5 185 109 Z"
                          fill="#FFFBEB"
                          stroke={wireColor(wireSnapshot.Eq0)}
                          strokeWidth="2.2"
                        />
                        <circle
                          cx="240"
                          cy="135.5"
                          r="4"
                          fill="#FFFFFF"
                          stroke={wireColor(wireSnapshot.Eq0)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="208"
                          y="139"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          XNOR
                        </text>
                        <SvgFriendlyWire
                          d="M 244 50.5 L 280 50.5 L 280 82 L 305 82"
                          bit={wireSnapshot.Eq1}
                        />
                        <SvgFriendlyWire
                          d="M 244 135.5 L 280 135.5 L 280 104 L 305 104"
                          bit={wireSnapshot.Eq0}
                        />
                        <path
                          d="M 305 70 L 330 70 A 23 23 0 0 1 330 116 L 305 116 Z"
                          fill={
                            wireSnapshot.MATCH === 1 ? '#ECFDF5' : '#FFFBEB'
                          }
                          stroke={wireColor(wireSnapshot.MATCH)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="328"
                          y="96"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          AND
                        </text>
                        <SvgFriendlyWire
                          d="M 353 93 L 385 93"
                          bit={wireSnapshot.MATCH}
                        />
                        <SvgBitBadge
                          bit={wireSnapshot.MATCH}
                          x={405}
                          y={93}
                          label="M"
                        />
                      </svg>
                    </div>
                    <p className="mt-2 text-xs text-amber-900">
                      <strong>What is happening:</strong> Both XNOR gates check
                      if the bits match, and the AND gate outputs{' '}
                      <strong>MATCH = {wireSnapshot.MATCH}</strong>.
                    </p>
                  </div>

                  {/* Quick Schematic 2: Strike Counter */}
                  <div className="rounded-2xl bg-violet-50/50 border-2 border-violet-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-bold text-violet-950">
                        4. Strike Counter Gates: {strikeInfo.words} (W ={' '}
                        {strikeInfo.bits}) &rarr; W⁺ = {nextStrikeInfo.bits}
                      </h3>
                    </div>
                    <div className="w-full overflow-x-auto bg-white rounded-xl border border-violet-200 p-3">
                      <svg
                        viewBox="0 0 440 185"
                        className="w-full h-auto min-w-[340px] cursor-pointer"
                        onClick={(e) =>
                          handleSvgDiagramGateClick(e, onOpenGateGuide)
                        }
                      >
                        <g className="font-mono text-[11px] font-bold" fill="#0F172A">
                          <text x="8" y="39">
                            Wrong E = {wireSnapshot.wrongPulse}
                          </text>
                          <text x="8" y="85">
                            W0 (LSB) = {wireSnapshot.W0}
                          </text>
                          <text x="8" y="150">
                            W1 (MSB) = {wireSnapshot.W1}
                          </text>
                        </g>
                        <SvgFriendlyWire
                          d="M 125 35 L 185 35"
                          bit={wireSnapshot.wrongPulse}
                        />
                        <SvgFriendlyWire
                          d="M 125 81 L 185 60"
                          bit={wireSnapshot.W0}
                        />
                        <path
                          d="M 185 25 C 205 25, 225 35, 235 48 C 225 61, 205 71, 185 71 Q 197 48 185 25 Z"
                          fill="#F5F3FF"
                          stroke={wireColor(wireSnapshot.W0_next)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="208"
                          y="51"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          XOR
                        </text>
                        <SvgFriendlyWire
                          d="M 235 48 L 340 48"
                          bit={wireSnapshot.W0_next}
                        />
                        <rect
                          x="340"
                          y="26"
                          width="85"
                          height="44"
                          rx="8"
                          fill="#F5F3FF"
                          stroke={wireColor(wireSnapshot.W0)}
                          strokeWidth="2"
                        />
                        <text
                          x="382"
                          y="44"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#4C1D95"
                        >
                          D-FF W0
                        </text>
                        <text
                          x="382"
                          y="60"
                          textAnchor="middle"
                          className="font-mono text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          D={wireSnapshot.W0_next} Q={wireSnapshot.W0}
                        </text>

                        <SvgFriendlyWire
                          d="M 125 146 L 270 146"
                          bit={wireSnapshot.W1}
                        />
                        <path
                          d="M 270 124 C 290 124, 310 134, 320 146 C 310 158, 290 168, 270 168 Q 282 146 270 124 Z"
                          fill="#F5F3FF"
                          stroke={wireColor(wireSnapshot.W1_next)}
                          strokeWidth="2.2"
                        />
                        <text
                          x="295"
                          y="149"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          OR
                        </text>
                        <SvgFriendlyWire
                          d="M 320 146 L 340 146"
                          bit={wireSnapshot.W1_next}
                        />
                        <rect
                          x="340"
                          y="124"
                          width="85"
                          height="44"
                          rx="8"
                          fill="#F5F3FF"
                          stroke={wireColor(wireSnapshot.W1)}
                          strokeWidth="2"
                        />
                        <text
                          x="382"
                          y="142"
                          textAnchor="middle"
                          className="font-sans text-[10px] font-bold"
                          fill="#4C1D95"
                        >
                          D-FF W1
                        </text>
                        <text
                          x="382"
                          y="158"
                          textAnchor="middle"
                          className="font-mono text-[10px] font-bold"
                          fill="#0F172A"
                        >
                          D={wireSnapshot.W1_next} Q={wireSnapshot.W1}
                        </text>
                      </svg>
                    </div>
                    <p className="mt-2 text-xs text-violet-900">
                      <strong>What is happening:</strong> A wrong press (E=1)
                      adds 1 to the 2-bit strike counter [W1 W0].
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          {/* =============================================================== */}
          {/* MODE 2: ZOOMED DETAIL VIEW FOR CLICKED BLOCK                    */}
          {/* =============================================================== */}
          {mode === 'detail' && (
            <BlockDetailView
              blockId={selectedBlock}
              wireSnapshot={wireSnapshot}
              latchedSnapshot={latchedSnapshot}
              secretCode={secretCode}
              isFrozenPreEdge={isFrozenPreEdge}
              onSelectBlock={(id) => setSelectedBlock(id)}
              onBackToOverview={() => setMode('overview')}
              onOpenFullCircuit={() => setMode('full')}
              onOpenGateGuide={onOpenGateGuide}
            />
          )}

          {/* =============================================================== */}
          {/* MODE 3: INTERACTIVE PAN-AND-ZOOM FULL CIRCUIT VIEW              */}
          {/* =============================================================== */}
          {mode === 'full' && (
            <FullCircuitView
              wireSnapshot={wireSnapshot}
              latchedSnapshot={latchedSnapshot}
              secretCode={secretCode}
              isFrozenPreEdge={isFrozenPreEdge}
              onSelectBlock={(id) => {
                setSelectedBlock(id);
                setMode('detail');
              }}
              onBackToOverview={() => setMode('overview')}
              onOpenGateGuide={onOpenGateGuide}
            />
          )}
        </div>
      )}
    </section>
  );
};
