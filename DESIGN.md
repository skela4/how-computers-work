---
version: alpha
name: Spec Sheet
description: Warm-grey engineering spec sheet. Monospace, hairlines, ink black, one lime signal; amber and blue are reserved for electricity.
colors:
  primary: "#161616"
  secondary: "#55554f"
  muted: "#636360"
  line: "#c9c9c3"
  neutral: "#e7e7e3"
  surface: "#f4f4f1"
  accent: "#b6e01f"
  current: "#a87400"
  glow: "#ffd400"
  electron: "#1a5fd0"
  danger: "#a8402f"
  ok: "#1e6e2b"
  on-primary: "#e7e7e3"
  on-accent: "#161616"
typography:
  display:
    fontFamily: ui-monospace, SF Mono, Menlo, monospace
    fontSize: 46px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.02em"
  body-md:
    fontFamily: ui-monospace, SF Mono, Menlo, monospace
    fontSize: 13px
    lineHeight: 1.4
    letterSpacing: "0.02em"
  label-caps:
    fontFamily: ui-monospace, SF Mono, Menlo, monospace
    fontSize: 10px
    fontWeight: 400
    letterSpacing: "0.12em"
rounded:
  none: 0px
  sm: 2px
spacing:
  xs: 4px
  sm: 8px
  md: 14px
  lg: 24px
components:
  page:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.none}"
    padding: 8px
  tab:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-caps}"
    padding: 6px
  divider:
    backgroundColor: "{colors.line}"
    textColor: "{colors.primary}"
  tab-active:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.none}"
    padding: 8px
  button-success:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
  meta:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.muted}"
    typography: "{typography.label-caps}"
  wire-live:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.current}"
  bulb-lit:
    backgroundColor: "{colors.glow}"
    textColor: "{colors.primary}"
  electron-dot:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.electron}"
  label-off:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.danger}"
  label-on:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ok}"
---

## Overview

The course looks like a technical spec sheet for a small machine: warm grey paper,
ink-black monospace text, hairline rules, corner crop marks. Calm and precise, never
cute. Each interactive page is one screen (no scrolling) on both a phone and a laptop.
The reference pages are `relay3d.html` (CLICK · Unit 07) and `watch.html`.

## Colors

- **Primary (#161616):** ink. Text, symbols, rules, the main button.
- **Secondary / Muted (#55554f, #636360):** labels, meta lines, hints.
- **Line (#c9c9c3):** hairline dividers between rows and tabs.
- **Neutral (#e7e7e3):** the paper. **Surface (#f4f4f1):** a slightly lighter panel.
- **Accent lime (#b6e01f):** the one signal colour: "pressed", "selected", "done". Rare.
- **Electricity only:** amber `current` (#a87400) for wires carrying current, yellow `glow` for a lit
  bulb, blue `electron` for moving electron dots. Never use these for UI chrome.
- **Danger / OK:** red and green only for OFF/ON labels and the + / − of a battery.
- Wires and electron dots are thick graphics, so they need 3:1 contrast, not 4.5:1
  (the linter warns on `wire-live`; that warning is expected).

## Typography

One monospace family everywhere. Hierarchy comes from size and case:
a huge bold display word (CLICK, CIRCUIT), small UPPERCASE letter-spaced labels for
meta, tabs and spec rows, plain 13px body text for explanations.

## Layout

- Full-height column, max 960px, safe-area padding. Order: meta line → display title →
  sub line → content → stage → panels → tab bar at the bottom (thumb reach).
- Stage (the 3D view or the board) takes all spare height.
- Rows of facts are spec rows: label left (muted), value right, hairline below.

## Elevation & Depth

No shadows, no cards floating. Depth is made with hairlines and the crop marks
(12px corner brackets) around the sheet and the stage.

## Shapes

Square corners (0–2px). Circles only for things that are round in reality (bulbs, dots).

## Components

- **Tab bar:** equal cells split by hairlines, top rule in ink, each cell has a tiny
  number line (`01`) above an uppercase name. Active = ink text + 2px ink bar on top.
- **Primary button:** ink block, paper text. Turns lime when the thing succeeded.
- **Task panel:** number + name in caps, one plain sentence of goal, progress squares.
- **Status line:** one or two plain sentences saying what happens and why.

## Do's and Don'ts

- **Do** explain in plain words; one idea per sentence.
- **Do** keep every interactive page to one screen on phone and laptop.
- **Do** give clear feedback when something works (lime, glow), not only a ✅ in text.
- **Don't** use icons without a text label.
- **Don't** use amber, yellow or blue for anything that is not electricity.
- **Don't** add rounded cards, gradients or drop shadows.
