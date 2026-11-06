import React, { useState, useRef } from 'react';
import {
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Move,
  MousePointerClick,
} from 'lucide-react';
import {
  ButtonId,
  BUTTON_CONFIG,
  BUTTON_LIST,
  CircuitWireSnapshot,
} from '../logic/gates';
import {
  BlockId,
  LetterBitsBadge,
  StateWordsBadge,
  StrikeWordsBadge,
  GateGuideDrawer,
  GateGuideTab,
  handleSvgDiagramGateClick,
  SvgFriendlyWire,
  SvgBitBadge,
  SvgSolidLetterNode,
  wireColor,
} from './RealValueBadges';

interface FullCircuitViewProps {
  wireSnapshot: CircuitWireSnapshot;
  latchedSnapshot: CircuitWireSnapshot;
  secretCode: [ButtonId, ButtonId, ButtonId, ButtonId];
  isFrozenPreEdge: boolean;
  onSelectBlock: (id: BlockId) => void;
  onBackToOverview: () => void;
  onOpenGateGuide?: (gate?: GateGuideTab) => void;
}

export const FullCircuitView: React.FC<FullCircuitViewProps> = ({
  wireSnapshot,
  latchedSnapshot,
  secretCode,
  isFrozenPreEdge,
  onSelectBlock,
  onBackToOverview,
  onOpenGateGuide,
}) => {
  const [scale, setScale] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pinchDistRef = useRef<number | null>(null);
  const pinchScaleStartRef = useRef<number>(1);

  const handleZoomIn = () =>
    setScale((s) => Math.min(2.6, +(s + 0.25).toFixed(2)));
  const handleZoomOut = () =>
    setScale((s) => Math.max(0.55, +(s - 0.25).toFixed(2)));
  const handleResetView = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    setScale((s) => Math.min(2.6, Math.max(0.55, +(s + delta).toFixed(2))));
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    panStartRef.current = { ...pan };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: panStartRef.current.x + dx,
      y: panStartRef.current.y + dy,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
      panStartRef.current = { ...pan };
    } else if (e.touches.length === 2) {
      setIsDragging(false);
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchDistRef.current = Math.hypot(dx, dy);
      pinchScaleStartRef.current = scale;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1 && isDragging) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      setPan({
        x: panStartRef.current.x + dx,
        y: panStartRef.current.y + dy,
      });
    } else if (e.touches.length === 2 && pinchDistRef.current !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchDistRef.current;
      const nextScale = Math.min(
        2.6,
        Math.max(0.55, +(pinchScaleStartRef.current * ratio).toFixed(2))
      );
      setScale(nextScale);
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    pinchDistRef.current = null;
  };

  return (
    <div className="mt-4 space-y-4 text-slate-800">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-100/90 border border-slate-200 rounded-2xl p-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onBackToOverview}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-sm font-semibold text-slate-800 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back to blocks</span>
          </button>

          {isFrozenPreEdge && (
            <span className="text-xs font-bold text-amber-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-full whitespace-nowrap shrink-0">
              Holding press snapshot for 1s
            </span>
          )}
        </div>

        {/* Live Telemetry Summary */}
        <div className="flex items-center gap-2 flex-wrap">
          <LetterBitsBadge
            b1={wireSnapshot.I1}
            b0={wireSnapshot.I0}
            varName="I1 I0"
            prefix="Pressed:"
            isNone={wireSnapshot.K === 0}
            compact
          />
          <LetterBitsBadge
            b1={wireSnapshot.E1}
            b0={wireSnapshot.E0}
            varName="E1 E0"
            prefix="Expected:"
            compact
          />
          <StateWordsBadge
            q2={wireSnapshot.Q2}
            q1={wireSnapshot.Q1}
            q0={wireSnapshot.Q0}
          />
          <StrikeWordsBadge w1={wireSnapshot.W1} w0={wireSnapshot.W0} />
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs font-bold text-slate-700 min-w-[46px] text-center whitespace-nowrap">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Legend & Gate Guide */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
            <span className="w-5 h-1.5 rounded-full bg-emerald-500 inline-block" />
            <span>Wire ON = 1 (Solid Emerald)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
            <span className="w-5 h-0.5 border-t-2 border-dashed border-[#94A3B8] inline-block" />
            <span>Wire OFF = 0 (Dashed Grey)</span>
          </span>
          <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
            <MousePointerClick className="w-4 h-4 text-sky-600" />
            <span>Click any coloured block zone to zoom into its gates &amp; truth table</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Move className="w-3.5 h-3.5" />
          <span>Drag / Pinch / Wheel to Pan &amp; Zoom</span>
        </div>
      </div>

      <GateGuideDrawer onOpenGateGuide={onOpenGateGuide} />

      {/* Light Warm Interactive Pan & Zoom SVG Viewport */}
      <div
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative w-full h-[500px] sm:h-[560px] rounded-3xl bg-white border-2 border-slate-200 overflow-hidden select-none touch-none shadow-inner ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: 'center center',
          }}
          className="w-full h-full flex items-center justify-center transition-transform duration-75"
        >
          <svg
            viewBox="0 0 1320 620"
            className="w-full h-full max-w-none"
            role="img"
            aria-label="Full SafeLock digital logic circuit schematic connecting all 5 blocks"
            onClickCapture={(e) =>
              handleSvgDiagramGateClick(e, onOpenGateGuide)
            }
          >
            {/* ============================================================= */}
            {/* STAGE 1 ZONE: BUTTONS (Teal #14B8A6)                          */}
            {/* ============================================================= */}
            <g
              onClick={() => onSelectBlock('buttons')}
              className="cursor-pointer"
            >
              <rect
                x="15"
                y="20"
                width="190"
                height="560"
                rx="18"
                fill="#F0FDFA"
                stroke="#14B8A6"
                strokeWidth="2.5"
              />
              <rect
                x="15"
                y="20"
                width="190"
                height="38"
                rx="14"
                fill="#CCFBF1"
              />
              <text
                x="110"
                y="44"
                textAnchor="middle"
                className="font-sans text-[12px] font-bold"
                fill="#0F766E"
              >
                1. BUTTONS (Where you press)
              </text>

              {BUTTON_LIST.map((btn, i) => {
                const cfg = BUTTON_CONFIG[btn];
                const val = wireSnapshot[btn];
                const y = 105 + i * 75;
                return (
                  <g key={btn}>
                    <rect
                      x="28"
                      y={y - 20}
                      width="118"
                      height="40"
                      rx="12"
                      fill="#FFFFFF"
                      stroke={cfg.hex}
                      strokeWidth={val === 1 ? '2.5' : '1.5'}
                    />
                    <SvgSolidLetterNode cx={46} cy={y} btn={btn} r={11} />
                    <text
                      x="64"
                      y={y + 4}
                      className="font-sans text-[11px] font-bold"
                      fill="#0F172A"
                    >
                      ({cfg.bits[0]}
                      {cfg.bits[1]}) [{btn}]
                    </text>
                    <SvgFriendlyWire
                      d={`M 146 ${y} L 235 ${y}`}
                      bit={val}
                    />
                    <SvgBitBadge x={182} y={y} bit={val} label={btn} />
                  </g>
                );
              })}
            </g>

            {/* ============================================================= */}
            {/* STAGE 2 ZONE: ENCODER + K (Sky Blue #0EA5E9)                  */}
            {/* ============================================================= */}
            <g
              onClick={() => onSelectBlock('encoder')}
              className="cursor-pointer"
            >
              <rect
                x="220"
                y="20"
                width="205"
                height="560"
                rx="18"
                fill="#F0F9FF"
                stroke="#0EA5E9"
                strokeWidth="2.5"
              />
              <rect
                x="220"
                y="20"
                width="205"
                height="38"
                rx="14"
                fill="#E0F2FE"
              />
              <text
                x="322"
                y="44"
                textAnchor="middle"
                className="font-sans text-[12px] font-bold"
                fill="#0369A1"
              >
                2. ENCODER (Letters &rarr; Bits)
              </text>

              {/* I1 = OR(C, D) */}
              <SvgFriendlyWire
                d="M 235 255 L 265 255 L 265 135 L 295 135"
                bit={wireSnapshot.C}
              />
              <SvgFriendlyWire
                d="M 235 330 L 275 330 L 275 155 L 295 155"
                bit={wireSnapshot.D}
              />
              <path
                d="M 290 122 C 312 122, 335 132, 348 145 C 335 158, 312 168, 290 168 Q 304 145 290 122 Z"
                fill="#E0F2FE"
                stroke={wireColor(wireSnapshot.I1)}
                strokeWidth="2.2"
              />
              <text
                x="318"
                y="149"
                textAnchor="middle"
                className="font-sans text-[9px] font-bold"
                fill="#0369A1"
              >
                OR(C,D)
              </text>

              {/* I0 = OR(B, D) */}
              <SvgFriendlyWire
                d="M 235 180 L 280 180 L 280 220 L 295 220"
                bit={wireSnapshot.B}
              />
              <SvgFriendlyWire
                d="M 275 330 L 275 240 L 295 240"
                bit={wireSnapshot.D}
              />
              <path
                d="M 290 207 C 312 207, 335 217, 348 230 C 335 243, 312 253, 290 253 Q 304 230 290 207 Z"
                fill="#E0F2FE"
                stroke={wireColor(wireSnapshot.I0)}
                strokeWidth="2.2"
              />
              <text
                x="318"
                y="234"
                textAnchor="middle"
                className="font-sans text-[9px] font-bold"
                fill="#0369A1"
              >
                OR(B,D)
              </text>

              {/* K = OR(A, B, C, D) */}
              <SvgFriendlyWire
                d="M 235 105 L 250 105 L 250 475 L 295 475"
                bit={wireSnapshot.A}
              />
              <SvgFriendlyWire
                d="M 275 330 L 275 495 L 295 495"
                bit={wireSnapshot.K}
              />
              <path
                d="M 290 462 C 312 462, 335 472, 348 485 C 335 498, 312 508, 290 508 Q 304 485 290 462 Z"
                fill="#CCFBF1"
                stroke={wireColor(wireSnapshot.K)}
                strokeWidth="2.2"
              />
              <text
                x="318"
                y="489"
                textAnchor="middle"
                className="font-sans text-[9px] font-bold"
                fill="#0F766E"
              >
                K=OR
              </text>

              <SvgFriendlyWire d="M 348 485 L 960 485" bit={wireSnapshot.K} />
              <SvgBitBadge
                x={388}
                y={485}
                bit={wireSnapshot.K}
                label="K(CLK)"
                width={62}
              />
            </g>

            {/* ============================================================= */}
            {/* STAGE 3 ZONE: COMPARATOR & MUX (Amber #F59E0B)                */}
            {/* ============================================================= */}
            <g
              onClick={() => onSelectBlock('comparator')}
              className="cursor-pointer"
            >
              <rect
                x="440"
                y="20"
                width="325"
                height="560"
                rx="18"
                fill="#FFFBEB"
                stroke="#F59E0B"
                strokeWidth="2.5"
              />
              <rect
                x="440"
                y="20"
                width="325"
                height="38"
                rx="14"
                fill="#FEF3C7"
              />
              <text
                x="602"
                y="44"
                textAnchor="middle"
                className="font-sans text-[12px] font-bold"
                fill="#92400E"
              >
                3. COMPARATOR &amp; MUX (Checks match)
              </text>

              <SvgFriendlyWire d="M 348 145 L 620 145" bit={wireSnapshot.I1} />
              <SvgBitBadge
                x={388}
                y={145}
                bit={wireSnapshot.I1}
                label={`I1(${wireSnapshot.pressedButton ?? 'A'})`}
                width={64}
              />

              <SvgFriendlyWire d="M 348 230 L 620 230" bit={wireSnapshot.I0} />
              <SvgBitBadge
                x={388}
                y={230}
                bit={wireSnapshot.I0}
                label={`I0(${wireSnapshot.pressedButton ?? 'A'})`}
                width={64}
              />

              {/* Decoder + Passcode Box */}
              <rect
                x="455"
                y="280"
                width="165"
                height="185"
                rx="12"
                fill="#FFFFFF"
                stroke="#F59E0B"
                strokeWidth="1.8"
              />
              <text
                x="537"
                y="298"
                textAnchor="middle"
                className="font-sans text-[10px] font-bold"
                fill="#92400E"
              >
                4:1 MUX (Decoder + AND-OR)
              </text>
              <text
                x="537"
                y="313"
                textAnchor="middle"
                className="font-mono text-[9px] font-semibold"
                fill="#475569"
              >
                Select: Q1={wireSnapshot.Q1}, Q0={wireSnapshot.Q0}
              </text>

              {([0, 1, 2, 3] as const).map((idx) => {
                const btn = secretCode[idx];
                const cfg = BUTTON_CONFIG[btn];
                const dBit =
                  idx === 0
                    ? wireSnapshot.D0
                    : idx === 1
                    ? wireSnapshot.D1
                    : idx === 2
                    ? wireSnapshot.D2
                    : wireSnapshot.D3;
                const ry = 332 + idx * 32;
                return (
                  <g key={idx}>
                    <rect
                      x="465"
                      y={ry - 11}
                      width="145"
                      height="24"
                      rx="6"
                      fill={dBit === 1 ? '#FEF3C7' : '#F8FAFC'}
                      stroke={dBit === 1 ? '#F59E0B' : '#CBD5E1'}
                      strokeWidth={dBit === 1 ? '2' : '1'}
                    />
                    <SvgSolidLetterNode cx={480} cy={ry + 1} btn={btn} r={8} />
                    <text
                      x="544"
                      y={ry + 4}
                      textAnchor="middle"
                      className="font-mono text-[9px] font-bold"
                      fill="#0F172A"
                    >
                      D{idx}={dBit} &rarr; ({cfg.bits[0]}
                      {cfg.bits[1]}) [S{idx}]
                    </text>
                  </g>
                );
              })}

              <SvgFriendlyWire
                d="M 565 280 L 565 170 L 620 170"
                bit={wireSnapshot.E1}
              />
              <SvgBitBadge
                x={565}
                y={225}
                bit={wireSnapshot.E1}
                label={`E1(${wireSnapshot.expectedButton})`}
                width={64}
              />

              <SvgFriendlyWire
                d="M 595 280 L 595 255 L 620 255"
                bit={wireSnapshot.E0}
              />

              {/* Top XNOR */}
              <path
                d="M 620 135 C 640 135, 658 145, 668 157.5 C 658 170, 640 180, 620 180 Q 632 157.5 620 135 Z"
                fill="#CCFBF1"
                stroke={wireColor(wireSnapshot.Eq1)}
                strokeWidth="2"
              />
              <circle
                cx="673"
                cy="157.5"
                r="4"
                fill="#CCFBF1"
                stroke={wireColor(wireSnapshot.Eq1)}
                strokeWidth="2"
              />
              <text
                x="642"
                y="161"
                textAnchor="middle"
                className="font-sans text-[8px] font-bold"
                fill="#0F766E"
              >
                XNOR
              </text>

              {/* Bottom XNOR */}
              <path
                d="M 620 220 C 640 220, 658 230, 668 242.5 C 658 255, 640 265, 620 265 Q 632 242.5 620 220 Z"
                fill="#CCFBF1"
                stroke={wireColor(wireSnapshot.Eq0)}
                strokeWidth="2"
              />
              <circle
                cx="673"
                cy="242.5"
                r="4"
                fill="#CCFBF1"
                stroke={wireColor(wireSnapshot.Eq0)}
                strokeWidth="2"
              />
              <text
                x="642"
                y="246"
                textAnchor="middle"
                className="font-sans text-[8px] font-bold"
                fill="#0F766E"
              >
                XNOR
              </text>

              <SvgFriendlyWire
                d="M 678 157.5 L 695 157.5 L 695 190 L 708 190"
                bit={wireSnapshot.Eq1}
              />
              <SvgFriendlyWire
                d="M 678 242.5 L 695 242.5 L 695 210 L 708 210"
                bit={wireSnapshot.Eq0}
              />
              <path
                d="M 708 180 L 732 180 A 20 20 0 0 1 732 220 L 708 220 Z"
                fill="#FEF3C7"
                stroke={wireColor(wireSnapshot.MATCH)}
                strokeWidth="2"
              />
              <text
                x="728"
                y="204"
                textAnchor="middle"
                className="font-sans text-[9px] font-bold"
                fill="#92400E"
              >
                AND
              </text>

              <SvgFriendlyWire
                d="M 752 200 L 800 200"
                bit={wireSnapshot.MATCH}
              />
              <SvgBitBadge
                x={776}
                y={175}
                bit={wireSnapshot.MATCH}
                label="M"
              />
            </g>

            {/* ============================================================= */}
            {/* STAGE 4 ZONE: MEMORY (Violet #8B5CF6)                         */}
            {/* ============================================================= */}
            <g
              onClick={() => onSelectBlock('memory')}
              className="cursor-pointer"
            >
              <rect
                x="780"
                y="20"
                width="295"
                height="560"
                rx="18"
                fill="#F5F3FF"
                stroke="#8B5CF6"
                strokeWidth="2.5"
              />
              <rect
                x="780"
                y="20"
                width="295"
                height="38"
                rx="14"
                fill="#EDE9FE"
              />
              <text
                x="927"
                y="44"
                textAnchor="middle"
                className="font-sans text-[12px] font-bold"
                fill="#5B21B6"
              >
                4. MEMORY (Remembers progress)
              </text>

              <rect
                x="795"
                y="85"
                width="130"
                height="355"
                rx="12"
                fill="#FFFFFF"
                stroke="#8B5CF6"
                strokeWidth="1.8"
              />
              <text
                x="860"
                y="108"
                textAnchor="middle"
                className="font-sans text-[10px] font-bold"
                fill="#5B21B6"
              >
                Next-State Gates
              </text>
              <text
                x="860"
                y="128"
                textAnchor="middle"
                className="font-mono text-[9px] font-bold"
                fill="#065F46"
              >
                ACT = {wireSnapshot.ACT}
              </text>
              <text
                x="860"
                y="146"
                textAnchor="middle"
                className="font-mono text-[9px] font-bold"
                fill="#92400E"
              >
                L2 = {wireSnapshot.L2}
              </text>
              <text
                x="860"
                y="164"
                textAnchor="middle"
                className="font-mono text-[9px] font-bold"
                fill="#9F1239"
              >
                Wrong E = {wireSnapshot.wrongPulse}
              </text>
              <text
                x="860"
                y="200"
                textAnchor="middle"
                className="font-mono text-[9px] font-semibold"
                fill="#334155"
              >
                Q⁺ = {wireSnapshot.Q2_next}
                {wireSnapshot.Q1_next}
                {wireSnapshot.Q0_next}
              </text>
              <text
                x="860"
                y="220"
                textAnchor="middle"
                className="font-mono text-[9px] font-semibold"
                fill="#334155"
              >
                W⁺ = {wireSnapshot.W1_next}
                {wireSnapshot.W0_next}
              </text>

              {[
                {
                  label: 'D-FF Q2',
                  y: 110,
                  d: wireSnapshot.Q2_next,
                  q: wireSnapshot.Q2,
                  newQ: latchedSnapshot.Q2,
                },
                {
                  label: 'D-FF Q1',
                  y: 180,
                  d: wireSnapshot.Q1_next,
                  q: wireSnapshot.Q1,
                  newQ: latchedSnapshot.Q1,
                },
                {
                  label: 'D-FF Q0',
                  y: 250,
                  d: wireSnapshot.Q0_next,
                  q: wireSnapshot.Q0,
                  newQ: latchedSnapshot.Q0,
                },
                {
                  label: 'D-FF W1',
                  y: 330,
                  d: wireSnapshot.W1_next,
                  q: wireSnapshot.W1,
                  newQ: latchedSnapshot.W1,
                },
                {
                  label: 'D-FF W0',
                  y: 400,
                  d: wireSnapshot.W0_next,
                  q: wireSnapshot.W0,
                  newQ: latchedSnapshot.W0,
                },
              ].map((ff, idx) => (
                <g key={idx}>
                  <SvgFriendlyWire
                    d={`M 925 ${ff.y} L 955 ${ff.y}`}
                    bit={ff.d}
                  />
                  <rect
                    x="955"
                    y={ff.y - 24}
                    width="105"
                    height="48"
                    rx="9"
                    fill="#FFFFFF"
                    stroke={ff.q === 1 ? '#10B981' : '#8B5CF6'}
                    strokeWidth="2"
                  />
                  <text
                    x="1007"
                    y={ff.y - 6}
                    textAnchor="middle"
                    className="font-sans text-[10px] font-bold"
                    fill="#4C1D95"
                  >
                    {ff.label}
                  </text>
                  <text
                    x="1007"
                    y={ff.y + 12}
                    textAnchor="middle"
                    className="font-mono text-[9px] font-bold"
                    fill="#065F46"
                  >
                    D={ff.d} Q={ff.q}&rarr;{ff.newQ}
                  </text>
                </g>
              ))}

              {/* Feedback Bus */}
              <SvgFriendlyWire
                d="M 1007 274 L 1007 535 L 537 535 L 537 465"
                bit={wireSnapshot.Q1 === 1 || wireSnapshot.Q0 === 1 ? 1 : 0}
              />
              <text
                x="760"
                y="554"
                textAnchor="middle"
                className="font-sans text-[11px] font-bold"
                fill="#475569"
              >
                Feedback Wire: Current Step Q1={wireSnapshot.Q1}, Q0=
                {wireSnapshot.Q0} &rarr; MUX Selector
              </text>
            </g>

            {/* ============================================================= */}
            {/* STAGE 5 ZONE: LOCK / ALARM (Pink #EC4899)                     */}
            {/* ============================================================= */}
            <g
              onClick={() => onSelectBlock('output')}
              className="cursor-pointer"
            >
              <rect
                x="1090"
                y="20"
                width="215"
                height="560"
                rx="18"
                fill="#FDF2F8"
                stroke="#EC4899"
                strokeWidth="2.5"
              />
              <rect
                x="1090"
                y="20"
                width="215"
                height="38"
                rx="14"
                fill="#FCE7F3"
              />
              <text
                x="1197"
                y="44"
                textAnchor="middle"
                className="font-sans text-[12px] font-bold"
                fill="#9D174D"
              >
                5. LOCK / ALARM (Shows result)
              </text>

              {/* Unlock Decode AND Gate */}
              <SvgFriendlyWire
                d="M 1060 110 L 1125 110"
                bit={wireSnapshot.Q2}
              />
              <path
                d="M 1125 95 L 1160 95 A 18 18 0 0 1 1160 131 L 1125 131 Z"
                fill="#FEF3C7"
                stroke={wireColor(wireSnapshot.UNLOCK)}
                strokeWidth="2"
              />
              <text
                x="1148"
                y="116"
                textAnchor="middle"
                className="font-sans text-[8px] font-bold"
                fill="#92400E"
              >
                AND
              </text>
              <SvgBitBadge
                x={1240}
                y={113}
                bit={wireSnapshot.UNLOCK}
                label="UNLOCK"
                width={82}
              />

              {/* Alarm Decode AND Gate */}
              <SvgFriendlyWire
                d="M 1060 250 L 1125 250"
                bit={wireSnapshot.Q0}
              />
              <path
                d="M 1125 232 L 1160 232 A 18 18 0 0 1 1160 268 L 1125 268 Z"
                fill="#FEF3C7"
                stroke={wireColor(wireSnapshot.LOCKOUT)}
                strokeWidth="2"
              />
              <text
                x="1148"
                y="253"
                textAnchor="middle"
                className="font-sans text-[8px] font-bold"
                fill="#92400E"
              >
                AND
              </text>
              <SvgBitBadge
                x={1240}
                y={250}
                bit={wireSnapshot.LOCKOUT}
                label="ALARM"
                width={82}
              />

              {/* 3 Strike Shield Decode Outputs */}
              <SvgFriendlyWire
                d="M 1060 330 L 1190 330"
                bit={wireSnapshot.strike1Led}
              />
              <SvgBitBadge
                x={1235}
                y={330}
                bit={wireSnapshot.strike1Led}
                label="Shield 1"
                width={88}
              />

              <SvgFriendlyWire
                d="M 1060 365 L 1190 365"
                bit={wireSnapshot.strike2Led}
              />
              <SvgBitBadge
                x={1235}
                y={365}
                bit={wireSnapshot.strike2Led}
                label="Shield 2"
                width={88}
              />

              <SvgFriendlyWire
                d="M 1060 400 L 1190 400"
                bit={wireSnapshot.strike3Led}
              />
              <SvgBitBadge
                x={1235}
                y={400}
                bit={wireSnapshot.strike3Led}
                label="Shield 3"
                width={88}
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
