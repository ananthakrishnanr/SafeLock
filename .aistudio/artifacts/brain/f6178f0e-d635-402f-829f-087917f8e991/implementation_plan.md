# SafeLock — Full Visual QA & Layout Remediation Plan

This plan delivers a comprehensive visual QA and CSS layout pass across every screen, modal, truth table, pill badge, and circuit diagram in SafeLock from 320 px mobile viewports through 1280 px desktop viewports and enlarged browser font sizes, while keeping all lock logic, gate equations, security rules, and the 9 hardware self-tests completely unchanged.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> **Visual-Only Scope & Root-Cause Architecture**
> - **Zero Logic or Test Changes**: The gate engine, state machine equations, security rules, wire snapshots, and all 9 self-tests remain 100% untouched.
> - **Fix at the Shared Component Root**: Shared pill, badge, tooltip, and SVG wire-badge primitives are hardened at the root so every truth table, card header, stepper view, and circuit diagram inherits non-wrapping, properly aligned layouts automatically.
> - **Compact `SvgBitBadge` Sizing & Dense Diagram Clearance**: Plain `0` and `1` wire pills stay compact (`22 px` wide), while labeled pills scale proportionally using `Math.max(22, text.length * 7.8 + 14)` without a 42 px floor. All dense schematics (Comparator, Memory, Full Circuit View, and 4-NAND/5-NAND networks) are checked for coordinate clearance, nudging pill positions where needed so no pill touches a gate, another pill, or a wire junction.
> - **Confirmed D Flip-Flop Table Clarity Fix**: In the D Flip-Flop Characteristic Truth Table, the single wrapping pill `"Q holds (0)"` is replaced with a non-wrapping **`Q holds`** pill paired with a separate small live pill (**`now 0`** or **`now 1`**) that reflects the real stored value of `Q`.

---

### 1. Overview & Core Concept

- **What It Does**: Eliminates text wrapping inside pills, uneven multi-line table headers, awkward mid-parenthesis line breaks, floating row badges, cramped SVG wire pills, and undersized mobile tap targets across the entire SafeLock application.
- **Target Audience / Persona**: Students and learners exploring digital logic gates, truth tables, and sequential flip-flop memory across phones (320 px–414 px), tablets (768 px), and desktops (1024 px–1280 px+), including users with increased browser text size.
- **Key Value**: Every truth table, live bit badge, and interactive schematic reads cleanly at a glance without clipped text, shifting row baselines, or accidental horizontal page scrolling.

---

### 2. User Experience & Visual Design

