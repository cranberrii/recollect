---
name: Recollect
description: Search by meaning over your own saved links.
colors:
  amber: "#F59E0B"
  amber-bright: "#FBBF24"
  amber-ink: "#B45309"
  amber-highlight: "#FDE68A"
  sage-ink: "#3E4D3E"
  sage-wash: "#E3E7E3"
  stone-ground: "#FAFAF9"
  paper: "#FFFFFF"
  stone-hairline: "#E7E5E4"
  stone-quiet: "#A8A29E"
  stone-muted: "#78716C"
  stone-secondary: "#57534E"
  stone-ink: "#1C1917"
  stone-hairline-dark: "#292524"
  stone-night: "#0C0A09"
typography:
  display:
    fontFamily: "Fraunces, ui-serif, Georgia, serif"
    fontSize: "clamp(3rem, 4.2vw, 3.75rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Fraunces, ui-serif, Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Fraunces, ui-serif, Georgia, serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.625
  body-lead:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: 1.5
  mono-query:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
rounded:
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  chip-gap: "10px"
  panel: "16px"
  card: "20px"
  card-loose: "32px"
  gutter: "24px"
  gutter-wide: "40px"
components:
  button-primary:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.stone-night}"
    typography: "{typography.label}"
    rounded: "{rounded.xl}"
    padding: "0 28px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.amber-bright}"
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.stone-secondary}"
    rounded: "{rounded.xl}"
    padding: "10px 16px"
  input-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.stone-ink}"
    rounded: "{rounded.xl}"
    padding: "10px 14px"
  query-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.stone-ink}"
    typography: "{typography.mono-query}"
    rounded: "{rounded.xl}"
    padding: "14px 16px"
  link-chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.stone-muted}"
    rounded: "{rounded.full}"
    padding: "0 14px"
    height: "36px"
  link-chip-lit:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.stone-night}"
    rounded: "{rounded.full}"
    padding: "0 14px"
    height: "36px"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.stone-ink}"
    rounded: "{rounded.2xl}"
    padding: "{spacing.card}"
  category-tag:
    backgroundColor: "{colors.sage-wash}"
    textColor: "{colors.sage-ink}"
    rounded: "{rounded.md}"
    padding: "4px 10px"
  nav-item:
    textColor: "{colors.stone-secondary}"
    rounded: "{rounded.xl}"
    padding: "10px 12px"
  nav-item-active:
    backgroundColor: "{colors.stone-ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.xl}"
    padding: "10px 12px"
---

# Design System: Recollect

## Overview

**Creative North Star: "The Reading Room Card Catalogue"**

Recollect is a warm, quiet room of saved things. The ground is pale stone in light mode and near-black stone in dark mode; content sits on white paper cards with hairline stone borders. Almost everything is low-contrast and calm, so the one thing the product has found for you can be lit in amber and read at a glance.

Three typefaces split the work by voice. Fraunces, a soft optical-size serif, names things: the wordmark, page headings, bookmark titles. DM Sans carries the interface and reading text. JetBrains Mono speaks for the machine: domains, the search query, match scores. Depth is ambient and small: soft shadows at rest, a lifted shadow when something responds or is surfaced.

Both light and dark themes are first-class (class-based `dark`), and every surface, border and text color has a paired dark value. Motion is short and settles with a long exponential tail; reduced-motion users get the final state with no transitions.

**Key Characteristics:**
- Warm stone neutrals (Tailwind stone values) on light and dark grounds.
- One amber voice for the primary action and the found item.
- Sage for AI-assigned categories.
- Serif names, sans interface, mono machine output.
- White paper cards, hairline borders, rounded 12-16px corners.
- Soft-at-rest, lifted-on-response elevation.

## Colors

A warm stone neutral scale carries almost every pixel; amber is the single accent and sage marks categories.

