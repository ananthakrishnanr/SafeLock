import { Bit, NOT, AND, OR, NAND } from './gates';

export type GateGuideTab = 'NOT' | 'AND' | 'OR' | 'XOR' | 'XNOR' | 'DFF';

export const GATE_GUIDE_TABS: GateGuideTab[] = [
  'NOT',
  'AND',
  'OR',
  'XOR',
  'XNOR',
  'DFF',
];

// ============================================================================
// 1. Direct Gate Functions (Used by the Gate Guide Modal & Self-Test Check 9)
// ============================================================================

export function guideNOT(a: Bit): Bit {
  return NOT(a);
}

export function guideAND(a: Bit, b: Bit): Bit {
  return AND(a, b);
}

export function guideOR(a: Bit, b: Bit): Bit {
  return OR(a, b);
}

export function guideNAND(a: Bit, b: Bit): Bit {
  return NAND(a, b);
}

/**
 * XOR built from AND, OR, NOT matching Y = A·B' + A'·B
 */
export function guideXOR(
  a: Bit,
  b: Bit
): {
  notA: Bit;
  notB: Bit;
  aAndNotB: Bit;
  notAAndB: Bit;
  Y: Bit;
} {
  const notA = NOT(a);
  const notB = NOT(b);
  const aAndNotB = AND(a, notB);
  const notAAndB = AND(notA, b);
  const Y = OR(aAndNotB, notAAndB);
  return { notA, notB, aAndNotB, notAAndB, Y };
}

/**
 * XNOR built from AND, OR, NOT matching Y = A·B + A'·B'
 */
export function guideXNOR(
  a: Bit,
  b: Bit
): {
  notA: Bit;
  notB: Bit;
  aAndB: Bit;
  notAAndNotB: Bit;
  Y: Bit;
} {
  const notA = NOT(a);
  const notB = NOT(b);
  const aAndB = AND(a, b);
  const notAAndNotB = AND(notA, notB);
  const Y = OR(aAndB, notAAndNotB);
  return { notA, notB, aAndB, notAAndNotB, Y };
}

// ============================================================================
// 2. NAND-Only Universal Gate Circuits
// ============================================================================

/**
 * NOT built from 1 NAND gate with tied inputs: Y = NAND(A, A)
 */
export function guideNandNOT(a: Bit): { Y: Bit } {
  const Y = NAND(a, a);
  return { Y };
}

/**
 * AND built from 2 NAND gates: n1 = NAND(A, B), Y = NAND(n1, n1)
 */
export function guideNandAND(a: Bit, b: Bit): { n1: Bit; Y: Bit } {
  const n1 = NAND(a, b);
  const Y = NAND(n1, n1);
  return { n1, Y };
}

/**
 * OR built from 3 NAND gates (De Morgan's Law):
 * nA = NAND(A, A), nB = NAND(B, B), Y = NAND(nA, nB)
 */
export function guideNandOR(
  a: Bit,
  b: Bit
): { nA: Bit; nB: Bit; Y: Bit } {
  const nA = NAND(a, a);
  const nB = NAND(b, b);
  const Y = NAND(nA, nB);
  return { nA, nB, Y };
}

/**
 * XOR built from 4 NAND gates:
 * n1 = NAND(A, B)
 * n2 = NAND(A, n1)
 * n3 = NAND(B, n1)
 * Y  = NAND(n2, n3)
 */
export function guideNandXOR(
  a: Bit,
  b: Bit
): { n1: Bit; n2: Bit; n3: Bit; Y: Bit } {
  const n1 = NAND(a, b);
  const n2 = NAND(a, n1);
  const n3 = NAND(b, n1);
  const Y = NAND(n2, n3);
  return { n1, n2, n3, Y };
}

/**
 * XNOR built from 5 NAND gates:
 * 4-NAND XOR (n1, n2, n3, xorOut) followed by 1 tied-input NAND as NOT:
 * Y = NAND(xorOut, xorOut)
 */
export function guideNandXNOR(
  a: Bit,
  b: Bit
): { n1: Bit; n2: Bit; n3: Bit; xorOut: Bit; Y: Bit } {
  const { n1, n2, n3, Y: xorOut } = guideNandXOR(a, b);
  const Y = NAND(xorOut, xorOut);
  return { n1, n2, n3, xorOut, Y };
}

