import { verifyGateGuideLogic } from './guideGates';

export type Bit = 0 | 1;
export type ButtonId = 'A' | 'B' | 'C' | 'D';

export interface ButtonMeta {
  id: ButtonId;
  bits: [Bit, Bit];
  label: string;
  colorName: string;
  hex: string;
  bgClass: string;
  hoverClass: string;
  ringClass: string;
  shadowColor: string;
}

export const BUTTON_CONFIG: Record<ButtonId, ButtonMeta> = {
  A: {
    id: 'A',
    bits: [0, 0],
    label: 'A',
    colorName: 'Teal',
    hex: '#14B8A6',
    bgClass: 'bg-[#14B8A6]',
    hoverClass: 'hover:bg-[#0D9488]',
    ringClass: 'focus-visible:ring-[#14B8A6]',
    shadowColor: 'rgba(20, 184, 166, 0.45)',
  },
  B: {
    id: 'B',
    bits: [0, 1],
    label: 'B',
    colorName: 'Sky Blue',
    hex: '#0EA5E9',
    bgClass: 'bg-[#0EA5E9]',
    hoverClass: 'hover:bg-[#0284C7]',
    ringClass: 'focus-visible:ring-[#0EA5E9]',
    shadowColor: 'rgba(14, 165, 233, 0.45)',
  },
  C: {
    id: 'C',
    bits: [1, 0],
    label: 'C',
    colorName: 'Amber',
    hex: '#F59E0B',
    bgClass: 'bg-[#F59E0B]',
    hoverClass: 'hover:bg-[#D97706]',
    ringClass: 'focus-visible:ring-[#F59E0B]',
    shadowColor: 'rgba(245, 158, 11, 0.45)',
  },
  D: {
    id: 'D',
    bits: [1, 1],
    label: 'D',
    colorName: 'Violet',
    hex: '#8B5CF6',
    bgClass: 'bg-[#8B5CF6]',
    hoverClass: 'hover:bg-[#7C3AED]',
    ringClass: 'focus-visible:ring-[#8B5CF6]',
    shadowColor: 'rgba(139, 92, 246, 0.45)',
  },
};

export const BUTTON_LIST: ButtonId[] = ['A', 'B', 'C', 'D'];
export const DEFAULT_SECRET_CODE: [ButtonId, ButtonId, ButtonId, ButtonId] = ['B', 'D', 'A', 'C'];

// ============================================================================
// Primitive Logic Gates (No MUX primitive, no high-level shortcuts)
// ============================================================================

export function NOT(a: Bit): Bit {
  return a === 1 ? 0 : 1;
}

export function AND(a: Bit, b: Bit): Bit {
  return a === 1 && b === 1 ? 1 : 0;
}

export function AND3(a: Bit, b: Bit, c: Bit): Bit {
  return AND(AND(a, b), c);
}

export function OR(a: Bit, b: Bit): Bit {
  return a === 1 || b === 1 ? 1 : 0;
}

export function OR4(a: Bit, b: Bit, c: Bit, d: Bit): Bit {
  return OR(OR(a, b), OR(c, d));
}

export function NAND(a: Bit, b: Bit): Bit {
  return NOT(AND(a, b));
}

export function XOR(a: Bit, b: Bit): Bit {
  return OR(AND(a, NOT(b)), AND(NOT(a), b));
}

export function XNOR(a: Bit, b: Bit): Bit {
  return NOT(XOR(a, b));
}

// ============================================================================
// Positive-Edge Triggered D Flip-Flop with Asynchronous CLEAR
// ============================================================================

export class DFlipFlop {
  private state: Bit = 0;

  public read(): Bit {
    return this.state;
  }