### Primary
- **Lamplight Amber** (amber / accent-500): the solid fill of the primary button, the lit chip in the link wall, the toggle "on" track, the text caret and the search icon on focus. Hover and lit-state brightening uses **Bright Amber** (amber-bright / accent-400). Text on an amber fill is always near-black stone, never white.
- **Amber Ink** (amber-ink / accent-700): amber as text on light grounds: match scores, link hovers, badges. Dark mode uses accent-400 for the same roles.
- **Highlighter Amber** (amber-highlight / accent-200): text selection in light mode (accent-700 with white text in dark mode). Accent-50/100 washes back badges and the focus ring halo on search inputs.

### Secondary
- **Herbarium Sage** (sage-ink on sage-wash, sage-700 / sage-100): AI-assigned category tags. In the dashboard list they are full pills on sage-50 with a sage-200 hairline; on the landing card they are 6px-rounded tags on sage-100. Dark mode: sage-900 background, sage-200/400 text.

### Tertiary
- **Slate Ink** (ink scale, Tailwind slate): used only to tint one stat tile in the dashboard quick stats. Not a general-purpose color.

### Neutral
- **Stone Ground** (stone-ground / surface-50): page background, light mode.
- **Night Stone** (stone-night / surface-950): page background, dark mode, and the text color on amber fills.
- **Paper** (paper / white): cards, inputs, panels, sidebar, the resting link chip (at 70% opacity). Dark mode equivalent is stone-ink (surface-900).
- **Hairline Stone** (stone-hairline / surface-200; stone-hairline-dark / surface-800 in dark): every card, input and chip border; dividers use surface-100.
- **Quiet Stone** (stone-quiet / surface-400): icons, placeholders, dates, the quietest metadata.
- **Muted Stone** (stone-muted / surface-500): secondary captions, resting chip text, the guest-limit note.
- **Secondary Stone** (stone-secondary / surface-600): body copy under headings, nav item text.
- **Stone Ink** (stone-ink / surface-900): headings and primary text in light mode; active nav pill fill.

### Named Rules
**The One Lit Thing Rule.** A solid amber fill marks the one primary action or the one found item on screen. Navigation selection does not use amber fill; it uses an inverted stone pill with an amber icon.

**The Warm Stone Rule.** Neutrals come from the surface (stone) scale. Cool grays are not used for grounds, text or borders.

**The Dark Text on Amber Rule.** Amber fills carry near-black stone text (surface-950), which is what keeps the amber button and lit chip legible.

## Typography

**Display Font:** Fraunces (with ui-serif, Georgia, serif), weights 400-700, optical size 9-144
**Body Font:** DM Sans (with ui-sans-serif, system-ui, sans-serif), weights 400-700
**Label/Mono Font:** JetBrains Mono (with ui-monospace, monospace), weights 400-500

**Character:** A soft, slightly wonky serif gives names a bookish warmth; DM Sans keeps the interface plain and geometric; the mono marks anything the system computed or typed.

### Hierarchy
- **Display** (700, clamp(3rem, 4.2vw, 3.75rem) on desktop, 2.4rem on mobile, 1.02, tight tracking, balanced wrap): the landing headline only.
- **Headline** (600, 1.25-1.5rem, tight tracking): page and card headings (login card heading, "Your Bookmarks").
- **Title** (600, 1rem-1.125rem, leading-snug): bookmark titles in list cards and the enriched card; the sidebar wordmark.
- **Body** (400, 0.875rem, leading-relaxed): summaries and descriptions. **Body lead** (400, 1.125rem, leading-relaxed, max ~34rem): the one paragraph under a display headline.
- **Label** (500-600, 0.875rem): buttons, nav items, form labels, links. A 0.625rem (`2xs`) size exists for tiny badges.
- **Mono** (400, 11px; 12px in list cards; 13px/18px in the query field): domains, match scores ("89% match", tabular numerals), search queries, the "example library" caption.

### Named Rules
**The Serif Names Things Rule.** Fraunces is for names: the wordmark, headings and bookmark titles. Body text, buttons and labels stay in DM Sans.

**The Mono Is the Machine Rule.** URLs, domains, queries and scores are set in JetBrains Mono so the reader can tell system output from prose.

