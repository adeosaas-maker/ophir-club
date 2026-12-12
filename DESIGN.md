---
name: Ophir Club
description: A gallery for Africa's finest homes and cars, each hung alone on a white wall with its label.
colors:
  wall: "#F4F4F1"
  wall-alt: "#EAEAE5"
  field-white: "#FFFFFF"
  ink: "#141414"
  label-grey: "#5E5E5A"
  hairline: "#D9D9D4"
  image-ground: "#E2E2DD"
  action-indigo: "#1B3A6B"
  after-hours-wall: "#17181A"
  after-hours-alt: "#1E1F22"
  after-hours-text: "#ECECE8"
  after-hours-label: "#A6A6A0"
  after-hours-hairline: "#34363A"
  after-hours-indigo: "#A9BEE6"
  after-hours-on-indigo: "#0E1A30"
typography:
  display:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(44px, 5.4vw, 84px)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(32px, 3.4vw, 48px)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  feature-title:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(30px, 3vw, 44px)"
    fontWeight: 400
    lineHeight: 1.08
  category-title:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.1
  listing-title:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "21px"
    fontWeight: 400
    lineHeight: 1.2
  lead:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  wall-label:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  price:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    fontFeature: "tnum"
  note:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  field-label:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.08em"
rounded:
  none: "0px"
  r: "2px"
spacing:
  label-gap: "14px"
  card-gap: "32px"
  row-gap: "48px"
  section: "96px"
  gutter: "clamp(28px, 6vw, 88px)"
  content-max: "1232px"
components:
  button-primary:
    backgroundColor: "{colors.action-indigo}"
    textColor: "{colors.field-white}"
    rounded: "{rounded.r}"
    padding: "0 24px"
    height: "52px"
  search-submit:
    backgroundColor: "{colors.action-indigo}"
    textColor: "{colors.field-white}"
    rounded: "{rounded.none}"
    padding: "0 28px"
    height: "64px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    padding: "0 20px"
    height: "48px"
  button-ghost-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.wall}"
  save-button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    size: "44px"
  search-field:
    backgroundColor: "{colors.field-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
  wall-label:
    textColor: "{colors.ink}"
    typography: "{typography.wall-label}"
    padding: "14px 0 0"
    width: "360px"
  listing-photo:
    backgroundColor: "{colors.image-ground}"
    rounded: "{rounded.none}"
---

# Design System: Ophir Club

## Overview

**Creative North Star: "The Gallery"**

Ophir Club is a gallery, not a classifieds board. Each home or car is hung alone on a cool white wall, and next to it sits a museum label that states what it is, where it is, how big it is and who vouches for it. The visitor reads the photograph first and the label second; nothing is ever painted over the picture. The world deliberately refuses the category default of a full-bleed photo carousel with a headline laid across it.

The materials are few and fixed: gallery-white walls, ink type, a label grey, hairline rules, and one deep indigo that only ever means "do something". Headlines and the names of works are set in Gloock; every other word is Hanken Grotesk. Corners are square. Dark mode is the gallery after hours: charcoal walls, the same labels, a paler indigo.

Scope of this record: the homepage (`index.html`) is the only rebuilt surface. Every other page already inherits the tokens at the top of `assets/style.css` and the shared header, footer, card and magazine layers, but has not yet been composed in this world. Treat their current layouts as legacy, not as precedent.

**Key Characteristics:**
- Photographs stand alone; text sits below or beside them, never on them.
- A wall label (1px ink rule on top, 14px gap, then title, facts, price, note) is the signature unit.
- One indigo, reserved for actions and the verified seal.
- Square corners: 0 on photographs and the search cluster, 2px on standalone controls.
- Flat walls; depth comes from rules and tone, not shadows.
- Everything that is a sample says so, in plain words.

## Colors

A near-monochrome gallery: cool white, ink and grey, with a single indigo for actions.