- **Key User Flows & Screen-by-Screen Visual Audit Fixes**:
  1. **Shared Pills, Badges & Tooltips (Root Primitives)**:
     - *Non-Wrapping Pills*: All bit pills, letter-code badges, state badges, and strike badges enforce `inline-flex items-center justify-center whitespace-nowrap shrink-0 leading-none` with a minimum height of `24 px` and balanced horizontal padding so text never wraps onto two lines or spills outside rounded borders.
     - *Pinned `"← You are here"` Badge*: Styled as a non-wrapping, right-aligned status pill (`inline-flex items-center whitespace-nowrap shrink-0`) placed inside a consistent `flex items-center justify-between gap-3` container in the final column of every truth table so it never wraps inconsistently below text.
     - *Glossary `?` Tooltip*: Enlarged hit target (`min-w-[24px] min-h-[24px]`) and viewport-safe popover positioning so definitions never clip off 320 px screen edges.
     - *SVG Wire Bit Badges (`SvgBitBadge`)*: Unlabeled `0` and `1` pills remain compact at `22 px` wide (`20–24 px` range), and labeled pills use `Math.max(22, text.length * 7.8 + 14)` (unless an explicit `width` prop is passed) so short pills never crowd dense diagrams while longer labels have clean horizontal padding.
  2. **Gate Guide Modal (All 6 Gate Tabs & 7 Sections)**:
     - *Section (d) D Flip-Flop Characteristic Table*:
       - Replaces `"Q holds (0)"` with two side-by-side non-wrapping pills inside a `flex items-center gap-1.5 whitespace-nowrap` container: **`Q holds`** plus a separate live pill **`now 0`** / **`now 1`** tracking the real value of `Q`.
       - Adds `whitespace-nowrap align-middle` to all table header cells (`Clock`, `Input D`, `Q(next)`, `What Happens in Memory`) and deliberate column widths so `"Input D"` never wraps to two lines while neighboring headers stay on one line.
       - Wraps parenthesized clock transitions in non-breaking spans (`<span className="whitespace-nowrap">(0&nbsp;&rarr;&nbsp;1&nbsp;&uarr;)</span>` and `<span className="whitespace-nowrap">(0,&nbsp;1,&nbsp;or&nbsp;&darr;)</span>`) so line breaks occur only between words, never inside parentheses or arrows.
     - *Section (d) Combinational Truth Tables (NOT, AND, OR, XOR, XNOR)*:
       - Applies `whitespace-nowrap align-middle` to all header cells, `align-middle` to all body cells, explicit column widths, and right-aligned `"← You are here"` badges.
     - *Section (c) Boolean Expressions & Section (f) "Try It" Playground*:
       - Adds horizontal scroll/wrap protection on long Boolean equations at 320 px and enforces `min-h-[42px] whitespace-nowrap shrink-0` on all input and clock toggle buttons.
     - *Section (e) 4-NAND XOR & 5-NAND XNOR Schematics*:
       - Nudges internal `n1` and `XOR` wire badge coordinates so each badge sits centered on its horizontal wire segment with clear separation from vertical wire splits and NAND output bubbles.
  3. **How It Works Panel, 5 Block Detail Views & Full Circuit View**:
     - *All 6 Block Truth Tables (Buttons, Encoder, 4:1 MUX, 16-Row Comparator, Memory Next-State, Lock/Alarm & Strike Shields)*:
       - Enforces `whitespace-nowrap align-middle` on all `<th>` headers, `align-middle` on all `<td>` cells, deliberate column proportions, and isolated `overflow-x-auto` containers so wide tables scroll smoothly inside their card without causing horizontal page scroll.
       - Wraps parenthesized state and strike codes (`(S0 = 000)`, `(UNLOCK = 100)`, `(LOCKOUT = 101)`, `(W = 00)`) in `whitespace-nowrap` spans to prevent mid-parenthesis line breaks.
       - Right-aligns `"← You are here"` consistently in the final column of every table.
     - *Dense SVG Schematics Audit (Comparator, Memory & Full Circuit View)*:
       - Checks every `SvgBitBadge` coordinate against adjacent gate bodies, other pills, and wire bends in the 4:1 MUX, 2-Bit XNOR Comparator, 5-Flip-Flop Memory diagram, and Full Circuit View, nudging badge coordinates where necessary so zero overlap occurs.
     - *Navigation & Zoom Controls*:
       - Ensures `Back to blocks`, `Prev`, `Next`, `Show the maths`, `View full circuit`, `Gate guide`, and pan/zoom controls all meet a `40 px` minimum height (`min-h-[40px] whitespace-nowrap shrink-0`).
  4. **Walkthrough Stepper (All 8 Steps & Mobile Bottom Sheet)**:
     - *Header & Footer Controls*: Enforces `min-h-[40px] whitespace-nowrap shrink-0` on `Predict first`, `Peek lock`/`Expand`, `Close`/`Cancel`, `Back`, `Play`/`Pause`, `Skip to end`, and `Next`/`Done`, with clean flex wrapping at 320 px.
     - *Step 6 & Step 7 Comparison Cards*: Adds `min-w-0` to grid and flex children so state and strike badges never overflow card containers on 320 px phones.
  5. **Main Lock Card, Secret Code Modal & Self-Test Footer**:
     - *Main Card Header*: Ensures `Tour`, `Sound`/`Muted`, and `Settings` gear buttons maintain `40×40 px` minimum tap targets (`min-h-[40px] min-w-[40px]`) and stay on a single line at 320 px.
     - *Progress & Strikes Bar*: Adds `whitespace-nowrap shrink-0` to both indicator groups so dots and shields remain cleanly aligned.
     - *Secret Code Modal*: Ensures `40 px+` tap targets on the close button, 4 digit slots, colour picker buttons, and footer actions with `flex-wrap` safety at 320 px.
     - *Self-Test Footer*: Uses responsive row layout (`flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3`) with `whitespace-nowrap` on the monospace detail string so all 9 checks display without truncation on narrow screens.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Retains the existing warm educational sandbox palette (`#FFFDF9` cards over the deep navy `#0B1120`–`#1E1B4B` backdrop), existing block theme accents (Teal, Sky, Amber, Violet, Pink), and existing 6-gate palette (Slate, Orange, Cyan, Fuchsia, Indigo, Deep Blue).
  - *Typography & Hierarchy*: Keeps `Poppins` for headings and prose, and `JetBrains Mono` (`tabular-nums`) for bits, wire labels, and Boolean expressions.
  - *Accessibility & Motion*: Maintains $\ge 4.5:1$ text contrast across all headers, pills, and table rows, $\ge 40\text{px}$ tap targets on interactive controls, and full `prefers-reduced-motion` (`motion-safe:`) compliance.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Separate `"Q holds"` and `"now 0"` / `"now 1"` Pills in the D Flip-Flop Table**
  - *Chosen Approach*: Display a primary **`Q holds`** pill alongside a distinct compact live pill (**`now 0`** or **`now 1`**) inside a non-wrapping flex cell.
  - *Why*: Eliminates the two-line pill clipping seen in `"Q holds (0)"` and makes it immediately obvious to learners that `Q` holds whatever bit is currently stored rather than always outputting `0`.
  - *Alternatives Considered*: Widening the single `"Q holds (0)"` pill; rejected because learners still misread `"Q holds (0)"` as a fixed constant `0`.
