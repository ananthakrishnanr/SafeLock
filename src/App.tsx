/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Lock,
  LockOpen,
  Shield,
  ShieldAlert,
  Settings,
  Volume2,
  VolumeX,
  RotateCcw,
  KeyRound,
  CheckCircle2,
  XCircle,
  FlaskConical,
  Footprints,
} from 'lucide-react';
import {
  SafeLockCircuit,
  ButtonId,
  BUTTON_CONFIG,
  BUTTON_LIST,
  DEFAULT_SECRET_CODE,
  CircuitWireSnapshot,
  decodeStateName,
  runSelfTests,
  SelfTestResult,
} from './logic/gates';
import { soundEngine } from './utils/sound';
import { ConfettiBurst } from './components/ConfettiBurst';
import { SecretCodeModal } from './components/SecretCodeModal';
import { HowItWorks } from './components/HowItWorks';
import { WalkthroughStepper } from './components/WalkthroughStepper';
import { BlockId, GateGuideTab } from './components/RealValueBadges';
import { GateGuideModal } from './components/GateGuideModal';

interface ActiveWalkthroughState {
  stagedButton: ButtonId;
  preClockSnapshot: CircuitWireSnapshot;
  postClockSnapshot: CircuitWireSnapshot | null;
  step: number;
  hasCommitted: boolean;
}