  /**
   * Positive clock edge gated by enable bit K.
   * When clockEnable === 1, latches D input on rising edge.
   */
  public clockRisingEdge(d: Bit, clockEnable: Bit): void {
    // Internal 2-to-1 latch enable implemented via AND/OR/NOT gates:
    // Q_next = OR(AND(clockEnable, d), AND(NOT(clockEnable), Q))
    this.state = OR(AND(clockEnable, d), AND(NOT(clockEnable), this.state));
  }

  /**
   * Asynchronous active-high CLEAR (resets flip-flop to 0 immediately)
   */
  public asyncClear(): void {
    this.state = 0;
  }
}

// ============================================================================
// Complete Wire Snapshot for Live Gate / Block Diagram Telemetry
// ============================================================================

export interface CircuitWireSnapshot {
  // Input button lines
  A: Bit;
  B: Bit;
  C: Bit;
  D: Bit;
  pressedButton: ButtonId | null;

  // Encoder outputs & Key-Detect OR gate tree
  orAB: Bit; // OR(A, B)
  orCD: Bit; // OR(C, D)
  I1: Bit;
  I0: Bit;
  K: Bit; // Key-detect signal K = OR(A, B, C, D)

  // Current Flip-Flop outputs at evaluation time
  Q2: Bit;
  Q1: Bit;
  Q0: Bit;
  W1: Bit;
  W0: Bit;

  // 2-to-4 Decoder outputs (from Q1, Q0)
  notQ1: Bit;
  notQ0: Bit;
  D0: Bit;
  D1: Bit;
  D2: Bit;
  D3: Bit;

  // Secret code 8-bit constant inputs
  S0_1: Bit;
  S0_0: Bit;
  S1_1: Bit;
  S1_0: Bit;
  S2_1: Bit;
  S2_0: Bit;
  S3_1: Bit;
  S3_0: Bit;

  // 4:1 MUX AND-plane intermediate wires
  m1_0: Bit; // AND(D0, S0_1)
  m1_1: Bit; // AND(D1, S1_1)
  m1_2: Bit; // AND(D2, S2_1)
  m1_3: Bit; // AND(D3, S3_1)
  m0_0: Bit; // AND(D0, S0_0)
  m0_1: Bit; // AND(D1, S1_0)
  m0_2: Bit; // AND(D2, S2_0)
  m0_3: Bit; // AND(D3, S3_0)

  // 4:1 MUX AND-OR plane outputs (Expected digit for current state)
  E1: Bit;
  E0: Bit;
  expectedButton: ButtonId;

  // 2-Bit Comparator (XNOR + AND)
  Eq1: Bit; // XNOR(I1, E1)
  Eq0: Bit; // XNOR(I0, E0)
  MATCH: Bit; // AND(Eq1, Eq0)

  // Combinational Next-State & Strike Intermediate Wires
  ACT: Bit; // NOT(Q2)
  notM: Bit; // NOT(MATCH)
  notW0: Bit; // NOT(W0)
  L2: Bit; // AND(W1, NOT(W0)) -> 2 strikes reached
  mAndQ1Q0: Bit; // AND3(M, Q1, Q0)
  notMAndL2: Bit; // AND(notM, L2)
  q2OrTerm: Bit; // OR(mAndQ1Q0, notMAndL2)
  actAndQ2Or: Bit; // AND(ACT, q2OrTerm)
  q1XorQ0: Bit; // XOR(Q1, Q0)
  actAndM: Bit; // AND(ACT, M)
  mAndNotQ0: Bit; // AND(M, notQ0)
  q0OrTerm: Bit; // OR(mAndNotQ0, notMAndL2)
  actAndQ0Or: Bit; // AND(ACT, q0OrTerm)
  q2AndQ0: Bit; // AND(Q2, Q0)
  wrongPulse: Bit; // AND(ACT, NOT(MATCH)) -> strike increment enable
  w1Carry: Bit; // AND(wrongPulse, W0)

  // Next-State D Flip-Flop Inputs (Q2+, Q1+, Q0+, W1+, W0+)
  Q2_next: Bit;
  Q1_next: Bit;
  Q0_next: Bit;
  W1_next: Bit;
  W0_next: Bit;