### Primary
- **Action Indigo** (#1B3A6B): the filled Search and Subscribe buttons, `.btn`, the focus ring, text caret, selection highlight, the Premium badge text and the verified seal. Exposed as `--indigo`, `--btn` and `--accent` in light mode. In dark mode actions use **After-hours Indigo** (#A9BEE6) with **On-indigo** text (#0E1A30).

### Neutral
- **Gallery Wall** (#F4F4F1): page background (`--bg`), header background, and `theme-color`.
- **Wall Alt** (#EAEAE5): alternate bands and hover fills (`--alt`, `--hover`).
- **Field White** (#FFFFFF): inside of inputs and the search cluster (`--field`).
- **Ink** (#141414): all text (`--text`), the 1px rules of wall labels and fields, the inverted "Buying from abroad" band, and the footer (`--ink`).
- **Label Grey** (#5E5E5A): secondary text: specs, notes, field labels, dates, leads (`--muted`).
- **Hairline** (#D9D9D4): quiet dividers between sections, inside field clusters and above price rows (`--line`).
- **Image Ground** (#E2E2DD): placeholder behind photographs while they load (`--img`).
- **After-hours** palette (dark): wall #17181A, alt #1E1F22, text #ECECE8, label #A6A6A0, hairline #34363A.

### Named Rules
**The One Indigo Rule.** Indigo means action. It fills at most one control per view (the search or subscribe submit) and otherwise appears only as focus, selection, Premium text and the verified seal. Never use it for headings, decoration, links in running text or backgrounds.

**The Single Ink Rule.** The footer and the inverted band use the same ink as the type (#141414 via `--ink` / `--text`); do not introduce a second near-black.

## Typography

**Display Font:** Gloock (Georgia, serif fallback), weight 400 only. A high-contrast display serif for headlines and the names of works.
**Body Font:** Hanken Grotesk (system-ui fallback), weights 400, 500 and 600 loaded (300 also loaded, unused on the homepage). Everything that is not a headline or a title: labels, specs, prices, forms, navigation, buttons.

### Hierarchy
- **Display** (400, clamp(44px, 5.4vw, 84px), line-height 1.02, -0.015em, `text-wrap: balance`): the homepage H1 only. On phones clamp(38px, 10.5vw, 52px).
- **Headline** (400, clamp(32px, 3.4vw, 48px), 1.08, -0.01em): section H2s (`.h2.serif`).
- **Feature title** (400, clamp(30px, 3vw, 44px), 1.08): lead magazine article title.
- **Category title** (400, 30px, 1.1): category tiles.
- **Listing title** (400, 21px, 1.2): the work's name on a card, "Title · Place".
- **Lead** (400, 17px, 1.6, max 62ch, Label Grey): section intros.
- **Body** (400, 16px, 1.55): default text.
- **Wall label** (400, 15px, 1.55; title line 600): hero label and trust labels (trust `dt` 600 17px).
- **Price** (600, 17px, tabular figures).
- **Note** (400, 14px, Label Grey): sample notes, pre-launch line, magazine meta.
- **Field label** (600, 12px, 0.08em, uppercase, Label Grey): the caption inside an input cell ("Where", "Type", "Email address"). This is the only tracked uppercase the system allows; the footer column headings (12px, 0.2em, uppercase in markup) are inherited legacy, not a pattern.

### Named Rules
**The Two Voices Rule.** Gloock for headlines and names of works; Hanken Grotesk for everything else, including prices, specs, buttons and navigation. Gloock is never bold, never body text, never a button.

**The Sentence Case Rule.** Meta lines (category and date, specs) are sentence case in Label Grey, set below the title. No spaced capitals above headings.

## Layout

- Container: content column max 1232px plus a gutter of clamp(28px, 6vw, 88px) each side (`.wrap`).
- Section rhythm: 96px top and bottom (`.section`). Hero: 40px top, 72px bottom.
- Hero: two columns, photograph left (1.05fr) and side column right (1fr), gap clamp(32px, 5vw, 72px). Photograph 4:5, min 520px, max `100vh - 170px`. Side column stacks H1, wall label, search, pre-launch line with 32px gaps.
- Grids: listings 3 columns, 48px row gap, 32px column gap; categories 3 columns, 32px gap; trust 1fr / 2fr with labels in a 2-column grid (40px by 48px).
- Section dividers are hairlines drawn to the content column width, not edge to edge (`calc(100% - 2 * var(--gutter))`).
- Breakpoints: at 960px hero, trust, abroad and newsletter go to one column, listings to two, hero photo becomes 4:3. At 640px everything is single-column; on phones the hero reorders to H1, search, pre-launch line, photograph, label so search stays in thumb reach; the listings become a horizontal snap rail (cards 82% wide). Category nav scrolls horizontally below 1100px with a fade mask.

## Elevation & Depth

The gallery is flat. Walls, cards and the header carry no shadow and no blur (the header is a solid `--bg` band with a hairline bottom border). Depth comes from 1px rules and tone: ink rules mark labels and active controls, hairlines mark quiet divisions, and one inverted ink band carries the "Buying from abroad" steps.

**Shadow Vocabulary**
- `--shadow` (light `0 18px 40px rgba(20,20,20,0.12)`, dark `0 18px 40px rgba(0,0,0,0.4)`): dropdown panels (`.dd-panel`) only, because they float over content.

**The Flat Wall Rule.** If an element sits on the wall, it has no shadow. Only floating menus lift.

## Shapes

- Photographs: 0 radius, cropped with `object-fit: cover` to 4:5 (hero, cards), 3:2 (categories) or 4:3 (magazine).
- Standalone controls (`.btn`, `.btn-ghost`, save button, inputs, dropdown triggers): 2px (`--r`), visually square.
- The search cluster and newsletter form: 0 radius, a single 1px ink border around the whole cluster, hairlines between cells, submit flush to the edge.
- Rules: 1px Ink above wall labels and trust labels; 1px Hairline above the card price row and between sections.
- Exception carried from the shared header: `.icon-btn` (theme toggle, menu, close) is still circular at 50%; it renders without a fill so the circle is invisible.

## Components

### Wall label (signature)
The museum label next to a work. 1px Ink top border, 14px padding-top, max 360px wide, 15px/1.55 Hanken. Lines in order: title (600, link, underlines on hover), facts ("Place · size · rooms"), price (tabular), then a note in 14px Label Grey stating the sample status ("Sample listing · illustrative photo"). Never placed over the photograph. Trust points reuse the same anatomy as a `dl` (title 600 17px, text Label Grey, max 46ch).

### Listing card
The photograph, then its label underneath. Photo 4:5, no radius, nothing on it: no badges, no save button, no gradient. Below: title in Gloock 21px/1.2 with 14px top margin ("Title · Place", whole card clickable via a stretched link); spec line in Hanken 15px Label Grey with tabular figures; a price row with 10px top margin, a Hairline above and 10px padding, price 600 17px left and the save button right; badges as a plain 13px Label Grey text line joined by " · " (Premium in indigo 600); agency logo or verified seal last.

### Save button
Square outline, 44px by 44px, 1px Hairline border, 2px radius, transparent, 20px heart stroke 1.5. Hover: border turns Ink. Pressed (`aria-pressed="true"`): heart filled.

### Search cluster
A tab row (Real estate / Cars / Rentals) above one bordered box. Tabs: 44px high, 18px side padding, 15px Label Grey; the checked tab gets an Ink border on three sides, Field White fill, 600 Ink text, and overlaps the box by 1px. The box: grid 1.7fr / 1fr / auto, 1px Ink border, Field White; each cell 12px by 16px with a field label over a 17px borderless input; focus draws a 2px indigo underline inset. Submit: indigo fill, white 600 16px, 0 radius, 64px high (56px on phones), 28px side padding; hover brightness(1.18). The newsletter form is the same cluster with one field.

### Buttons
- **Primary** (`.btn`): indigo, white 600 15px, 52px min height, 0 24px, 2px radius; hover brightness(1.15). Use only when it is the single action in view.
- **Ghost** (`.btn-ghost`): transparent, 1px Ink border, 48px (44px in the header), 0 20px; hover inverts to Ink fill and wall-colour text.
- **Text link** (`.link-u`): underline 1px, offset 5px, current colour; hover thickens to 2px. No opacity fades and no press-scale anywhere.

### Category tile
Photo 3:2, then a Gloock 30px name and a 15px Label Grey subline. Hover underlines the name. Each tile uses its own photograph, never one shown for another subject on the page.

### Magazine grid
Lead article left (1.15fr), four items right in a 2 by 2 grid. Photograph first, text below, never overlaid. Lead: 4:3 photo, 16px gap, Gloock title, then meta, then summary in Label Grey. Items: 4:3 photo, title 17px 500, then meta. Meta is "Category · Date" in 14px Label Grey sentence case, always under the title.

### Steps band
Inverted Ink band. Numbered list with Gloock 34px counters in a 56px column, title 600 18px, text at 72% wall colour, rows separated by 26% wall-colour rules.

### Navigation
Header is a solid wall band, sticky, hairline below. Logo in Gloock 30px. Category links at 44px tap height, 28px apart; the current page has a 1px underline offset 8px. "Sell with us" plain link, theme toggle, and a ghost "Log in or sign up". Footer: Ink band, four columns, hairline-coloured rule (#2E3034) drawn to the content column above the bottom row.

## Do's and Don'ts

### Do:
- **Do** set every photograph alone, with its title, facts and price below or beside it (the wall label or card label).
- **Do** keep indigo (#1B3A6B, dark #A9BEE6) for the one filled action in view, focus, selection, Premium text and the verified seal.
- **Do** use Gloock 400 for headlines and names of works, Hanken Grotesk for everything else, with prices in tabular figures.
- **Do** keep corners square: 0 on photographs and form clusters, 2px (`--r`) on standalone controls.
- **Do** draw a 1px Ink rule above a label and a 1px Hairline (#D9D9D4) above a price row or between sections, aligned to the content column.
- **Do** label every sample in plain words next to it ("Sample listing · illustrative photo", "Sample listings" beside the grid heading, the pre-launch line under search). Never present sample content as real inventory.
- **Do** put meta (category, date, specs) below the title, in sentence case, 14 to 15px Label Grey.

### Don't:
- **Don't** put text, badges, buttons, gradients or scrims on a photograph.
- **Don't** use indigo for headings, decorative fills, backgrounds or more than one filled button per view.
- **Don't** add rounded cards, pill buttons or soft radii beyond 2px.
- **Don't** add drop shadows or blur to anything that sits on the wall; only dropdown panels use `--shadow`.
- **Don't** place spaced-capital kickers or eyebrows above headlines; tracked uppercase is limited to field labels inside inputs.
- **Don't** introduce a second near-black; footer and inverted band use Ink (#141414).
- **Don't** reuse a photograph for a different subject on the same page (category tiles each have their own); the hero work may reappear only as its own listing card.

## Open items (not system rules)

- **Photo truth (resolved 2026-12-12):** the production sample listing a1 was retitled "Land Rover Defender 110 · Abidjan" (1997, 64,000 km, Voitures de collection) to match its photograph. Its price is still under review. Rule: a label always names the object in the photo.
- **Legacy CSS:** the `body[data-overlay-header]` rules (transparent header over a hero photo, around lines 482 to 518 of `assets/style.css`) remain but are unused; they contradict this world and should not be revived.
- **Unrebuilt pages:** all pages other than the homepage inherit these tokens but still carry older compositions, including the `.eyebrow` class (spaced capitals) on four HTML pages and older uppercase `.mag-date` defaults that the homepage overrides. Rebuild them to this document rather than matching them.
- **Dark-mode inverted band:** `.g-abroad` uses `var(--text)` as background, so after hours it inverts to a light band; confirm when dark mode is reviewed.