## Layout

**Landing:** at 1024px and up, a full-bleed link wall sits behind the page below a 80px header; the text column takes 40% (min 30rem) on solid ground, top-padded 12vh. The wall is masked by `.wall-fade` (transparent up to 41% of the width, opaque from 55%, plus a 2rem top fade). Below 1024px the column stacks first and the wall follows at 28rem tall with only the top fade. Page gutters are 24px, or 40px from 640px up.

**Dashboard:** fixed sidebar of 256px (64px collapsed) from 768px; below that it becomes an off-canvas drawer (288px) behind a hamburger. A sticky 64px header with a translucent white ground and backdrop blur. Content is capped at 72rem (max-w-6xl) with padding stepping 12px, 16px, 24px across breakpoints. Bookmarks stack in a single-column grid with 16px gaps.

**Login:** a single centred card, max 24rem wide, under the logo.

**Rhythm:** a 4px-based Tailwind scale. Recurring steps are 10px between wall chips (46px row pitch: 36px chip plus gap), 16px panel padding, 20px card padding (12px on mobile list cards), 32px on the login card, and 24-32px between landing blocks.

## Elevation & Depth

A hybrid: tonal layering does most of the work (paper on stone, hairline borders), and small, very diffuse shadows add lift. Shadows are low-opacity black, never colored, except the single amber glow on the sidebar logo tile hover.

### Shadow Vocabulary
- **Soft** (`box-shadow: 0 2px 8px -2px rgba(0,0,0,0.05), 0 4px 16px -4px rgba(0,0,0,0.08)`): resting inputs, the search panel, the query field, the primary button, the active nav pill and segment, logo tiles.
- **Lifted** (`box-shadow: 0 4px 12px -2px rgba(0,0,0,0.08), 0 8px 24px -4px rgba(0,0,0,0.12)`): hovered cards (with a 2px rise), hovered primary button, dropdown menus, the lit chip and the enriched card.
- **Glow** (`box-shadow: 0 0 24px -4px rgba(245,158,11,0.3)`): the sidebar logo tile on hover only.

### Named Rules
**The Soft at Rest, Lifted on Response Rule.** Resting surfaces get Soft or nothing; Lifted is reserved for hover, open menus, and what the product has just surfaced.

## Shapes

Rounded, friendly corners in steps: 6px for small tags and badges, 8px for icon tiles, favicons, pagination and segment buttons, 12px for buttons, inputs, nav items and menus, 16px for cards and panels. Full pills are used for link chips, dashboard category pills, count badges, toggles and status dots. Borders are 1px hairlines in Hairline Stone. Favicons and avatars sit in 8px-rounded tiles with a 1px stone ring.

## Components

### Buttons
Confident but quiet: one filled amber button per view, with everything else outline or text.
- **Shape:** gently rounded (12px).
- **Primary:** Lamplight Amber fill, near-black semibold 15px text, 48px tall, 28px horizontal padding, Soft shadow.
- **Hover / Focus:** brightens to accent-400 and rises to Lifted; presses down 1px on active; 200ms transitions of background, shadow and transform. Focus uses the shared focus ring (2px accent-400 at 50% with a 2px ground-colored offset).
- **Outline (secondary):** white (surface-800 in dark mode) with a hairline border, medium 14px stone text, 10px by 16px padding; hover adds a stone-50 fill and Soft shadow (the "Continue with Google" button).
- **Text link with arrow:** semibold 14px stone-800, turning amber-ink on hover while the arrow slides 2px right ("Create an account").
- **Icon buttons:** 6-8px padding, quiet stone icon, stone-100 fill on hover.

### Chips
- **Link chip (landing wall):** a 36px full pill, white at 70% with a hairline border, 13px stone-500 title, a 6px stone-300 dot, and an 11px mono domain in stone-400.
- **Lit state:** Lamplight Amber fill and border, near-black semibold title, near-black dot, Lifted shadow, risen 2px and scaled to 1.04. While a search runs, unmatched chips dim to 30% opacity.
- **Category tag:** sage-wash with sage-ink medium 12px text. Dashboard list: full pill on sage-50 with sage-200 border. Search-matched categories use the amber equivalent (accent-50, accent-700, accent-200 border) with a sparkle icon.
- **Badge:** 10px semibold accent-700 on accent-100, 4px radius ("Upgrade", "Soon").