  // Output Decode Gates (Unlock, Alarm, and 3 Strike LEDs)
  UNLOCK: Bit; // AND(Q2, NOT(Q0)) -> 100
  LOCKOUT: Bit; // AND(Q2, Q0) -> 101
  strike1Led: Bit; // OR(W1, W0)
  strike2Led: Bit; // W1
  strike3Led: Bit; // AND(W1, W0)
}

export type LockStateName = 'S0' | 'S1' | 'S2' | 'S3' | 'UNLOCK' | 'LOCKOUT';

export function bitsToButton(b1: Bit, b0: Bit): ButtonId {
  if (b1 === 0 && b0 === 0) return 'A';
  if (b1 === 0 && b0 === 1) return 'B';
  if (b1 === 1 && b0 === 0) return 'C';
  return 'D';
}

export function decodeStateName(q2: Bit, q1: Bit, q0: Bit): LockStateName {
  const code = `${q2}${q1}${q0}`;
  switch (code) {
    case '000':
      return 'S0';
    case '001':
      return 'S1';
    case '010':
      return 'S2';
    case '011':
      return 'S3';
    case '100':
      return 'UNLOCK';
    case '101':
      return 'LOCKOUT';
    default:
      return 'S0';
  }
}

// ============================================================================
// SafeLock Gate-Level Digital Circuit
// ============================================================================

export class SafeLockCircuit {
  // 3 State D Flip-Flops: Q2 (MSB), Q1, Q0 (LSB)
  private ffQ2 = new DFlipFlop();
  private ffQ1 = new DFlipFlop();
  private ffQ0 = new DFlipFlop();

  // 2 Strike Counter D Flip-Flops: W1 (MSB), W0 (LSB)
  private ffW1 = new DFlipFlop();
  private ffW0 = new DFlipFlop();

  // 4-step secret code register (4 x 2-bit pairs)
  private secretCode: [ButtonId, ButtonId, ButtonId, ButtonId] = [...DEFAULT_SECRET_CODE];

  constructor(initialCode?: [ButtonId, ButtonId, ButtonId, ButtonId]) {
    if (initialCode) {
      this.secretCode = [...initialCode];
    }
  }

  public getSecretCode(): [ButtonId, ButtonId, ButtonId, ButtonId] {
    return [...this.secretCode];
  }