// ============================================================================
// 3. Gated D Latch & Master–Slave Positive-Edge-Triggered D Flip-Flop
// ============================================================================

/**
 * Level-sensitive Gated D Latch built from gates:
 * When EN = 1 (transparent), Q = D.
 * When EN = 0 (closed/holding), Q holds prevQ.
 * Implemented using AND/OR/NOT gates: Q = OR(AND(EN, D), AND(NOT(EN), prevQ))
 */
export function evaluateGatedDLatch(
  d: Bit,
  en: Bit,
  prevQ: Bit
): {
  notD: Bit;
  sGate: Bit;
  rGate: Bit;
  q: Bit;
  notQ: Bit;
} {
  const notD = NOT(d);
  const sGate = AND(d, en);
  const rGate = AND(notD, en);
  const q = OR(sGate, AND(NOT(en), prevQ));
  const notQ = NOT(q);
  return { notD, sGate, rGate, q, notQ };
}

export interface MasterSlaveDFFState {
  clk: Bit;
  notClk: Bit;
  masterTransparent: boolean;
  slaveTransparent: boolean;
  masterQ: Bit;
  slaveQ: Bit;
  didLatchEdge: boolean;
}

/**
 * Evaluates a Master–Slave positive-edge-triggered D Flip-Flop across a clock state or transition:
 * - Master D-Latch is enabled by NOT(CLK) (open/transparent when CLK = 0).
 * - Slave D-Latch is enabled by CLK (open/transparent when CLK = 1).
 * - On a rising edge (prevClk = 0 -> nextClk = 1):
 *     Master captures the D value present right at the rising edge and closes;
 *     Slave opens and copies that captured Master value to Q.
 * - While CLK stays 0 (0 -> 0):
 *     Master tracks D live (masterQ = D), while Slave is closed and holds prevSlaveQ.
 * - While CLK stays 1 (1 -> 1):
 *     Master is closed and holds prevMasterQ (ignoring any changes to D!), and Slave outputs prevMasterQ (= prevSlaveQ).
 * - On a falling edge (1 -> 0):
 *     Slave closes and holds prevSlaveQ; Master opens and tracks D.
 */
export function stepMasterSlaveDFF(
  prevClk: Bit,
  nextClk: Bit,
  d: Bit,
  prevMasterQ: Bit,
  prevSlaveQ: Bit
): MasterSlaveDFFState {
  const notClk = NOT(nextClk);
  const isRisingEdge = prevClk === 0 && nextClk === 1;

  // On rising edge 0 -> 1, Master was tracking D just before the edge, so it freezes D
  const masterInputLatchQ: Bit = isRisingEdge ? d : prevMasterQ;
  const masterLatch = evaluateGatedDLatch(d, notClk, masterInputLatchQ);
  const slaveLatch = evaluateGatedDLatch(masterLatch.q, nextClk, prevSlaveQ);

  return {
    clk: nextClk,
    notClk,
    masterTransparent: notClk === 1,
    slaveTransparent: nextClk === 1,
    masterQ: masterLatch.q,
    slaveQ: slaveLatch.q,
    didLatchEdge: isRisingEdge,
  };
}

// ============================================================================
// 4. Self-Test Check 9 Verification Helper
// ============================================================================