export default function App() {
  // Persistent reference to the gate-level digital circuit
  const circuitRef = useRef<SafeLockCircuit>(
    new SafeLockCircuit(DEFAULT_SECRET_CODE)
  );

  // Main UI state (updated immediately at t = 0 on every clock edge)
  const [mainSnapshot, setMainSnapshot] = useState<CircuitWireSnapshot>(() =>
    circuitRef.current.evaluateCombinational(0, 0, 0, 0)
  );
  const [secretCode, setSecretCode] = useState<
    [ButtonId, ButtonId, ButtonId, ButtonId]
  >(() => circuitRef.current.getSecretCode());

  // Diagram wire display state (frozen for 1 second showing pre-clock-edge values on normal press)
  const [diagramSnapshot, setDiagramSnapshot] = useState<CircuitWireSnapshot>(
    () => circuitRef.current.evaluateCombinational(0, 0, 0, 0)
  );
  const [isDiagramFrozen, setIsDiagramFrozen] = useState(false);
  const freezeTimerRef = useRef<number | null>(null);

  // Plain-English status line feedback
  const [statusMessage, setStatusMessage] = useState<string>(
    'Waiting for digit 1'
  );
  const [lastWrongShakeKey, setLastWrongShakeKey] = useState<number>(0);

  // Audio mute state
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Settings Modal state
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // "Walk me through it" step-by-step mode state (off by default)
  const [walkthroughMode, setWalkthroughMode] = useState<boolean>(false);
  const [activeWalkthrough, setActiveWalkthrough] =
    useState<ActiveWalkthroughState | null>(null);
  const [predictFirstEnabled, setPredictFirstEnabled] =
    useState<boolean>(false);
  const [predictionStats, setPredictionStats] = useState<{
    correct: number;
    total: number;
  }>({ correct: 0, total: 0 });

  // Self-test results in footer
  const [selfTestResults, setSelfTestResults] = useState<
    SelfTestResult[] | null
  >(null);

  // Full Gate Guide Modal state + block jump request for How It Works
  const [gateGuideModal, setGateGuideModal] = useState<{
    isOpen: boolean;
    gate: GateGuideTab;
  }>({
    isOpen: false,
    gate: 'NOT',
  });
  const [jumpToBlockRequest, setJumpToBlockRequest] = useState<{
    blockId: BlockId;
    seq: number;
  } | null>(null);

  const handleOpenGateGuide = useCallback((gate: GateGuideTab = 'NOT') => {
    setGateGuideModal({ isOpen: true, gate });
  }, []);

  const handleCloseGateGuide = useCallback(() => {
    setGateGuideModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleJumpToBlockFromGateGuide = useCallback((blockId: BlockId) => {
    setJumpToBlockRequest((prev) => ({
      blockId,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  // Cleanup timers and alarm on unmount
  useEffect(() => {
    return () => {
      if (freezeTimerRef.current !== null) {
        window.clearTimeout(freezeTimerRef.current);
      }
      soundEngine.stopAlarm();
    };
  }, []);

  const clearFreezeTimer = useCallback(() => {
    if (freezeTimerRef.current !== null) {
      window.clearTimeout(freezeTimerRef.current);
      freezeTimerRef.current = null;
    }
  }, []);

  // Shared single-shot clock commit function used by both normal presses and Walkthrough Step 7
  const commitPressToCircuit = useCallback(
    (
      btn: ButtonId,
      options?: { startDiagramFreezeTimer?: boolean }
    ): {
      preClockSnapshot: CircuitWireSnapshot;
      postClockSnapshot: CircuitWireSnapshot;
    } => {
      const circuit = circuitRef.current;
      const { preClockSnapshot, postClockSnapshot } = circuit.pressButton(btn);

      // 1. Update Main UI immediately
      setMainSnapshot(postClockSnapshot);

      // 2. In normal mode, freeze Diagram & Wire Display on pre-clock-edge values for 1 second.
      // In walkthrough mode, do NOT start the 1-second freeze timer (walkthrough uses its own snapshots).
      clearFreezeTimer();
      if (options?.startDiagramFreezeTimer !== false) {
        setDiagramSnapshot(preClockSnapshot);
        setIsDiagramFrozen(true);
        freezeTimerRef.current = window.setTimeout(() => {
          setDiagramSnapshot(
            circuitRef.current.evaluateCombinational(0, 0, 0, 0)
          );
          setIsDiagramFrozen(false);
          freezeTimerRef.current = null;
        }, 1000);
      } else {
        setDiagramSnapshot(postClockSnapshot);
        setIsDiagramFrozen(false);
      }

      // 3. Determine plain-English status message & sound feedback from latched state
      const prevState = decodeStateName(
        preClockSnapshot.Q2,
        preClockSnapshot.Q1,
        preClockSnapshot.Q0
      );
      const nextState = decodeStateName(
        postClockSnapshot.Q2,
        postClockSnapshot.Q1,
        postClockSnapshot.Q0
      );
      const strikes = postClockSnapshot.W1 * 2 + postClockSnapshot.W0;

      if (prevState === 'LOCKOUT') {
        setStatusMessage('LOCKED OUT. Admin needed.');
      } else if (prevState === 'UNLOCK') {
        setStatusMessage('ACCESS GRANTED');
      } else if (nextState === 'UNLOCK') {
        setStatusMessage('ACCESS GRANTED');
        soundEngine.playUnlockChime();
      } else if (nextState === 'LOCKOUT') {
        setStatusMessage('LOCKED OUT. Admin needed.');
        setLastWrongShakeKey((k) => k + 1);
        soundEngine.startAlarm();
      } else if (preClockSnapshot.MATCH === 1) {
        const progress = postClockSnapshot.Q1 * 2 + postClockSnapshot.Q0;
        setStatusMessage(`Great, ${progress} of 4 correct`);
        soundEngine.playButtonTone(btn, true);
      } else {
        setStatusMessage(`Wrong! Strike ${strikes} of 3`);
        setLastWrongShakeKey((k) => k + 1);
        soundEngine.playButtonTone(btn, false);
      }

      return { preClockSnapshot, postClockSnapshot };
    },
    [clearFreezeTimer]
  );

  // Handle pressing one of the 4 big colour buttons (A, B, C, D)
  const handleButtonPress = (btn: ButtonId) => {
    // While a walkthrough is open, keypad presses are disabled so presses cannot overlap
    if (activeWalkthrough !== null) return;

    if (!walkthroughMode) {
      // Normal mode: immediate t=0 latch + 1-second pre-edge freeze
      commitPressToCircuit(btn, { startDiagramFreezeTimer: true });
      return;
    }

    // Walkthrough mode ON: stage the press with read-only evaluateCombinational()
    clearFreezeTimer();
    setIsDiagramFrozen(false);
    const A = btn === 'A' ? 1 : 0;
    const B = btn === 'B' ? 1 : 0;
    const C = btn === 'C' ? 1 : 0;
    const D = btn === 'D' ? 1 : 0;
    const stagedPreSnapshot = circuitRef.current.evaluateCombinational(
      A,
      B,
      C,
      D
    );

    setActiveWalkthrough({
      stagedButton: btn,
      preClockSnapshot: stagedPreSnapshot,
      postClockSnapshot: null,
      step: 1,
      hasCommitted: false,
    });
  };

  // Handle stepping inside the Walkthrough
  const handleWalkthroughStepChange = useCallback(
    (nextStep: number) => {
      setActiveWalkthrough((prev) => {
        if (!prev) return null;
        const clampedStep = Math.max(1, Math.min(8, nextStep));

        // If reaching Step 7 or 8 for the first time, commit the press through the real clock function
        if (clampedStep >= 7 && !prev.hasCommitted) {
          const { postClockSnapshot } = commitPressToCircuit(
            prev.stagedButton,
            { startDiagramFreezeTimer: false }
          );
          return {
            ...prev,
            step: clampedStep,
            hasCommitted: true,
            postClockSnapshot,
          };
        }

        return {
          ...prev,
          step: clampedStep,
        };
      });
    },
    [commitPressToCircuit]
  );

  // Handle "Skip to end" inside the Walkthrough (commits if not yet committed and jumps to Step 8)
  const handleWalkthroughSkipToEnd = useCallback(() => {
    handleWalkthroughStepChange(8);
  }, [handleWalkthroughStepChange]);

  // Handle closing the Walkthrough (if uncommitted before Step 7, the staged press is cancelled)
  const handleCloseWalkthrough = useCallback(() => {
    setActiveWalkthrough(null);
    const resting = circuitRef.current.evaluateCombinational(0, 0, 0, 0);
    setDiagramSnapshot(resting);
    setIsDiagramFrozen(false);
  }, []);

  // Handle toggling "Walk me through it" ON / OFF
  const handleToggleWalkthroughMode = (enabled: boolean) => {
    setWalkthroughMode(enabled);
    if (!enabled && activeWalkthrough !== null) {
      // Turning the toggle OFF closes the walkthrough the same way as Close
      handleCloseWalkthrough();
    }
  };

  // Handle Admin Reset (Asynchronous CLEAR on all 5 flip-flops; also closes any open walkthrough)
  const handleAdminReset = () => {
    clearFreezeTimer();
    soundEngine.stopAlarm();
    const fresh = circuitRef.current.adminReset();
    setActiveWalkthrough(null);
    setMainSnapshot(fresh);
    setDiagramSnapshot(fresh);
    setIsDiagramFrozen(false);
    setStatusMessage('Waiting for digit 1');
  };

  // Handle Lock Again (Enabled ONLY when state is UNLOCK: Q2=1, Q0=0, and no walkthrough is open)
  const handleLockAgain = () => {
    if (activeWalkthrough !== null) return;
    const result = circuitRef.current.lockAgain();
    if (!result.executed) return;
    clearFreezeTimer();
    soundEngine.stopAlarm();
    setMainSnapshot(result.snapshot);
    setDiagramSnapshot(result.snapshot);
    setIsDiagramFrozen(false);
    setStatusMessage('Waiting for digit 1');
  };

  // Handle Mute / Unmute Toggle
  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    soundEngine.setMuted(nextMuted);
    if (!nextMuted && mainSnapshot.LOCKOUT === 1) {
      soundEngine.startAlarm();
    }
  };

  // Handle Saving New Secret Code (Blocked in LOCKOUT and while a walkthrough is open)
  const handleSaveSecretCode = (
    newCode: [ButtonId, ButtonId, ButtonId, ButtonId]
  ) => {
    if (activeWalkthrough !== null) return;
    const updated = circuitRef.current.setSecretCode(newCode);
    if (!updated) {
      setIsSettingsOpen(false);
      return;
    }
    clearFreezeTimer();
    soundEngine.stopAlarm();
    const fresh = circuitRef.current.evaluateCombinational(0, 0, 0, 0);
    setSecretCode(circuitRef.current.getSecretCode());
    setMainSnapshot(fresh);
    setDiagramSnapshot(fresh);
    setIsDiagramFrozen(false);
    setStatusMessage('Waiting for digit 1');
    setIsSettingsOpen(false);
    if (selfTestResults !== null) {
      setSelfTestResults(runSelfTests(newCode));
    }
  };

  // Handle Running the 8-Check Self-Test Suite
  const handleRunSelfTest = () => {
    const results = runSelfTests(secretCode);
    setSelfTestResults(results);
  };

  // Derived UI states from the latched flip-flops
  const isUnlocked = mainSnapshot.UNLOCK === 1;
  const isLockout = mainSnapshot.LOCKOUT === 1;
  const isWalkthroughOpen = activeWalkthrough !== null;
  const progressCount = isUnlocked
    ? 4
    : isLockout
    ? 0
    : mainSnapshot.Q1 * 2 + mainSnapshot.Q0;
  const strikeCount = mainSnapshot.W1 * 2 + mainSnapshot.W0;
  const isInProgress = !isUnlocked && !isLockout && progressCount > 0;

  // Determine which snapshot the How It Works panel should display:
  // During a walkthrough: Steps 1-6 show preClockSnapshot; Steps 7-8 show postClockSnapshot.
  const effectiveHowItWorksWireSnapshot = activeWalkthrough
    ? activeWalkthrough.step < 7
      ? activeWalkthrough.preClockSnapshot
      : activeWalkthrough.postClockSnapshot ??
        activeWalkthrough.preClockSnapshot
    : diagramSnapshot;

  const effectiveHowItWorksLatchedSnapshot = activeWalkthrough
    ? activeWalkthrough.step < 7
      ? activeWalkthrough.preClockSnapshot
      : activeWalkthrough.postClockSnapshot ?? mainSnapshot
    : mainSnapshot;

  const effectiveHowItWorksFrozen = activeWalkthrough
    ? activeWalkthrough.step < 7
    : isDiagramFrozen;

  const activeWalkthroughBlockId: BlockId | null = activeWalkthrough
    ? activeWalkthrough.step <= 2
      ? 'buttons'
      : activeWalkthrough.step === 3
      ? 'encoder'
      : activeWalkthrough.step <= 5
      ? 'comparator'
      : activeWalkthrough.step <= 7
      ? 'memory'
      : 'output'
    : null;

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#0B1120] via-[#131C38] to-[#1E1B4B] text-slate-900 flex flex-col justify-between px-4 py-6 sm:py-10 pb-24 sm:pb-10 selection:bg-sky-500 selection:text-white">
      {/* Main Centered Content Area */}
      <main className="w-full flex-1 flex flex-col items-center justify-center">
        {/* Central White-Glass SafeLock Card */}
        <div
          key={lastWrongShakeKey}
          className={`w-full max-w-md rounded-[2rem] bg-white/95 backdrop-blur-xl shadow-[0_24px_60px_rgba(0,0,0,0.45)] border border-white/60 p-6 sm:p-8 relative transition-all ${
            isLockout
              ? 'animate-lock-shake ring-4 ring-rose-500/40'
              : lastWrongShakeKey > 0 && strikeCount > 0 && progressCount === 0
              ? 'animate-once-shake'
              : ''
          }`}
        >
          {/* Card Top Row: Brand Title + Tour, Mute & Gear Controls */}
          <div className="flex items-center justify-between gap-2 mb-4 flex-nowrap">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 shrink-0">
                SafeLock
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Compact "Tour" Toggle Pill */}
              <button
                type="button"
                onClick={() => handleToggleWalkthroughMode(!walkthroughMode)}
                aria-pressed={walkthroughMode}
                aria-label="Step-by-step tour of your next button press"
                title="Step-by-step tour of your next button press"
                className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                  walkthroughMode
                    ? 'bg-sky-100 text-sky-800 border-sky-300 ring-2 ring-sky-400/30 shadow-xs'
                    : 'bg-slate-100 text-slate-600 border-transparent hover:bg-slate-200'
                }`}
              >
                <Footprints
                  className={`w-4 h-4 shrink-0 ${
                    walkthroughMode ? 'text-sky-600' : 'text-slate-500'
                  }`}
                />
                <span className="hidden sm:inline">Tour</span>
              </button>

              {/* Mute Toggle (Always accessible, especially during Lockout alarm) */}
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                title={isMuted ? 'Unmute audio' : 'Mute audio'}
                className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isLockout
                    ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {isMuted ? (
                  <>
                    <VolumeX className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">Sound</span>
                  </>
                )}
              </button>

              {/* Gear Icon to Change Secret Code (Disabled in LOCKOUT and while Walkthrough is open) */}
              <button
                type="button"
                onClick={() => {
                  if (!isLockout && !isWalkthroughOpen) {
                    setIsSettingsOpen(true);
                  }
                }}
                disabled={isLockout || isWalkthroughOpen}
                aria-label="Change secret code"
                title={
                  isLockout
                    ? 'Disabled during Lockout'
                    : isWalkthroughOpen
                    ? 'Finish or close the walkthrough first'
                    : 'Change secret code'
                }
                className={`min-h-[40px] min-w-[40px] p-2 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                  isLockout || isWalkthroughOpen
                    ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 cursor-pointer'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 1. Large Lock Icon with State Glow & Confetti Burst */}
          <div className="relative flex flex-col items-center justify-center my-3">
            {isUnlocked && <ConfettiBurst />}

            <div
              className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ${
                isUnlocked
                  ? 'bg-emerald-500/15 text-emerald-600 shadow-[0_0_40px_rgba(16,185,129,0.45)] ring-2 ring-emerald-500/30'
                  : isLockout
                  ? 'bg-rose-500/15 text-rose-600 shadow-[0_0_45px_rgba(239,68,68,0.55)] ring-2 ring-rose-500/40 animate-pulse'
                  : isInProgress
                  ? 'bg-amber-500/15 text-amber-600 shadow-[0_0_36px_rgba(245,158,11,0.35)] ring-2 ring-amber-500/30'
                  : 'bg-sky-500/15 text-sky-600 shadow-[0_0_36px_rgba(2,132,199,0.32)] ring-2 ring-sky-500/30'
              }`}
            >
              {isUnlocked ? (
                <LockOpen className="w-11 h-11 stroke-[2.2]" />
              ) : (
                <Lock className="w-11 h-11 stroke-[2.2]" />
              )}
            </div>
          </div>

          {/* 2. Plain-English Status Line */}
          <div className="text-center mt-3 mb-5">
            <p
              aria-live="polite"
              className={`text-lg sm:text-xl font-bold tracking-tight transition-colors ${
                isUnlocked
                  ? 'text-emerald-600'
                  : isLockout
                  ? 'text-rose-600'
                  : isInProgress
                  ? 'text-amber-600'
                  : statusMessage.startsWith('Wrong!')
                  ? 'text-rose-600'
                  : 'text-slate-800'
              }`}
            >
              {statusMessage}
            </p>
          </div>

          {/* 3. Progress Dots (4) & 4. Strike Indicators (3 Shields) */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 px-3.5 sm:px-4 py-3 rounded-2xl bg-slate-100/90 border border-slate-200/80 mb-6">
            {/* 4 Progress Dots */}
            <div
              className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
              aria-label={`Progress: ${progressCount} of 4 digits`}
            >
              <span className="text-xs font-medium text-slate-500 mr-0.5 sm:mr-1">
                Progress
              </span>
              {[0, 1, 2, 3].map((dotIdx) => {
                const filled = dotIdx < progressCount;
                return (
                  <span
                    key={dotIdx}
                    className={`w-3.5 h-3.5 rounded-full shrink-0 transition-all duration-200 ${
                      filled
                        ? isUnlocked
                          ? 'bg-emerald-500 scale-110 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
                          : 'bg-amber-500 scale-110 shadow-[0_0_8px_rgba(245,158,11,0.6)]'
                        : 'bg-slate-300'
                    }`}
                  />
                );
              })}
            </div>

            {/* 3 Strike Shields */}
            <div
              className="flex items-center gap-1.5 whitespace-nowrap shrink-0"
              aria-label={`Strikes: ${strikeCount} of 3`}
            >
              <span className="text-xs font-medium text-slate-500 mr-0.5 sm:mr-1">
                Strikes
              </span>
              {[0, 1, 2].map((strikeIdx) => {
                const isStruck = strikeIdx < strikeCount;
                return isStruck ? (
                  <ShieldAlert
                    key={strikeIdx}
                    className="w-4 h-4 text-rose-500 fill-rose-500/20 shrink-0 transition-transform scale-110"
                  />
                ) : (
                  <Shield
                    key={strikeIdx}
                    className="w-4 h-4 text-slate-300 shrink-0 transition-colors"
                  />
                );
              })}
            </div>
          </div>

          {/* 5. Four Big Colourful Round Buttons: A (Teal), B (Sky Blue), C (Amber), D (Violet) */}
          <div className="grid grid-cols-4 gap-3 sm:gap-4 justify-items-center my-4">
            {BUTTON_LIST.map((btnId) => {
              const meta = BUTTON_CONFIG[btnId];
              const isStaged =
                isWalkthroughOpen && activeWalkthrough.stagedButton === btnId;
              return (
                <button
                  key={btnId}
                  type="button"
                  disabled={isWalkthroughOpen}
                  onClick={() => handleButtonPress(btnId)}
                  style={{
                    boxShadow: isWalkthroughOpen
                      ? undefined
                      : `0 10px 22px -4px ${meta.shadowColor}`,
                  }}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full text-white font-bold text-2xl sm:text-3xl flex flex-col items-center justify-center transition-all duration-150 focus:outline-none focus-visible:ring-4 ${
                    meta.bgClass
                  } ${meta.ringClass} select-none ${
                    isWalkthroughOpen
                      ? isStaged
                        ? 'ring-4 ring-offset-2 ring-slate-900 scale-105 cursor-not-allowed'
                        : 'opacity-40 cursor-not-allowed'
                      : `${meta.hoverClass} active:scale-90 hover:scale-105 cursor-pointer`
                  }`}
                >
                  <span>{meta.label}</span>
                  <span className="font-mono text-[10px] font-medium opacity-85 -mt-1">
                    {meta.bits[0]}
                    {meta.bits[1]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Two Small Buttons Below: "Admin Reset" and "Lock Again" */}
          <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleAdminReset}
              className={`min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isLockout
                  ? 'bg-rose-600 text-white hover:bg-rose-700 shadow-md shadow-rose-500/25'
                  : 'bg-slate-200/80 text-slate-700 hover:bg-slate-300/80'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Admin Reset</span>
            </button>

            <button
              type="button"
              onClick={handleLockAgain}
              disabled={!isUnlocked || isWalkthroughOpen}
              className={`min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                isUnlocked && !isWalkthroughOpen
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-500/25 cursor-pointer'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
              <span>Lock Again</span>
            </button>
          </div>
        </div>

        {/* Guided 8-Step Walkthrough Panel (Desktop Card under Lock / Mobile Collapsible Bottom Sheet) */}
        {activeWalkthrough && (
          <WalkthroughStepper
            stagedButton={activeWalkthrough.stagedButton}
            preClockSnapshot={activeWalkthrough.preClockSnapshot}
            postClockSnapshot={activeWalkthrough.postClockSnapshot}
            secretCode={secretCode}
            step={activeWalkthrough.step}
            hasCommitted={activeWalkthrough.hasCommitted}
            predictFirstEnabled={predictFirstEnabled}
            onTogglePredictFirst={setPredictFirstEnabled}
            predictionStats={predictionStats}
            onRecordPrediction={(wasCorrect) =>
              setPredictionStats((prev) => ({
                correct: prev.correct + (wasCorrect ? 1 : 0),
                total: prev.total + 1,
              }))
            }
            onStepChange={handleWalkthroughStepChange}
            onSkipToEnd={handleWalkthroughSkipToEnd}
            onClose={handleCloseWalkthrough}
            onOpenGateGuide={handleOpenGateGuide}
          />
        )}

        {/* Collapsible "How It Works" Section Below the Card */}
        <HowItWorks
          wireSnapshot={effectiveHowItWorksWireSnapshot}
          latchedSnapshot={effectiveHowItWorksLatchedSnapshot}
          secretCode={secretCode}
          isFrozenPreEdge={effectiveHowItWorksFrozen}
          activeWalkthroughBlockId={activeWalkthroughBlockId}
          onOpenGateGuide={handleOpenGateGuide}
          jumpToBlockRequest={jumpToBlockRequest}
        />
      </main>

      {/* Footer with "Run self-test" Link & Results */}
      <footer className="w-full max-w-2xl mx-auto mt-8 pt-4 text-center">
        <button
          type="button"
          onClick={handleRunSelfTest}
          className="min-h-[40px] px-3 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FlaskConical className="w-3.5 h-3.5 shrink-0" />
          <span>Run self-test</span>
        </button>

        {selfTestResults && (
          <div className="mt-4 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 text-left shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-white">
                Gate-Level Hardware Self-Test (9 Checks)
              </span>
              <span className="font-mono text-xs text-emerald-400 font-semibold whitespace-nowrap shrink-0">
                {selfTestResults.filter((r) => r.passed).length}/
                {selfTestResults.length} Passed
              </span>
            </div>
            <ul className="divide-y divide-slate-800/60">
              {selfTestResults.map((test) => (
                <li
                  key={test.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 py-1.5 text-xs text-slate-200"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {test.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                    <span className="min-w-0">{test.name}</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 pl-6 sm:pl-0 sm:shrink-0">
                    {test.detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </footer>

      {/* Secret Code Customization Modal */}
      {isSettingsOpen && !isLockout && !isWalkthroughOpen && (
        <SecretCodeModal
          currentCode={secretCode}
          onSave={handleSaveSecretCode}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {/* Full Interactive Gate Guide Modal */}
      <GateGuideModal
        isOpen={gateGuideModal.isOpen}
        initialGate={gateGuideModal.gate}
        onClose={handleCloseGateGuide}
        onJumpToBlock={handleJumpToBlockFromGateGuide}
      />
    </div>
  );
}