  /**
   * Evaluates the entire combinational gate network given the 4 button input lines (A, B, C, D)
   * without mutating the flip-flops.
   */
  public evaluateCombinational(A: Bit, B: Bit, C: Bit, D: Bit): CircuitWireSnapshot {
    // 1. Read current flip-flop outputs
    const Q2 = this.ffQ2.read();
    const Q1 = this.ffQ1.read();
    const Q0 = this.ffQ0.read();
    const W1 = this.ffW1.read();
    const W0 = this.ffW0.read();

    // 2. Encoder & Key-Detect Gate K = OR(A, B, C, D)
    const orAB = OR(A, B);
    const orCD = OR(C, D);
    const I1 = orCD;
    const I0 = OR(B, D);
    const K = OR(orAB, orCD);

    const pressedButton: ButtonId | null =
      K === 1 ? (A === 1 ? 'A' : B === 1 ? 'B' : C === 1 ? 'C' : 'D') : null;

    // 3. 4:1 Multiplexer built ONLY from NOT, AND, OR gates
    // Step 3a: 2-to-4 Line Decoder from state bits (Q1, Q0)
    const notQ1 = NOT(Q1);
    const notQ0 = NOT(Q0);
    const D0 = AND(notQ1, notQ0); // 00
    const D1 = AND(notQ1, Q0);    // 01
    const D2 = AND(Q1, notQ0);    // 10
    const D3 = AND(Q1, Q0);       // 11

    // Step 3b: Secret Code 8-bit register lines
    const [S0_1, S0_0] = BUTTON_CONFIG[this.secretCode[0]].bits;
    const [S1_1, S1_0] = BUTTON_CONFIG[this.secretCode[1]].bits;
    const [S2_1, S2_0] = BUTTON_CONFIG[this.secretCode[2]].bits;
    const [S3_1, S3_0] = BUTTON_CONFIG[this.secretCode[3]].bits;

    // Step 3c: AND-OR Plane routing expected digit (E1, E0)
    const m1_0 = AND(D0, S0_1);
    const m1_1 = AND(D1, S1_1);
    const m1_2 = AND(D2, S2_1);
    const m1_3 = AND(D3, S3_1);
    const E1 = OR4(m1_0, m1_1, m1_2, m1_3);

    const m0_0 = AND(D0, S0_0);
    const m0_1 = AND(D1, S1_0);
    const m0_2 = AND(D2, S2_0);
    const m0_3 = AND(D3, S3_0);
    const E0 = OR4(m0_0, m0_1, m0_2, m0_3);
    const expectedButton = bitsToButton(E1, E0);

    // 4. 2-Bit Equality Comparator (XNOR on each bit, then AND)
    const Eq1 = XNOR(I1, E1);
    const Eq0 = XNOR(I0, E0);
    const MATCH = AND(Eq1, Eq0);

    // 5. Combinational Next-State (Q2+, Q1+, Q0+) & Strike Counter (W1+, W0+) Logic
    // Helper wires:
    // ACT = NOT(Q2)
    // M = MATCH
    // L2 = AND(W1, NOT(W0))
    const ACT = NOT(Q2);
    const M = MATCH;
    const notM = NOT(M);
    const notW0 = NOT(W0);
    const L2 = AND(W1, notW0);

    // Q2+ = Q2 + ACT * (M * Q1 * Q0 + NOT(M) * L2)
    const mAndQ1Q0 = AND3(M, Q1, Q0);
    const notMAndL2 = AND(notM, L2);
    const q2OrTerm = OR(mAndQ1Q0, notMAndL2);
    const actAndQ2Or = AND(ACT, q2OrTerm);
    const Q2_next = OR(Q2, actAndQ2Or);

    // Q1+ = ACT * M * (Q1 XOR Q0)
    const q1XorQ0 = XOR(Q1, Q0);
    const actAndM = AND(ACT, M);
    const Q1_next = AND(actAndM, q1XorQ0);

    // Q0+ = Q2 * Q0 + ACT * (M * NOT(Q0) + NOT(M) * L2)
    const mAndNotQ0 = AND(M, notQ0);
    const q0OrTerm = OR(mAndNotQ0, notMAndL2);
    const actAndQ0Or = AND(ACT, q0OrTerm);
    const q2AndQ0 = AND(Q2, Q0);
    const Q0_next = OR(q2AndQ0, actAndQ0Or);

    // Strike Counter Flip-Flop D Inputs:
    // wrongPulse = ACT * NOT(M)
    // W1+ = W1 + ACT * NOT(M) * W0
    // W0+ = W0 XOR (ACT * NOT(M))
    const wrongPulse = AND(ACT, notM);
    const w1Carry = AND(wrongPulse, W0);
    const W1_next = OR(W1, w1Carry);
    const W0_next = XOR(W0, wrongPulse);

    // 6. Output Decode Gates
    const UNLOCK = AND3(Q2, notQ1, notQ0); // 100
    const LOCKOUT = AND3(Q2, notQ1, Q0);   // 101
    const strike1Led = OR(W1, W0);
    const strike2Led = W1;
    const strike3Led = AND(W1, W0);

    return {
      A,
      B,
      C,
      D,
      pressedButton,
      orAB,
      orCD,
      I1,
      I0,
      K,
      Q2,
      Q1,
      Q0,
      W1,
      W0,
      notQ1,
      notQ0,
      D0,
      D1,
      D2,
      D3,
      S0_1,
      S0_0,
      S1_1,
      S1_0,
      S2_1,
      S2_0,
      S3_1,
      S3_0,
      m1_0,
      m1_1,
      m1_2,
      m1_3,
      m0_0,
      m0_1,
      m0_2,
      m0_3,
      E1,
      E0,
      expectedButton,
      Eq1,
      Eq0,
      MATCH,
      ACT,
      notM,
      notW0,
      L2,
      mAndQ1Q0,
      notMAndL2,
      q2OrTerm,
      actAndQ2Or,
      q1XorQ0,
      actAndM,
      mAndNotQ0,
      q0OrTerm,
      actAndQ0Or,
      q2AndQ0,
      wrongPulse,
      w1Carry,
      Q2_next,
      Q1_next,
      Q0_next,
      W1_next,
      W0_next,
      UNLOCK,
      LOCKOUT,
      strike1Led,
      strike2Led,
      strike3Led,
    };
  }