export function verifyGateGuideLogic(): { passed: boolean; detail: string } {
  const bits: Bit[] = [0, 1];

  // 1. Check NOT truth table and 1-NAND NOT
  const expectedNOT: Record<Bit, Bit> = { 0: 1, 1: 0 };
  for (const a of bits) {
    if (guideNOT(a) !== expectedNOT[a]) {
      return { passed: false, detail: `NOT(${a}) failed` };
    }
    if (guideNandNOT(a).Y !== guideNOT(a)) {
      return { passed: false, detail: `NAND-NOT(${a}) mismatch` };
    }
  }

  // 2. Check AND, OR, XOR, XNOR truth tables and their NAND-only circuits for all 4 (A, B) combinations
  const expectedAND: Record<string, Bit> = {
    '00': 0,
    '01': 0,
    '10': 0,
    '11': 1,
  };
  const expectedOR: Record<string, Bit> = {
    '00': 0,
    '01': 1,
    '10': 1,
    '11': 1,
  };
  const expectedXOR: Record<string, Bit> = {
    '00': 0,
    '01': 1,
    '10': 1,
    '11': 0,
  };
  const expectedXNOR: Record<string, Bit> = {
    '00': 1,
    '01': 0,
    '10': 0,
    '11': 1,
  };

  for (const a of bits) {
    for (const b of bits) {
      const key = `${a}${b}`;
      const andVal = guideAND(a, b);
      const orVal = guideOR(a, b);
      const xorVal = guideXOR(a, b).Y;
      const xnorVal = guideXNOR(a, b).Y;

      if (andVal !== expectedAND[key]) {
        return { passed: false, detail: `AND(${a},${b}) failed` };
      }
      if (orVal !== expectedOR[key]) {
        return { passed: false, detail: `OR(${a},${b}) failed` };
      }
      if (xorVal !== expectedXOR[key]) {
        return { passed: false, detail: `XOR(${a},${b}) failed` };
      }
      if (xnorVal !== expectedXNOR[key]) {
        return { passed: false, detail: `XNOR(${a},${b}) failed` };
      }

      // Verify NAND-only universal circuits equal their gate outputs
      if (guideNandAND(a, b).Y !== andVal) {
        return { passed: false, detail: `2-NAND AND(${a},${b}) mismatch` };
      }
      if (guideNandOR(a, b).Y !== orVal) {
        return { passed: false, detail: `3-NAND OR(${a},${b}) mismatch` };
      }
      if (guideNandXOR(a, b).Y !== xorVal) {
        return { passed: false, detail: `4-NAND XOR(${a},${b}) mismatch` };
      }
      if (guideNandXNOR(a, b).Y !== xnorVal) {
        return { passed: false, detail: `5-NAND XNOR(${a},${b}) mismatch` };
      }
    }
  }

  // 3. Check Master–Slave D Flip-Flop for all starting Q and D combinations:
  //    - 0 -> 0 (CLK low steady): Slave Q holds initialQ, Master Q tracks D
  //    - 0 -> 1 (Rising edge): Slave Q updates to D
  //    - 1 -> 1 (CLK high steady): Changing D does NOT change Slave Q or Master Q
  //    - 1 -> 0 (Falling edge): Slave Q holds its value
  for (const initialQ of bits) {
    for (const d of bits) {
      // (a) Steady CLK = 0 -> 0: Q must hold initialQ
      const steadyLow = stepMasterSlaveDFF(0, 0, d, initialQ, initialQ);
      if (steadyLow.slaveQ !== initialQ || steadyLow.masterQ !== d) {
        return {
          passed: false,
          detail: `D-FF steady CLK=0 failed for D=${d}, Q=${initialQ}`,
        };
      }

      // (b) Rising edge 0 -> 1: Q must latch D
      const rising = stepMasterSlaveDFF(0, 1, d, steadyLow.masterQ, initialQ);
      if (rising.slaveQ !== d || !rising.didLatchEdge) {
        return {
          passed: false,
          detail: `D-FF rising edge 0->1 failed for D=${d}, Q=${initialQ}`,
        };
      }

      // (c) Steady CLK = 1 -> 1 with flipped D: Q must hold initialQ (when starting from initialQ)
      const flippedD: Bit = d === 1 ? 0 : 1;
      const steadyHigh = stepMasterSlaveDFF(
        1,
        1,
        flippedD,
        initialQ,
        initialQ
      );
      if (steadyHigh.slaveQ !== initialQ || steadyHigh.masterQ !== initialQ) {
        return {
          passed: false,
          detail: `D-FF steady CLK=1 failed to hold Q=${initialQ} when D flipped to ${flippedD}`,
        };
      }

      // (d) Falling edge 1 -> 0: Slave Q must still hold initialQ
      const falling = stepMasterSlaveDFF(1, 0, d, initialQ, initialQ);
      if (falling.slaveQ !== initialQ) {
        return {
          passed: false,
          detail: `D-FF falling edge 1->0 failed to hold Q=${initialQ}`,
        };
      }
    }
  }

  return {
    passed: true,
    detail:
      'Verified NOT/AND/OR/XOR/XNOR truth tables, all 5 NAND circuits & Master-Slave D-FF',
  };
}
