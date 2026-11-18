<div align="center">

# 🔐 SafeLock: a digital combination lock you can see thinking

**A gate-level finite state machine that behaves like a real keypad lock (4-digit code, 3-strike lockout, admin reset), with an interactive web simulator that shows every gate, wire, and flip-flop working in real time.**

<br />

<a href="https://safelocks.netlify.app/">
  <img src="https://img.shields.io/badge/%F0%9F%94%90%20SafeLock-Launch%20Live%20Demo-10b981?style=for-the-badge&logo=netlify&logoColor=white" alt="Launch the SafeLock live demo" height="48" />
</a>
&nbsp;
<a href="https://github.com/ananthakrishnanr/SafeLock">
  <img src="https://img.shields.io/badge/View%20on-GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="View SafeLock on GitHub" height="48" />
</a>

<sub>Live at <a href="https://safelocks.netlify.app/">safelocks.netlify.app</a></sub>

<br />

![Status](https://img.shields.io/badge/status-active-brightgreen)
![Built with](https://img.shields.io/badge/built%20with-React%20%2B%20Tailwind-38bdf8)
![Course](https://img.shields.io/badge/course-24CYS104-8b5cf6)
![Self--tests](https://img.shields.io/badge/self--tests-9%20passing-10b981)
![License](https://img.shields.io/badge/license-MIT-blue)

</div>

---

## Table of contents

1. [Overview](#overview)
2. [Features](#features)
3. [The big idea: a state machine in gates](#the-big-idea-a-state-machine-in-gates)
4. [Encoding, states, and transitions](#encoding-states-and-transitions)
5. [The circuit, block by block](#the-circuit-block-by-block)
6. [Boolean equations](#boolean-equations)
7. [The simulator app](#the-simulator-app)
8. [Gate Guide](#gate-guide)
9. [Self-tests](#self-tests)
10. [Tech stack and project structure](#tech-stack-and-project-structure)
11. [Getting started](#getting-started)
12. [Design decisions](#design-decisions)
13. [Building it with real hardware](#building-it-with-real-hardware)
14. [Known limitations and future work](#known-limitations-and-future-work)
15. [Course mapping](#course-mapping)
16. [FAQ](#faq)
17. [Contributing, license, and credits](#contributing-license-and-credits)

---

## Overview

**SafeLock** is a **digital combination lock built purely from logic gates and D flip-flops**, plus a web app that simulates it and teaches how it works.

> 👉 **No install needed:** [open the live demo](https://safelocks.netlify.app/) and press **B → D → A → C**.

You press a 4-button sequence on a keypad (**A, B, C, D**). The default code is **B → D → A → C**.

- A **correct** press moves the lock one step closer to opening.
- A **wrong** press resets your progress and adds a **strike**.
- **Three strikes** trigger a **LOCKOUT** with an alarm. Only an **Admin Reset** clears it.
- Entering all four digits correctly **unlocks** the lock.

The project has two parts:

| Part | What it is |
|---|---|
| **The circuit design** | A Moore finite state machine: 3 state flip-flops, a 2-bit strike counter, an encoder, a decoder, a multiplexer, a comparator, and output-decode gates, with every Boolean equation written out. |
| **The simulator** | An interactive React app that evaluates the circuit gate by gate and visualises the live value on every wire, so a beginner can *see* how a button press becomes a decision. |

It was built as a project for **24CYS104: Computer Hardware and System Essentials** (logic gates, Boolean minimisation, combinational blocks, flip-flops, and finite state machines).

---

## Features

### The lock
- 4-digit passcode on a 4-button keypad (A, B, C, D), fully configurable with the **gear** button.
- Progress dots, three strike shields, a status line, a padlock icon, and optional sound.
- **3-strike lockout** with an alarm state, cleared only by **Admin Reset**.
- **Lock Again** to re-lock after a successful unlock.
- The passcode is **not shown on the main lock card**. It appears only in the settings dialog and the *How It Works* panel.

### The learning tools
- **How It Works**: five colourful circuit blocks. Click one to zoom into its real gates, with a live truth table whose active row is highlighted.
- **Full circuit map**: a pan-and-zoom view of the entire circuit.
- **Tour (walkthrough)**: an 8-step guided replay of a single button press, from the finger on the key to the flip-flops latching.
- **Gate Guide**: a popup for NOT, AND, OR, XOR, XNOR, and D flip-flop with definitions, symbols, expressions, truth tables, live circuits, NAND-only versions, and an interactive "Try it" playground.
- **Show the maths** toggle for the Boolean equations (hidden by default to keep the screens friendly).
- **Predict first** mode in the tour: guess whether a press will match before the comparator reveals it.

### Quality
- **9 automatic self-tests** that exhaustively verify the gate logic.
- Responsive layout from 320 px phones to desktop, 40 px minimum tap targets, keyboard-accessible modals, and `prefers-reduced-motion` support.
- Wire values never rely on colour alone: every wire carries a `0` or `1` badge, and "off" wires are dashed.

---

## The big idea: a state machine in gates

Every sequential digital system has the same three parts, and SafeLock shows all of them clearly:

| Part | Role | In SafeLock |
|---|---|---|
| **Memory** | Remembers the current state | 5 D flip-flops (`Q2 Q1 Q0` for progress, `W1 W0` for strikes) |
| **Next-state logic** | Decides what the next state should be | Gates driven by the pressed digit, the expected digit, and the current state |
| **Output logic** | Turns the state into something visible | Unlock, alarm, and strike-LED decode gates |

Because the outputs depend only on the **state** (not directly on the button being pressed), SafeLock is a **Moore machine**.

### Signal path of a single press

```text
 Button (A/B/C/D)
      │
      ├──► K = OR(A,B,C,D)  ── "a key really was pressed" ──► enables the clock
      │
      ▼
   ENCODER ──► I1 I0   (the pressed digit as 2 bits)
                  │
                  ▼
 current state (Q1 Q0) ──► DECODER ──► MUX ──► E1 E0  (the expected digit as 2 bits)
                  │                              │
                  └──────────► COMPARATOR ◄──────┘
                                   │
                                 MATCH   (1 = right digit, 0 = wrong digit)
                                   │
                                   ▼
                        NEXT-STATE + STRIKE LOGIC  ──► Q2⁺ Q1⁺ Q0⁺  W1⁺ W0⁺
                                   │
                              clock edge (K = 1)
                                   ▼
                          5 D FLIP-FLOPS (memory)
                                   │
                                   ▼
                         OUTPUT DECODE ──► UNLOCK / ALARM / strike LEDs
```

**Key insight:** the gates compute the answer *instantly*, but nothing changes until the **clock edge** copies the waiting values (`Q⁺`, `W⁺`) into the flip-flops. That separation is exactly what the in-app **Tour** teaches.

---

## Encoding, states, and transitions

### Button encoding

| Button | I1 I0 |
|:--:|:--:|
| A | 00 |
| B | 01 |
| C | 10 |
| D | 11 |

> **Why `K` exists:** button **A** encodes as `00`, which looks identical to "no button pressed". The key-detect signal `K = OR(A,B,C,D)` is what tells the circuit a real key was pressed and allows the clock to tick.

### State encoding (3 flip-flops → 6 states)

| State | Q2 Q1 Q0 | Meaning |
|---|:--:|---|
| **S0** | 000 | Waiting for digit 1 |
| **S1** | 001 | Digit 1 correct, waiting for digit 2 |
| **S2** | 010 | Waiting for digit 3 |
| **S3** | 011 | Waiting for digit 4 |
| **UNLOCK** | 100 | Open |
| **LOCKOUT** | 101 | Alarm, 3 strikes reached |

`Q2` acts as a **"finished" flag**. While `Q2 = 0` the lock is actively checking digits (`ACT = NOT Q2 = 1`) and `Q1 Q0` simply count `00 → 01 → 10 → 11`. Once `Q2 = 1`, the lock is in a terminal state (`UNLOCK` or `LOCKOUT`) and the next-state logic is frozen.

### State diagram

```mermaid
stateDiagram-v2
    [*] --> S0
    S0 : S0 (000) waiting for digit 1
    S1 : S1 (001) waiting for digit 2
    S2 : S2 (010) waiting for digit 3
    S3 : S3 (011) waiting for digit 4
    UNLOCK : UNLOCK (100)
    LOCKOUT : LOCKOUT (101)

    S0 --> S1: correct
    S1 --> S2: correct
    S2 --> S3: correct
    S3 --> UNLOCK: correct

    S1 --> S0: wrong (strike)
    S2 --> S0: wrong (strike)
    S3 --> S0: wrong (strike)
    S0 --> S0: wrong (strike)

    S0 --> LOCKOUT: wrong, 3rd strike
    S1 --> LOCKOUT: wrong, 3rd strike
    S2 --> LOCKOUT: wrong, 3rd strike
    S3 --> LOCKOUT: wrong, 3rd strike

    UNLOCK --> S0: Lock Again
    UNLOCK --> S0: Admin Reset
    LOCKOUT --> S0: Admin Reset
```

### State transition table

`M` = `MATCH`, `W` = strikes so far.

| Current state | M | W (before) | Next state | W (after) |
|---|:--:|:--:|---|:--:|
| S0 / S1 / S2 | 1 | any | next step (S1 / S2 / S3) | unchanged |
| S3 | 1 | any | UNLOCK | unchanged |
| S0 / S1 / S2 / S3 | 0 | 00 or 01 | S0 | +1 |
| S0 / S1 / S2 / S3 | 0 | 10 | LOCKOUT | 11 |
| UNLOCK | x | any | UNLOCK (holds) | unchanged |
| LOCKOUT | x | 11 | LOCKOUT (holds) | unchanged |

### Strike counter

| W1 W0 | Strikes |
|:--:|:--:|
| 00 | 0 |
| 01 | 1 |
| 10 | 2 |
| 11 | 3 (lockout) |

Strikes are **cumulative** until **Lock Again** (after an unlock) or **Admin Reset**.

---

## The circuit, block by block

The simulator groups the circuit into five blocks, each with its own colour in the app.

### 1. Buttons and key-detect
- Four push buttons `A B C D`.
- `K = OR(A, B, C, D)` built as a small OR tree (`OR(A,B)`, `OR(C,D)`, then an OR of the two).
- `K` doubles as the **clock-enable**: the flip-flops only latch when a key is pressed.

### 2. Encoder (4-to-2)
```
I1 = OR(C, D)
I0 = OR(B, D)
```
Turns the four one-hot button wires into a 2-bit code.

### 3. Comparator and multiplexer ("is this the digit the lock expects?")
1. **2-to-4 decoder** on `(Q1, Q0)` using 4 AND gates (with `NOT Q1` and `NOT Q0`) lights exactly one line `D0 … D3`, which says which digit position we are on.
2. **4-to-1 MUX (AND-OR plane)** selects the expected digit from the stored passcode: 8 AND gates and two 4-input OR trees produce `E1 E0`.
3. **Two XNOR gates** compare bit by bit:
   ```
   Eq1 = XNOR(I1, E1)
   Eq0 = XNOR(I0, E0)
   ```
4. **One AND gate** combines them:
   ```
   MATCH = AND(Eq1, Eq0)
   ```

**Worked example:** the lock expects **B (01)** and you press **D (11)**.

| Bit | Pressed | Expected | XNOR |
|---|:--:|:--:|:--:|
| first | 1 | 0 | `Eq1 = 0` |
| second | 1 | 1 | `Eq0 = 1` |

`MATCH = AND(0, 1) = 0` → **wrong digit**.

### 4. Memory and next-state logic
- **5 D flip-flops**: `Q2 Q1 Q0` (state) and `W1 W0` (strikes).
- All five share the clock edge enabled by `K`, and a **clear** input driven by Admin Reset.
- Next-state and strike gates are listed in [Boolean equations](#boolean-equations).
- `ACT = NOT(Q2)` gates the whole next-state and strike logic: when `ACT = 0` (UNLOCK or LOCKOUT) the lock simply holds.

> Note: in UNLOCK and LOCKOUT the encoder, MUX, and comparator **still compute** `MATCH`. It is ignored only because `ACT = 0` blocks it downstream.

### 5. Lock / alarm outputs
```
UNLOCK       = AND(Q2, NOT Q0)    (state 100)
ALARM        = AND(Q2, Q0)        (state 101)
Strike 1 LED = OR(W1, W0)
Strike 2 LED = W1
Strike 3 LED = AND(W1, W0)
```

---

## Boolean equations

Definitions:

```
M     = MATCH
ACT   = NOT(Q2)                 (lock is still checking digits)
L2    = W1 · NOT(W0)            (exactly two strikes so far)
wrong = ACT · NOT(M)            (a wrong press this clock)
```

State flip-flops:

```
Q2⁺ = Q2 + ACT · ( M · Q1 · Q0  +  NOT(M) · L2 )
Q1⁺ = ACT · M · ( Q1 ⊕ Q0 )
Q0⁺ = Q2 · Q0  +  ACT · ( M · NOT(Q0)  +  NOT(M) · L2 )
```

Strike counter:

```
W0⁺ = W0 ⊕ wrong
W1⁺ = W1 + wrong · W0
```

**Reading the equations in words**
- `Q2⁺`: Q2 goes high when the 4th digit is correct (`S3` with a match) or when a wrong press lands with two strikes already (3rd strike). Once high, it stays high.
- `Q1⁺ / Q0⁺`: a 2-bit counter that advances only on a correct press, falls back to `00` on a wrong press, and `Q0` additionally holds `1` in LOCKOUT.
- `W1⁺ W0⁺`: a 2-bit counter that counts only wrong presses.

Hand-traced against every transition in the state table (all correct advances, resets, lockout, and terminal holds).

---

## The simulator app

> 🚀 **Try it now:** [safelocks.netlify.app](https://safelocks.netlify.app/)

### Main lock card
| Control | Behaviour |
|---|---|
| **A / B / C / D** | Press a digit. |
| **Progress dots** | How many digits you have entered correctly so far. |
| **Strike shields** | 0–3 strikes. |
| **Tour** pill | Turns on the step-by-step walkthrough. |
| **Sound** pill | Mute or unmute feedback sounds. |
| **Gear** | Change the secret code (disabled during LOCKOUT). |
| **Admin Reset** | Clears everything and returns to S0. Always available. |
| **Lock Again** | Re-locks after a successful unlock. Enabled only in UNLOCK. |

### How It Works panel
Five colour-coded blocks (**Buttons**, **Encoder**, **Comparator & MUX**, **Memory**, **Lock / Alarm**). Click a block to see its real gates, wires coloured by live value, and a truth table with a **"← You are here"** marker on the current row. After you press a button, the diagram briefly shows the pre-clock values so you can see what the gates saw. A **View full circuit map** button opens the whole design with pan and zoom.

**Wire conventions**

| Wire | Look |
|---|---|
| Logic **1** | Solid, thick, emerald, glowing, with a `1` badge |
| Logic **0** | Thin, dashed, cool grey, with a `0` badge |
| Strikes and lockout | Red (reserved for these only) |

### The Tour (walkthrough)
Turn on **Tour**, press a button, and the app replays that single press in 8 steps using the **real** values:

| # | Step | What you learn |
|:--:|---|---|
| 1 | You pressed a button | Which letter, and that one press = one tick of the clock |
| 2 | Did a key really get pressed? | The `K = OR(A,B,C,D)` signal |
| 3 | Turning your button into numbers | The encoder: `I1`, `I0` |
| 4 | What does the lock expect? | Decoder + MUX pick the expected digit `E1 E0` |
| 5 | Compare | Two XNORs + AND produce `MATCH` (optional **Predict first** quiz) |
| 6 | Decide what happens next | `ACT`, `L2`, and the values waiting at the flip-flop D inputs |
| 7 | The clock tick | The press is committed; flip-flops latch `Q⁺ → Q`, `W⁺ → W` |
| 8 | The result | Output decode gates and a one-sentence recap |

> **Important:** the tour traces a **real** press. Step 7 commits it through the same code path as a normal press, so a wrong digit really adds a strike. Pressing **Cancel** before step 7 leaves the lock untouched. While a tour is open, the keypad, Lock Again, and the gear are disabled (Admin Reset still works).

Extras: **Back / Next / Play (auto-advance) / Skip to end**, glossary `?` tooltips on technical terms, and a collapsible bottom sheet on phones.

---

## Gate Guide

Click **Gate guide** (or tap any gate symbol in a diagram) to open a themed popup for each of the six elements: **NOT, AND, OR, XOR, XNOR, D flip-flop**. Every page contains:

1. **Definition** with an everyday analogy
2. **Block diagram** with standard (distinctive-shape) and IEEE/IEC rectangular symbols
3. **Boolean expression** with a plain-English "read it as"
4. **Complete truth table** with the live row highlighted
5. **Logic circuit** with live wires, plus a **NAND-only (universal gate)** version
6. **Try it** playground: flip inputs, watch the output lamp and circuit react
7. **Where SafeLock uses it**: links straight to the relevant circuit block

The D flip-flop page includes a **gated D latch** and a **master–slave** edge-triggered build, with both a `Tick rising edge` button and a `CLK 0/1` toggle that shows which latch is currently open.

| Gate | Expression | NAND-only build |
|---|---|---|
| NOT | `Y = A'` | 1 NAND (inputs tied) |
| AND | `Y = A · B` | 2 NANDs |
| OR | `Y = A + B` | 3 NANDs |
| XOR | `Y = A ⊕ B = A·B' + A'·B` | 4 NANDs |
| XNOR | `Y = (A ⊕ B)' = A·B + A'·B'` | 5 NANDs (XOR + inverter) |
| D flip-flop | `Q⁺ = D` at the rising edge of CLK | master–slave latches |

> The inputs named `A` and `B` inside the Gate Guide are generic gate inputs, not the keypad buttons.

---

## Self-tests

A **"Gate-Level Hardware Self-Test"** panel at the bottom of the app runs **9 automatic checks** on load:

- **Checks 1–7** exercise the core gate-level circuit (see `runSelfTests()` in `src/logic/gates.ts`).
- **Check 8, "Walkthrough commit matches a normal press":** from every state, for every button, verifies that staging a press with the read-only evaluator does **not** mutate `Q` or `W`, that the `Q⁺ / W⁺` values shown in step 6 equal the latched values after the commit, and that the result is identical to a direct normal press.
- **Check 9, "Gate Guide gates are correct":** verifies every truth-table row for NOT/AND/OR/XOR/XNOR, that every NAND-only circuit equals its gate for all inputs, and that the master–slave flip-flop changes `Q` **only** on a `0 → 1` clock edge.

All nine must pass.

---

## Tech stack and project structure

**Stack:** React + TypeScript, Tailwind CSS, `lucide-react` icons, **Poppins** (UI text) and **JetBrains Mono** (bits and equations). Created with Google AI Studio and deployed on Netlify.

The gate logic is **pure TypeScript with zero React dependencies**, so it can be tested and reasoned about on its own.

```text
.
├── src/
│   ├── App.tsx                      # Main lock card, header, tour toggle, self-test footer
│   ├── logic/
│   │   ├── gates.ts                 # The real circuit: gates, flip-flops, evaluateCombinational(), runSelfTests()
│   │   └── guideGates.ts            # Pure helpers for the Gate Guide (gates, NAND-only builds, master–slave D-FF)
│   └── components/
│       ├── HowItWorks.tsx           # Five-block overview panel
│       ├── BlockDetailView.tsx      # Zoomed block view with live truth tables
│       ├── FullCircuitView.tsx      # Pan-and-zoom full circuit map
│       ├── WalkthroughStepper.tsx   # 8-step guided tour
│       ├── GateGuideModal.tsx       # Gate Guide popup
│       ├── SecretCodeModal.tsx      # Change-passcode dialog
│       └── RealValueBadges.tsx      # Shared pills, badges, tooltips, SVG wire badges
├── docs/                            # Design notes (planned: K-map derivations)
└── README.md
```

> Folder and file names above reflect the app's main modules; adjust them if your repository layout differs.

**Architecture notes**
- **One engine, no duplicated logic:** the Tour stages a press with the read-only `evaluateCombinational()` and commits through the *same* function a normal press uses.
- **Snapshots, not guesses:** every diagram and table reads wire values from the engine's snapshot, never from hard-coded cases.
- **Isolated sandbox:** the Gate Guide's *Try it* playground uses its own helpers (`guideGates.ts`) and never touches the lock's state.

---

## Getting started

### Option 1: use the live demo

<div align="center">

<a href="https://safelocks.netlify.app/">
  <img src="https://img.shields.io/badge/%E2%96%B6%20Open%20SafeLock-safelocks.netlify.app-8b5cf6?style=for-the-badge&logo=netlify&logoColor=white" alt="Open SafeLock in your browser" height="44" />
</a>

</div>

### Option 2: run it locally

**Prerequisites:** Node.js 18+ and npm.

```bash
# 1. Clone
git clone https://github.com/ananthakrishnanr/SafeLock.git
cd SafeLock

# 2. Install dependencies
npm install

# 3. Run in development
npm run dev

# 4. Build for production
npm run build
```

Open the local URL printed in the terminal.

> If your project was exported from Google AI Studio, follow the run instructions in its generated project files. The commands above assume a standard Vite-style setup.

### Quick start in the app
1. Press **B, D, A, C** to unlock.
2. Press a wrong digit three times to trigger **LOCKOUT**, then use **Admin Reset**.
3. Switch on **Tour**, press any button, and click **Next** through the 8 steps.
4. Open **How It Works** and click **Comparator & MUX**.
5. Open the **Gate Guide** and try the D flip-flop playground.

### Changing the passcode
Click the **gear**, pick the four digits (and colours), and save. The gear is disabled during LOCKOUT. The new code appears in *How It Works* and in the MUX truth table.

---

## Design decisions

| Decision | Why |
|---|---|
| **6 states in 3 flip-flops, with Q2 as a "finished" flag** | Lets one signal (`ACT = NOT Q2`) freeze all next-state logic in terminal states, and makes the lower two bits a clean counter. |
| **Cumulative strikes** | Simple and realistic; reset only by Lock Again or Admin Reset. |
| **`K` as clock-enable** | Distinguishes button A (`00`) from "no press", and makes presses discrete clock events. |
| **Tour traces a real press** | Teaches the true behaviour of the clock edge; Cancel before step 7 leaves the lock untouched. |
| **Passcode hidden on the lock card** | A lock that displays its own code defeats the point. |
| **Separate colours for meaning** | Emerald = wire is 1; red = strikes/lockout only; each block and each gate has its own palette so colours never carry two meanings. |
| **Shape and text, not colour alone** | `1`/`0` badges on every wire, dashed zero-wires, solid letter badges. |

---

## Building it with real hardware

The design maps directly onto standard **74HC** logic. A suggested parts list:

| Function | Suggested part |
|---|---|
| NOT gates | 74HC04 |
| AND gates | 74HC08 (2-input), 74HC11 (3-input) |
| OR gates | 74HC32 (2-input); build the 4-input ORs as small trees, or use a 74HC4075 (triple 3-input OR) |
| XOR gates | 74HC86 |
| XNOR | 74HC86 followed by a NOT, or a dedicated XNOR part |
| D flip-flops (×5) | 74HC74 (dual D flip-flop), 3 chips |
| Inputs | 4 push buttons, each **debounced** (RC + Schmitt trigger such as 74HC14, or an SR latch) |
| Outputs | LEDs with resistors for UNLOCK, ALARM, and 3 strikes; optional buzzer |
| Reset | Push button wired to the flip-flop clear inputs (the 74HC74 clear pin is **active low**, so use a pull-up resistor and have the button pull it to ground) |

Notes:
- Buttons **must be debounced**, otherwise one press can generate several clock edges.
- The clock for the flip-flops should be the **debounced `K`** signal.
- The unused states `110` and `111` are not reachable in normal operation (see below).

---

## Known limitations and future work

- **Unused states `110` / `111`.** They cannot be reached normally, but a power glitch could land the machine there. With the current equations they do **not** freeze: `110` lights the UNLOCK LED immediately (since `UNLOCK = Q2 · NOT Q0`) and drops into `100` (UNLOCK) on the next key press, while `111` drops into `101` (LOCKOUT). A fix is to change the `Q0` equation to `Q0⁺ = Q2 · (Q1 + Q0) + ACT · ( M · NOT(Q0) + NOT(M) · L2 )` so both illegal states fall into LOCKOUT, and to decode `UNLOCK = Q2 · NOT Q1 · NOT Q0` so `110` never lights the unlock LED.
- **Simultaneous presses.** The OR-based encoder merges two held buttons into a wrong code. An "exactly one button" check would ignore multi-press.
- **Strikes are cumulative.** A consecutive-wrong-attempts variant is an alternative design.
- **K-map write-up.** The equations are verified against the state table; a full K-map derivation document is a planned addition under `docs/`.
- **Logisim / Digital model.** A schematic rebuild of the circuit for classroom use.
- **Lockout timer.** A timed lockout instead of admin-only reset.

---

## Course mapping

| Course topic | Where it appears |
|---|---|
| Logic gates, universal gates | Gate Guide, NAND-only constructions |
| Boolean algebra and simplification | [Boolean equations](#boolean-equations) |
| Encoders, decoders | Encoder block, 2-to-4 step decoder |
| Multiplexers | 4-to-1 AND-OR MUX that picks the expected digit |
| Comparators | XNOR + AND equality comparator |
| Latches and flip-flops | Gated D latch, master–slave D flip-flop, 5-bit memory |
| Finite state machines | State diagram, state table, Moore machine design |
| Sequential circuit design | Next-state logic and clocked state register |

---

## FAQ

**Why does the lock need a key-detect signal `K`?**
Button A encodes as `00`, the same as "nothing pressed". `K = OR(A,B,C,D)` is the signal that a real key was pressed, and it enables the clock.

**Why XNOR for the comparison?**
XNOR outputs 1 when its inputs are equal. Two XNORs plus an AND give a 2-bit equality check.

**Why 3 flip-flops for 6 states?**
Two flip-flops give 4 states; three give up to 8. We use 6.

**Is the Tour a preview?**
No. It traces a real press, so step 7 changes the real lock. Use **Cancel** before step 7 if you only want to look.

**What happens in UNLOCK and LOCKOUT when I press a button?**
The encoder, MUX, and comparator still compute, but `ACT = NOT(Q2) = 0` blocks the result from reaching the flip-flops, so nothing changes.

**Is this real hardware?**
It is a simulation of a gate-level design that could be built from 74HC chips with debounced buttons.

**Where can I try it?**
At [safelocks.netlify.app](https://safelocks.netlify.app/). No install or sign-up is needed.

---

## Contributing, license, and credits

Issues and pull requests are welcome. If you change anything in `src/logic/`, please make sure all **9 self-tests** still pass.

**License:** MIT

**Author:** Ananthakrishnan R · Department of CYS, AVV Chennai

**Acknowledgements**
- Course: **24CYS104, Computer Hardware and System Essentials**
- Built with React, Tailwind CSS, Lucide icons, Poppins, and JetBrains Mono
- Prototyped in Google AI Studio

<div align="center">

<br />

<a href="https://safelocks.netlify.app/">
  <img src="https://img.shields.io/badge/%F0%9F%94%90%20Try%20SafeLock-Live%20Demo-10b981?style=for-the-badge&logo=netlify&logoColor=white" alt="Try the SafeLock live demo" height="40" />
</a>

</div>