  /**
   * Single-shot button press:
   * 1. Asserts the one-hot button input line (A, B, C, or D).
   * 2. Evaluates pre-clock-edge combinational wires (including K = 1).
   * 3. Latches all 5 D flip-flops immediately at t=0 on the rising clock edge enabled by K.
   * 4. Releases the button input (returns to 0000) and evaluates post-clock steady state.
   */
  public pressButton(btn: ButtonId): {
    preClockSnapshot: CircuitWireSnapshot;
    postClockSnapshot: CircuitWireSnapshot;
  } {
    const A: Bit = btn === 'A' ? 1 : 0;
    const B: Bit = btn === 'B' ? 1 : 0;
    const C: Bit = btn === 'C' ? 1 : 0;
    const D: Bit = btn === 'D' ? 1 : 0;

    // Evaluate pre-clock-edge wires while button is pressed (K = 1)
    const preClockSnapshot = this.evaluateCombinational(A, B, C, D);

    // Rising clock edge gated by Key-Detect K
    this.ffQ2.clockRisingEdge(preClockSnapshot.Q2_next, preClockSnapshot.K);
    this.ffQ1.clockRisingEdge(preClockSnapshot.Q1_next, preClockSnapshot.K);
    this.ffQ0.clockRisingEdge(preClockSnapshot.Q0_next, preClockSnapshot.K);
    this.ffW1.clockRisingEdge(preClockSnapshot.W1_next, preClockSnapshot.K);
    this.ffW0.clockRisingEdge(preClockSnapshot.W0_next, preClockSnapshot.K);

    // Release button after single-shot clock pulse
    const postClockSnapshot = this.evaluateCombinational(0, 0, 0, 0);

    return { preClockSnapshot, postClockSnapshot };
  }

  /**
   * Asynchronous Master CLEAR (Admin Reset):
   * Clears all 5 D flip-flops (Q = 000, W = 00) unconditionally.
   */
  public adminReset(): CircuitWireSnapshot {
    this.ffQ2.asyncClear();
    this.ffQ1.asyncClear();
    this.ffQ0.asyncClear();
    this.ffW1.asyncClear();
    this.ffW0.asyncClear();
    return this.evaluateCombinational(0, 0, 0, 0);
  }

  /**
   * Lock Again:
   * Enabled ONLY when the state is UNLOCK (Q2=1, Q0=0).
   * Completely ignored in LOCKOUT (101) and active entry states (000..011).
   */
  public lockAgain(): { executed: boolean; snapshot: CircuitWireSnapshot } {
    const Q2 = this.ffQ2.read();
    const Q1 = this.ffQ1.read();
    const Q0 = this.ffQ0.read();
    const isUnlock = AND3(Q2, NOT(Q1), NOT(Q0));

    if (isUnlock === 1) {
      this.ffQ2.asyncClear();
      this.ffQ1.asyncClear();
      this.ffQ0.asyncClear();
      this.ffW1.asyncClear();
      this.ffW0.asyncClear();
      return { executed: true, snapshot: this.evaluateCombinational(0, 0, 0, 0) };
    }

    return { executed: false, snapshot: this.evaluateCombinational(0, 0, 0, 0) };
  }