- **Decision 2: Compact Plain `0`/`1` Wire Pills + Coordinate Nudging in Dense Schematics**
  - *Chosen Approach*: Keep plain `0`/`1` `SvgBitBadge` pills at `22 px` width and scale labeled pills via `Math.max(22, text.length * 7.8 + 14)`, paired with targeted coordinate nudging on tight wire segments in Comparator, Memory, Full Circuit View, and 4/5-NAND diagrams.
  - *Why*: Preserves compact, uncluttered wire indicators in dense multi-gate schematics while ensuring longer labels (`Q2+:0`, `E·W0:0`, `A'·B':1`) never touch their capsule border or neighboring wire junctions.
  - *Alternatives Considered*: Enforcing a 42 px minimum width on all SVG badges; rejected because it bloats plain `0`/`1` pills and crowds dense circuit diagrams.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                 Shared Visual Primitives (Root Remediation)                  │
│  • BitPill / LetterBitsBadge / StateWordsBadge / StrikeWordsBadge            │
│    -> inline-flex items-center whitespace-nowrap shrink-0 min-h-[24px]       │
│  • YouAreHereBadge -> right-aligned in final table column justify-between    │
│  • SvgBitBadge -> 22px for plain 0/1; Math.max(22, len*7.8+14) when labeled  │
└───────────────┬──────────────────────────────┬───────────────────────────────┘
                │                              │
                ▼                              ▼
┌───────────────────────────────────┐  ┌───────────────────────────────────────┐
│      Gate Guide Modal Tables      │  │   How It Works & Walkthrough Tables   │
│  • Single-line headers (nowrap)   │  │  • All 6 Block Truth Tables aligned   │
│  • Deliberate column widths       │  │  • Non-breaking (S0 = 000) / (W = 00) │
│  • Non-breaking (0 → 1 ↑) spans   │  │  • Consistent right-aligned badge     │
│  • [Q holds] + [now 0/1] pills    │  │  • Dense SVG pill clearance verified  │
└───────────────────────────────────┘  └───────────────────────────────────────┘
```

- **Data Model & State**: Zero changes to circuit state, flip-flop storage, combinational evaluation, or local Gate Guide playground state. All visual fixes consume existing live props (`wireSnapshot`, `latchedSnapshot`, `dffSlaveQ`, `selfTestResults`).
- **Interactive Component & State Mapping**:
  - Toggling `Input D`, `CLK 0/1 Toggle`, or `Tick rising edge` in the D Flip-Flop playground updates `dffSlaveQ` (`0` or `1`), which immediately updates the separate **`now 0`** / **`now 1`** pill next to **`Q holds`** and moves the right-aligned **`← You are here`** badge to the matching characteristic row.
  - Final delivery includes a grouped screen-by-screen summary of all fixes, an explicit list of any visual aspects that could only be verified via static coordinate/CSS analysis rather than a live browser render, and confirmation that all **9 self-tests** pass.