### Cards / Containers
- **Corner Style:** 16px.
- **Background:** Paper (surface-900 in dark mode).
- **Shadow Strategy:** none or Soft at rest; Lifted on hover (list cards rise 2px over 300ms) or when surfaced (enriched card).
- **Border:** 1px Hairline Stone.
- **Internal Padding:** 20px (12px on mobile list cards), 32px on the login card.

### Inputs / Fields
- **Style:** 12px radius, hairline border, white or stone-50 ground, 14px text, Quiet Stone placeholder and leading icon.
- **Focus:** the border turns accent-400 with a 2px accent-100 halo and the leading icon turns amber (search and add-URL fields); login fields use the shared focus ring.
- **Query field (landing, display only):** paper, hairline, Soft shadow, 12px radius, 13px mono text, and a 1px amber caret that blinks on a 1.1s stepped cycle (steady when reduced motion is on).
- **Error:** red-600/700 text (red-400 in dark mode), with a small red dot inline in the search panel.

### Navigation
- **Sidebar nav item:** 12px radius, 10px by 12px padding, medium 14px stone-600 text with a quiet stone icon; hover fills stone-100.
- **Active:** inverted pill (stone-900 fill with white text; white with stone-900 text in dark mode), Soft shadow, amber icon.
- **Group header:** the collapsible "Collections" header is the one place for 12px semibold uppercase wide-tracked stone-400 text.
- **Segmented control:** a stone-100 tray with 4px padding; the active segment is white with Soft shadow and an amber icon.
- **Pagination:** 36px 8px-rounded cells; the current page is an inverted stone cell.
- **Mobile:** the sidebar slides in as a 288px drawer over 300ms.

### Enriched Card (signature)
The found bookmark: a paper card with 16px radius, hairline border, Lifted shadow and 20px padding, up to 23rem wide. It holds a Fraunces 18px title with a mono amber-ink "NN% match" score on the right, a mono domain below, a 14px relaxed summary, then sage tags. It appears just below the lit chip, its height snapped to whole 46px wall rows, entering over 500ms with the out-expo ease (fading in, dropping 12px into place, scaling from 95% and losing a small blur).

### Brand Tile
The logo is a white Fraunces bold "R" on an amber tile with a diagonal gradient (accent-400 to accent-600), 8-12px rounded, next to the bold Fraunces wordmark.

## Do's and Don'ts

### Do:
- **Do** keep one solid amber fill per view: the primary action, or the one item the product found.
- **Do** put near-black stone (surface-950) text on amber fills, and use accent-700 (accent-400 in dark mode) when amber is text.
- **Do** set domains, queries and match scores in JetBrains Mono, with tabular numerals for scores.
- **Do** give every color a paired `dark:` value; grounds are surface-50 and surface-950.
- **Do** use Soft at rest and Lifted on response, with paper cards on hairline stone borders.
- **Do** ease spatial and state changes with out-expo (`cubic-bezier(0.16, 1, 0.3, 1)`), 500-700ms for reveals and 200ms for controls, and honor `prefers-reduced-motion` by showing the final state.
- **Do** use the shared focus ring on every interactive element.

### Don't:
- **Don't** use Tailwind's default `amber-*`, `gray-*` or `slate-*` names where `accent-*`, `surface-*` or `ink-*` exist; the values may match, but the system's names are the contract.
- **Don't** set body copy, buttons or labels in Fraunces, or headings and titles in DM Sans.
- **Don't** put white text on amber.
- **Don't** use colored shadows; the only exception is the amber glow on the logo tile hover.
- **Don't** put small uppercase tracked labels above headings. Uppercase tracking belongs only to the sidebar's collapsible group header.