  /**
   * Change Secret Code:
   * Blocked while in LOCKOUT (Q2=1, Q0=1) so lockout cannot be bypassed.
   */
  public setSecretCode(newCode: [ButtonId, ButtonId, ButtonId, ButtonId]): boolean {
    const Q2 = this.ffQ2.read();
    const Q0 = this.ffQ0.read();
    const notLockout = NAND(Q2, Q0);

    if (notLockout === 0) {
      return false;
    }

    this.secretCode = [...newCode];
    this.adminReset();
    return true;
  }

  public getStateBits(): string {
    return `${this.ffQ2.read()}${this.ffQ1.read()}${this.ffQ0.read()}`;
  }

  public getStrikeBits(): string {
    return `${this.ffW1.read()}${this.ffW0.read()}`;
  }

  public getStrikeCount(): number {
    return this.ffW1.read() * 2 + this.ffW0.read();
  }

  public getProgressCount(): number {
    const Q2 = this.ffQ2.read();
    const Q1 = this.ffQ1.read();
    const Q0 = this.ffQ0.read();
    if (Q2 === 1 && Q0 === 0) return 4; // UNLOCK = 100
    if (Q2 === 1 && Q0 === 1) return 0; // LOCKOUT = 101
    return Q1 * 2 + Q0;
  }
}

// ============================================================================
// Automated 7-Check Self-Test Suite (Each check starts from a fresh reset)
// ============================================================================

export interface SelfTestResult {
  id: number;
  name: string;
  passed: boolean;
  detail: string;
}

export function runSelfTests(
  activeCode: [ButtonId, ButtonId, ButtonId, ButtonId]
): SelfTestResult[] {
  const results: SelfTestResult[] = [];
  const getWrongButton = (expected: ButtonId): ButtonId =>
    BUTTON_LIST.find((b) => b !== expected) || 'A';

  // Check 1: Correct code unlocks
  {
    const sim = new SafeLockCircuit(activeCode);
    sim.adminReset();
    for (const btn of activeCode) {
      sim.pressButton(btn);
    }
    const passed = sim.getStateBits() === '100' && sim.getStrikeBits() === '00';
    results.push({
      id: 1,
      name: 'Correct code unlocks',
      passed,
      detail: `Q=${sim.getStateBits()} (UNLOCK), W=${sim.getStrikeBits()}`,
    });
  }

  // Check 2: A wrong digit at each position (S0, S1, S2, S3) resets progress and adds a strike
  {
    const sim = new SafeLockCircuit(activeCode);
    let allPositionsPassed = true;

    for (let pos = 0; pos < 4; pos++) {
      sim.adminReset();
      // Advance to position `pos`
      for (let i = 0; i < pos; i++) {
        sim.pressButton(activeCode[i]);
      }
      // Press wrong button at `pos`
      const wrongBtn = getWrongButton(activeCode[pos]);
      sim.pressButton(wrongBtn);

      if (sim.getStateBits() !== '000' || sim.getStrikeBits() !== '01') {
        allPositionsPassed = false;
        break;
      }
    }

    results.push({
      id: 2,
      name: 'Wrong digit at each position resets progress & adds strike',
      passed: allPositionsPassed,
      detail: allPositionsPassed
        ? 'Verified at S0, S1, S2, S3 → Q=000, W=01'
        : 'Failed position reset check',
    });
  }

  // Check 3: 3 strikes cause lockout
  {
    const sim = new SafeLockCircuit(activeCode);
    sim.adminReset();
    const wrong0 = getWrongButton(activeCode[0]);
    sim.pressButton(wrong0); // Strike 1 (W=01)
    const after1 = sim.getStateBits() === '000' && sim.getStrikeBits() === '01';
    sim.pressButton(wrong0); // Strike 2 (W=10)
    const after2 = sim.getStateBits() === '000' && sim.getStrikeBits() === '10';
    sim.pressButton(wrong0); // Strike 3 -> LOCKOUT (Q=101, W=11)
    const after3 = sim.getStateBits() === '101' && sim.getStrikeBits() === '11';

    const passed = after1 && after2 && after3;
    results.push({
      id: 3,
      name: '3 strikes cause lockout',
      passed,
      detail: `Q=${sim.getStateBits()} (LOCKOUT), W=${sim.getStrikeBits()}`,
    });
  }

  // Check 4: Correct code is ignored during lockout
  {
    const sim = new SafeLockCircuit(activeCode);
    sim.adminReset();
    const wrong0 = getWrongButton(activeCode[0]);
    sim.pressButton(wrong0);
    sim.pressButton(wrong0);
    sim.pressButton(wrong0); // Now in LOCKOUT (101)

    for (const btn of activeCode) {
      sim.pressButton(btn);
    }
    const passed = sim.getStateBits() === '101' && sim.getStrikeBits() === '11';
    results.push({
      id: 4,
      name: 'Correct code is ignored during lockout',
      passed,
      detail: `Remained Q=${sim.getStateBits()}, W=${sim.getStrikeBits()}`,
    });
  }

  // Check 5: Lock Again does nothing in LOCKOUT
  {
    const sim = new SafeLockCircuit(activeCode);
    sim.adminReset();
    const wrong0 = getWrongButton(activeCode[0]);
    sim.pressButton(wrong0);
    sim.pressButton(wrong0);
    sim.pressButton(wrong0); // LOCKOUT (101)

    const attempt = sim.lockAgain();
    const passed =
      attempt.executed === false &&
      sim.getStateBits() === '101' &&
      sim.getStrikeBits() === '11';
    results.push({
      id: 5,
      name: 'Lock Again does nothing in LOCKOUT',
      passed,
      detail: `Blocked (Q=${sim.getStateBits()}, W=${sim.getStrikeBits()})`,
    });
  }

  // Check 6: Changing the secret code is blocked in LOCKOUT
  {
    const sim = new SafeLockCircuit(activeCode);
    sim.adminReset();
    const wrong0 = getWrongButton(activeCode[0]);
    sim.pressButton(wrong0);
    sim.pressButton(wrong0);
    sim.pressButton(wrong0); // LOCKOUT (101)

    const allowed = sim.setSecretCode(['A', 'A', 'A', 'A']);
    const codeUnchanged =
      sim.getSecretCode().join('') === activeCode.join('');
    const passed =
      allowed === false &&
      codeUnchanged &&
      sim.getStateBits() === '101';
    results.push({
      id: 6,
      name: 'Changing the code is blocked in LOCKOUT',
      passed,
      detail: `Rejected (Q=${sim.getStateBits()}, code intact)`,
    });
  }

  // Check 7: Admin Reset clears the lockout
  {
    const sim = new SafeLockCircuit(activeCode);
    sim.adminReset();
    const wrong0 = getWrongButton(activeCode[0]);
    sim.pressButton(wrong0);
    sim.pressButton(wrong0);
    sim.pressButton(wrong0); // LOCKOUT (101)

    const beforeReset = sim.getStateBits() === '101';
    sim.adminReset();
    const afterReset =
      sim.getStateBits() === '000' && sim.getStrikeBits() === '00';
    const passed = beforeReset && afterReset;

    results.push({
      id: 7,
      name: 'Admin Reset clears the lockout',
      passed,
      detail: `Cleared 101 → Q=${sim.getStateBits()}, W=${sim.getStrikeBits()}`,
    });
  }

  // Check 8: Walkthrough commit matches a normal press across all 6 states (S0..S3, UNLOCK, LOCKOUT) and all 4 buttons
  {
    const wrong0 = getWrongButton(activeCode[0]);
    const setupSequences: { stateLabel: string; seq: ButtonId[] }[] = [
      { stateLabel: 'S0', seq: [] },
      { stateLabel: 'S1', seq: [activeCode[0]] },
      { stateLabel: 'S2', seq: [activeCode[0], activeCode[1]] },
      { stateLabel: 'S3', seq: [activeCode[0], activeCode[1], activeCode[2]] },
      {
        stateLabel: 'UNLOCK',
        seq: [activeCode[0], activeCode[1], activeCode[2], activeCode[3]],
      },
      { stateLabel: 'LOCKOUT', seq: [wrong0, wrong0, wrong0] },
    ];

    let allWalkthroughCasesPassed = true;

    for (const { seq } of setupSequences) {
      for (const testBtn of BUTTON_LIST) {
        const simWalk = new SafeLockCircuit(activeCode);
        const simDirect = new SafeLockCircuit(activeCode);
        simWalk.adminReset();
        simDirect.adminReset();

        for (const stepBtn of seq) {
          simWalk.pressButton(stepBtn);
          simDirect.pressButton(stepBtn);
        }

        const qBefore = simWalk.getStateBits();
        const wBefore = simWalk.getStrikeBits();

        // (a) Stage press with evaluateCombinational() and verify Q and W do not change
        const A: Bit = testBtn === 'A' ? 1 : 0;
        const B: Bit = testBtn === 'B' ? 1 : 0;
        const C: Bit = testBtn === 'C' ? 1 : 0;
        const D: Bit = testBtn === 'D' ? 1 : 0;
        const stagedSnap = simWalk.evaluateCombinational(A, B, C, D);

        const unchangedDuringStage =
          simWalk.getStateBits() === qBefore &&
          simWalk.getStrikeBits() === wBefore;

        // Expected Q+ and W+ shown at Step 6
        const step6QNext = `${stagedSnap.Q2_next}${stagedSnap.Q1_next}${stagedSnap.Q0_next}`;
        const step6WNext = `${stagedSnap.W1_next}${stagedSnap.W0_next}`;

        // Commit walkthrough at Step 7 via the same pressButton() path
        simWalk.pressButton(testBtn);
        // Execute normal direct press on simDirect
        simDirect.pressButton(testBtn);

        // (b) Q+ and W+ at Step 6 equal Q and W after commit
        const matchesStep6Prediction =
          simWalk.getStateBits() === step6QNext &&
          simWalk.getStrikeBits() === step6WNext;

        // (c) Result matches direct normal press
        const matchesNormalPress =
          simWalk.getStateBits() === simDirect.getStateBits() &&
          simWalk.getStrikeBits() === simDirect.getStrikeBits();

        if (
          !unchangedDuringStage ||
          !matchesStep6Prediction ||
          !matchesNormalPress
        ) {
          allWalkthroughCasesPassed = false;
          break;
        }
      }
      if (!allWalkthroughCasesPassed) break;
    }

    results.push({
      id: 8,
      name: 'Walkthrough commit matches a normal press',
      passed: allWalkthroughCasesPassed,
      detail: allWalkthroughCasesPassed
        ? 'Verified all 4 buttons × all 6 states (stage, Q⁺/W⁺, commit)'
        : 'Walkthrough vs normal press mismatch',
    });
  }

  // Check 9: Gate Guide gates, NAND-only universal circuits, and Master-Slave D-FF are correct
  {
    const guideCheck = verifyGateGuideLogic();
    results.push({
      id: 9,
      name: 'Gate Guide gates are correct',
      passed: guideCheck.passed,
      detail: guideCheck.detail,
    });
  }

  return results;
}
