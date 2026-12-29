# Airbnb design study

> Reference only. We use the principles in here, not the look. Our own look is defined in [frontend/AGENTS.md](../frontend/AGENTS.md#interface) and `frontend/src/app/globals.css`.

A study of how Airbnb's web product is designed, and how to apply the same thinking in our frontend (Next.js 16, React 19, Tailwind v4).

**Source and date.** Measured on 29 December 2026 from the public pages `airbnb.co.in/` (home), `/s/Goa--India/homes` (search results), `/host/homes` (marketing) and `/help`, plus the main stylesheet those pages load (`core-guest-spa`, about 1.9 MB of CSS, 731 design tokens).

**How to read the evidence.** Each claim is one of three kinds:

| Label | Meaning |
|---|---|
| **Measured** | Read directly from Airbnb's CSS or HTML. Values are exact. |
| **Inferred** | My reading of why the measured values are what they are. |
| **Background** | From Airbnb's own public design writing, not from this scrape. |

**Limits of this study.** The pages were fetched as server HTML, without running JavaScript. The homepage arrives as a loading skeleton, so listing content, scroll-driven behaviour and gesture logic were not observed running. Where a behaviour is driven by script, I report the CSS that supports it and say so.

**What to copy and what not to.** Copy the system: scales, ratios, timing, structure, rules. Do not copy the brand: the Rausch pink, the Airbnb Cereal typeface (proprietary), the Bélo logo and the illustrated category icons belong to Airbnb. Section 12 gives a token set with our own brand slot.

---

## 1. Ideology

**Background.** Airbnb's Design Language System (DLS) was described publicly in 2016 with four principles. They still explain most of what the CSS shows.

| Principle | Meaning | Where it shows in the measurements |
|---|---|---|
| Unified | Every piece belongs to one whole. No one-off components. | 731 shared tokens. Component styles reference tokens, almost never raw values. |
| Universal | Works for every culture, language and ability. | Logical CSS properties, right-to-left gradient variants, reduced-motion rules, forced-colours rules. |
| Iconic | Bold and focused. Says one thing clearly. | One brand colour, used sparingly. Near-black text on white. Photos carry the page. |
| Conversational | Motion and wording that feel alive and human. | A spring-based motion system with 40 named springs. |

**Inferred.** Five working rules follow from the measurements:

1. **Content is the interface.** The page is white, text is near-black, borders are light grey. The only saturated colour on a listing page is in the photographs and one call to action. The chrome steps back so the content is what you look at.
2. **Brand colour is rare, so it means something.** The ordinary primary button is dark grey (`#222222`). The pink gradient is kept for the single most important action on a screen, such as Search or Reserve.
3. **Soft, physical surfaces.** Large corner radii (12 to 32px), layered shadows, blurred translucent materials and subtle inner highlights make controls look like objects you can press.
4. **Motion explains, it does not decorate.** Things enter slowly enough to follow and leave fast enough to get out of the way. Elements that persist across a navigation morph from the old position to the new one.
5. **Decisions are made once.** A designer or engineer picks from a named scale. There is no free choice of font size, radius, shadow or duration.

---

## 2. Token architecture

**Measured.** Tokens are CSS custom properties in three tiers.

| Tier | Example | Count on home |
|---|---|---|
| Primitive (raw scale) | `--palette-grey400: #DDDDDD` | about 110 colour primitives |
| Semantic (role and state) | `--palette-border-secondary: #DDDDDD` | 104 background, 53 text, 40 border, 37 icon |
| Component (a component's public API) | `--dls-button_background_hover` | 20 for button, 26 for icon |

Semantic names follow one grammar: `palette-{surface}-{role}-{state}`, where surface is `bg`, `text`, `border` or `icon`. Examples: `palette-text-secondary`, `palette-bg-primary-hover`, `palette-border-secondary-invalid`, `palette-icon-primary-disabled`.

Component tokens follow `--{component}_{property}_{state}`. A variant does not rewrite the component's CSS. It sets these variables. A small button and a large button are the same rules with different values of `--dls-button_padding-top`, `--dls-button_font-size` and `--dls-button_border-radius`.

**Inferred.** This is the most important structural idea to take. A component is written once against its own variables, and every size, tone and context is a set of variable overrides. It keeps variants cheap and stops them drifting apart.

**Rule for us.** Components use semantic tokens only. Primitives are referenced only inside the token file.

---

## 3. Colour

**Measured.** All values are exact.

### Neutral scale

| Token | Value | Main use |
|---|---|---|
| grey0 | `#FFFFFF` | Page and card background |
| grey100 | `#F7F7F7` | Secondary background, hover on white |
| grey200 | `#F2F2F2` | Interactive fill, disabled fill |
| grey300 | `#EBEBEB` | Dividers, skeleton fill |
| grey400 | `#DDDDDD` | Default border |
| grey500 | `#C1C1C1` | Disabled text and icons |
| grey600 | `#8C8C8C` | Tertiary text, placeholder |
| grey700 | `#6C6C6C` | Secondary text |
| grey800 | `#515151` | Quaternary text |
| grey900 | `#3F3F3F` | Hover on dark fill |
| grey1000 | `#222222` | Primary text, primary button, focus ring |
| grey1100 | `#000000` | Hover on primary text |

Text is `#222222`, not black. Pure black appears only as a hover or selected state.

### Brand

| Token | Value | Use |
|---|---|---|
| rausch (600) | `#FF385C` | Logo, brand fill |
| rausch700 | `#DA1249` | Brand text, icons and borders (darker, for contrast on white) |
| product-rausch | `#E00B41` | Product accents |
| Brand gradient | `linear-gradient(to right, #E61E4D 0%, #E31C5F 50%, #D70466 100%)` | Top call-to-action button |
| Gradient hover | radial gradient centred on the pointer, `#FF385C` to `#BD1E59` | Same button on hover |

The brand scale has ten steps, from `#FFF5F6` to `#361A21`. Six other hues (blue, green, orange, purple, magenta, beige) have ten steps each and are used for avatars, charts and status tints.

### Status

| Role | Text or icon | Tint background |
|---|---|---|
| Success | `#038026` | `#E6F6E9` |
| Warning | `#EB6100` | none measured |
| Error | `#C13515` | `#FFF5F3` |
| Invalid input | `#D7251C` | `#FFE6E2` |
| Info and links | `#0D4DAA` | `#E8F3FE` |
| Active input line | `#318CF7` | none |

### States

**Measured.** State change is a small step along the neutral scale, not a new hue.

| Surface | Rest | Hover | Pressed or selected |
|---|---|---|---|
| White surface | `#FFFFFF` | `#F7F7F7` | `#F7F7F7` |
| Grey fill | `#F2F2F2` | `#EBEBEB` | `#EBEBEB` |
| Dark fill | `#222222` | `#3F3F3F` | `#000000` |
| Default border | `#DDDDDD` | `#222222` | `#222222` |

Scrims are black at 30% (primary) and 20% (secondary).

**Dark mode.** `prefers-color-scheme: dark` appears only twice in the stylesheet. The guest web product is effectively light-only, although dark elevation tokens exist.

---

## 4. Typography

**Measured.**

- Family: `'Airbnb Cereal VF', 'Circular', -apple-system, 'BlinkMacSystemFont', 'Roboto', 'Helvetica Neue', sans-serif`. One variable font file covers every weight.
- Weights: 400 (book), 500 (medium), 600 (semibold), 700 (bold). Medium 500 is the most used weight in the stylesheet.
- Letter spacing is `normal` on every style. The only exception is a `0.04em` "wide" option.
- Sizes are in `rem`, so they follow the user's browser setting.
- Each style is a fixed pair of size and line height, and the token is named after the pair.

| Group | Size / line height (px) | Weight |
|---|---|---|
| Display | 72/74, 60/68, 48/54, 40/44 | 600 |
| Title | 32/36, 26/30, 22/26 | 600 |
| Title small | 18/24, 16/20, 14/18 | 600 or 500 |
| Subtitle | 18/24, 16/22, 14/18 | 400 |
| Body (interface) | 18/24, 16/20, 14/18, 12/16, 11/15 | 400 |
| Body (paragraphs) | 18/28, 16/24, 16/22, 14/20 | 400 |
| Caption | 12/16 | 400 |
| Smallest | 10/12 | 400 |

Most used, in order: 14/18, then 16/20, then 12/16. The product is set mostly in 14px.

**Inferred.**

- Line height tightens as size grows: about 1.5 for paragraphs, 1.25 to 1.3 for interface text, 1.03 to 1.13 for display. Interface text and reading text have separate line heights at the same size (16/20 against 16/24).
- Hierarchy comes from weight and grey level more than from size. A listing card uses one size (roughly 14 to 15px) with a 500 or 600 title in `#222222` and 400 details in `#6C6C6C`.
- Headings use `text-wrap: balance` and paragraphs use `text-wrap: pretty` (both measured). Long text is cut with `-webkit-line-clamp` at 1, 2, 3 or 6 lines.

---

## 5. Space, shape and depth

### Spacing

**Measured.** Two scales, both on a 4px base.

| Scale | Values (px) | Use |
|---|---|---|
| Micro | 2, 4, 8, 12, 16, 24, 32 | Inside components |
| Macro | 16, 24, 32, 40, 48, 64, 80 | Between sections |

Most used gaps, in order: 8, 16, 12, 24. There is no 10px or 20px step in the token scale.

### Corner radius

**Measured.** Tokens: 4, 8, 12, 16, 20, 24, 28, 32px. Usage in order: 12, 8, 16, 24, 32, 20, 4, then full circle.

| Radius | Typical element |
|---|---|
| 4 | Checkboxes, tags |
| 8 | Small buttons, inputs |
| 12 | Standard buttons, menus, small cards |
| 16 to 20 | Cards and photos (card media is 20px) |
| 24 to 32 | Panels, modals (modal container is 32px) |
| 9999 or 50% | Pills, the search bar, avatars, icon buttons |

**Inferred.** Radius grows with the size of the element. An element nested inside another uses a smaller radius than its parent.

### Elevation

**Measured.** Level 0 is a border, not a shadow. Levels 1 to 5 each stack a faint 1px ring, a tight contact shadow and a wide ambient shadow.

```css
--elevation-0: 0 0 0 1px #DDDDDD inset;
--elevation-1: 0 0 0 1px rgb(0 0 0 / 2%), 0 2px 4px rgb(0 0 0 / 16%);
--elevation-2: 0 0 0 1px rgb(0 0 0 / 2%), 0 2px 6px rgb(0 0 0 / 4%), 0 4px 8px rgb(0 0 0 / 10%);
--elevation-3: 0 0 0 1px rgb(0 0 0 / 2%), 0 8px 24px rgb(0 0 0 / 10%);
--elevation-4: 0 0 0 1px rgb(0 0 0 / 2%), 0 4px 8px rgb(0 0 0 / 8%), 0 12px 30px rgb(0 0 0 / 18%);
--elevation-5: 0 0 0 1px rgb(0 0 0 / 2%), 0 6px 8px rgb(0 0 0 / 8%), 0 16px 56px rgb(0 0 0 / 18%);
```

Level 3 is the most used, including as the hover state of cards. Level 2 is next.

### Materials and edge effects

**Measured.** Translucent surfaces combine a tinted white with a background blur and a saturation boost.

| Material | Background | Backdrop filter |
|---|---|---|
| Extra thin | `rgba(218,218,218,0.40)` | `blur(8px) saturate(1)` |
| Thin | `rgba(240,240,240,0.50)` | `blur(36px) saturate(1.6)` |
| Regular | `rgba(250,250,250,0.72)` | `blur(24px) saturate(1.6)` |
| Thick | `rgba(240,240,240,0.86)` | `blur(12px) saturate(3)` |
| Extra thick | `rgba(255,255,255,0.925)` | `blur(16px) saturate(1.6)` |

Buttons and pills also carry an "edge effect": two inset shadows on pseudo-elements, a light one at the top blended with `plus-lighter` and a dark one at the bottom.

```css
/* "sharp" edge */
::before { box-shadow: inset 0 -1px 1px rgb(0 0 0 / 6%); }
::after  { box-shadow: inset 0.5px 0.5px 2.25px rgb(255 255 255 / 30%),
                       inset -0.5px 0.5px 2.25px rgb(255 255 255 / 30%);
           mix-blend-mode: plus-lighter; }
```

**Inferred.** This is what makes the controls look slightly raised and glassy. It is a finishing detail. Build the flat system first and add this last, if at all.

### Layering

**Measured.** Inside a component, `z-index` runs from -3 to 5. Global layers are fixed numbers: modal 2000, toast 2001 to 2003.

---

## 6. Layout and placement

### Breakpoints

**Measured.** Mobile first, all `min-width`.

| Breakpoint | Use count | Role |
|---|---|---|
| 375px | 3 | Larger phones |
| 744px | 14 | Tablet. The main switch from mobile to desktop layout. |
| 950px | 5 | Small laptop |
| 1128px | 3 | Desktop |
| 1440px | 4 | Large desktop |
| 1920px | 2 | Extra wide |

A second axis, `min-height: 480px`, is combined with the width queries so that a phone held sideways does not get the tall desktop header.

### Page frame

**Measured.**

| Property | Mobile | Tablet | Desktop | Extra wide |
|---|---|---|---|---|
| Side padding | 16px | 24px | 32px | 32px |
| Max content width | fluid | fluid | 1344px | 1824px |
| Header height | 80px | 80px | 96px | 96px |
| Header with category tabs | 124px | 124px | 149px | 149px |
| Tab row height | 40px | 40px | 65px | 65px |

Reading-width containers are narrower: 568px for small dialogs, about 704 to 848px for text pages.

### Results grid

**Measured.** The listing grid goes from 1 to 2, 3, 4 and 5 columns as width grows. The column count is a CSS variable changed by media queries. Row gap is always larger than column gap:

| Width | Column gap | Row gap |
|---|---|---|
| Small | 12px | 20px |
| Medium | 16px | 32px |
| Large | 24px | 40 to 48px |

Columns are written `repeat(n, minmax(0, 1fr))`, never `repeat(n, 1fr)`, so long text cannot stretch a column.

**Inferred.** The larger row gap groups each card's text with its own photo and separates it from the card below.

### Carousels

**Measured.** Horizontal lists show a fractional number of items so the next one is cut off at the edge: 1.2, 1.25, 1.5, 1.8, 2, 3, 3.2 or 4 visible items, depending on breakpoint. The item width is computed, not fixed:

```css
grid-auto-flow: column;
grid-auto-columns: max(240px, calc((100% - var(--gap) * (var(--visible) - 1)) / var(--visible)));
overflow-x: auto;
scroll-snap-type: x mandatory;   /* children: scroll-snap-align: start */
scrollbar-width: none;
overscroll-behavior-x: contain;
```

Edges fade out with a `mask-image` linear gradient about 24px wide.

**Inferred.** The cut-off item is the scroll hint. It replaces arrows on touch screens.

### Placement patterns

| Region | Placement (measured unless noted) |
|---|---|
| Header | Logo left, navigation tabs centre, account menu right. One `header`, one `nav`, one `main`. |
| Search bar | A pill in the centre of the header. Grid of `2fr / 1fr / 1fr / 2fr` segments (where, check in, check out, who) with 1px dividers. The submit button sits inside the right end. |
| Search results | List on the left, map on the right at desktop width. Map moves behind a toggle on mobile (inferred). |
| Card | Photo on top, text below. Title left, rating right on the same line (`minmax(0,1fr) max-content`). |
| Card overlays | Save (heart) top right of the photo. Badge top left. Pagination dots bottom centre. |
| Primary action on mobile | Fixed footer bar at the bottom, padded with `env(safe-area-inset-bottom)`. |
| Toast | 24px from the bottom on desktop. Above the 80px bottom bar on mobile. |
| Footer | Three link columns: Support, Hosting, Airbnb. |

---

## 7. Component thinking

### How a component is built

**Measured and inferred.** The pattern, taken from the button:

1. **One base, many variable sets.** Size, tone and state are variable overrides (section 2).
2. **Every state is designed.** For each of background, text, border and icon there is a rest, hover, active, focus, disabled, selected and invalid token.
3. **Hover only where hover exists.** Hover styles sit inside `@media (hover: hover)`, so touch screens do not get stuck hover states.
4. **Named container queries for layout.** Components such as the message panel and the action footer change layout based on their own width (`@container action-footer (width < 20rem)`), not the viewport.
5. **Containment.** Repeated items use `contain: paint style layout` to limit rendering work.

### Button

**Measured.**

| Size | Padding | Text | Radius | Min width | Resulting height |
|---|---|---|---|---|---|
| Small | 8px 12px | 12/16 | 8px | auto | 32px |
| Medium | 7px 15px + 1px border | 14/18 | 8px | 75px | 34px |
| Large | 13px 23px + 1px border | 16/20 | 12px | 112px | 48px |
| Pill | as above | as above | 9999px | as above | as above |

The individual values are measured. Which radius and min-width belong to which size is my grouping, because the stylesheet's class names are hashed.

Padding is reduced by 1px where there is a border, so bordered and filled buttons are the same outer size.

Tones, by priority: brand gradient (one per screen), dark filled (`#222222` with white text), outlined (white with a `#222222` border), tertiary (underlined text).

### Control sizes

**Measured.** The most used control heights are 32, 40 and 48px, then 44 and 56px. Touch targets have `min-width` and `min-height` of 44 or 48px. A 32px icon button draws its 32px circle on a pseudo-element while the button itself is larger.

### Card

**Measured.**

```
card            flex column, gap 8px (12px in some contexts)
  media         border-radius 20px, aspect-ratio 20/19, overflow hidden
  content grid  columns: minmax(0,1fr) max-content, row gap 2px
```

The card has no border, no background and no shadow at rest. The photo is the card. Image hover scale is 1.02 to 1.08.

### Focus

**Measured.** Focus uses `:focus-visible` and a double ring: 2px of the background colour, then 2px of near-black.

```css
box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 4px #222222;
```

Inside tight containers the ring is drawn inward: `inset 0 0 0 2px #222222`. Selected options (chips, radio cards) use the same idea: a 1px `#DDDDDD` border becomes a 2px `#222222` inset ring, so the element does not change size.

### Loading

**Measured.** The server sends a skeleton of the real layout (`shimmer-container`, 21 placeholder cards on home). Skeleton fill is `#EBEBEB`. The shimmer cycle is 1.35s to 1.7s. Above-the-fold images carry `fetchpriority="high"`. Images are served by width from a fixed ladder: 240, 320, 480, 720, 960, 1200px.

**Inferred.** The skeleton has the same dimensions as the loaded content, so nothing moves when the data arrives.

### Modal and sheet

**Measured.** Modal container radius is 32px. Small dialogs are 360px to 568px wide. The scrim behind uses the "regular" blurred material or a 30% black. Modal parts (dialog, close button, footer) each have their own `view-transition-name` so they animate separately.

---

## 8. Compaction: how components shrink

This is how the same component adapts to less room. There are two kinds: across breakpoints, and in response to scrolling.

### Across breakpoints (measured)

| Component | Wide | Narrow |
|---|---|---|
| Results grid | 5 columns, 24px gap | 1 column, 12px gap |
| Carousel | 4 visible items | 1.2 visible items |
| Header | 96px, tab row 65px | 80px, tab row 40px |
| Page padding | 32px | 16px |
| Search bar | Four segments in one pill | One summary pill that opens a full-screen search |
| Modal | Centred dialog, max width | Full-width sheet from the bottom (`slide-up-from-bottom`) |
| Toast | Bottom, 24px | Above the bottom bar, with safe-area padding |
| Navigation | Tabs in the header | Fixed bottom bar, 80px (inferred from toast offsets) |
| Category tab | Icon beside or above label, 65px row | Smaller icon, 40px row |

### On scroll (CSS measured, behaviour inferred)

The header has two states with separate test IDs: `big-search` (expanded, with labelled segments) and `little-search` (a compact pill with location, date and guests). The stylesheet names four header parts for the View Transitions API: logo, navigation, search bar and content. Each part animates from its expanded geometry to its compact geometry as one continuous morph, rather than one fading out and another fading in.

The trigger itself is in JavaScript and was not observed. The standard reading: scrolling down collapses to the little search, and clicking the little search expands it again.

### Rules behind the compaction (inferred)

1. **Remove labels before removing actions.** The compact search keeps all three values and drops the field labels.
2. **Change the container, keep the content.** A dialog and a bottom sheet hold the same body. Only the frame differs.
3. **Shrink the count, not the item.** Carousels and grids show fewer items at the same comfortable size. Cards have a 240px minimum width.
4. **Step values down one notch on the scale.** Padding 32 to 24 to 16, gap 24 to 16 to 12. Never an in-between value.
5. **Keep the element's identity.** The same element morphs between states, so the user never loses track of it.

---

## 9. Motion

### Easing curves

**Measured.**

| Token | Value | Use |
|---|---|---|
| Standard | `cubic-bezier(0.2, 0, 0, 1)` | Default for almost everything |
| Enter | `cubic-bezier(0.1, 0.9, 0.2, 1)` | Things appearing |
| Exit | `cubic-bezier(0.4, 0, 1, 1)` | Things leaving |
| Linear | `cubic-bezier(0, 0, 1, 1)` | Opacity only |

### Springs

**Measured.** Springs are defined as a pair: a `linear()` easing function that samples a spring curve, and the duration that goes with it. They are always used together. Values below are rounded to three decimals.

| Spring | Duration | Overshoot | Easing |
|---|---|---|---|
| Snappy | 294ms | none | `linear(0,0.193,0.480,0.697,0.834,0.913,0.956,0.979,0.991,0.997,1)` |
| Fast | 452ms | none | `linear(0,0.186,0.465,0.682,0.822,0.905,0.951,0.976,0.990,0.996,1)` |
| Standard | 584ms | none | `linear(0,0.158,0.415,0.630,0.780,0.875,0.932,0.964,0.982,0.992,0.997,1)` |
| Gentle / slow | 746ms | none | `linear(0,0.173,0.441,0.658,0.802,0.891,0.942,0.971,0.987,0.995,1)` |
| Fast, small bounce | 355ms | 1.1% | `linear(0,0.204,0.530,0.779,0.922,0.987,1.009,1.011,1.007,1.003,1)` |
| Standard, small bounce | 456ms | 1.1% | `linear(0,0.202,0.525,0.773,0.918,0.985,1.008,1.011,1.007,1.003,1)` |
| Medium bounce | 574ms | 4.4% | `linear(0,0.171,0.479,0.750,0.926,1.015,1.044,1.042,1.029,1.015,1.005,1)` |
| Fast, large bounce | 605ms | 15.7% | not copied here; used for playful moments only |

There are 40 spring tokens in total: four speeds (snappy, fast, standard, slow or gentle) by four bounce levels (none, small, medium, large).

### What animates, and for how long

**Measured.** Transitions always name the property. `transition: all` is not used.

| Property | Typical timing | Curve |
|---|---|---|
| `box-shadow` (hover, focus) | 200ms. This is the single most common transition. | Standard |
| `transform` (press, move) | 175 to 250ms, or a fast spring | Standard or spring |
| `opacity` | 80 to 150ms | Linear |
| `color`, `background-color`, `border` | 200 to 300ms | Standard |
| Layout position (`left`, `right` on a sliding indicator) | Snappy spring on the leading edge, bouncy spring on the trailing edge | Spring |

### Enter slow, exit fast

**Measured.** The same element uses different timings in each direction.

| Element | Enter | Exit |
|---|---|---|
| Search submit button | 250ms, spring | 75ms, linear |
| Trailing search button | 150ms | 75ms |
| Card header | 200ms | 100ms |
| Emoji reaction | 500ms, enter curve | 75ms, linear |
| Page cross-fade | 350ms, after a 50ms delay | 75ms |

**Inferred.** The exit is three to six times shorter than the entrance. The old content clears before the new content arrives, so the two never compete.

### Screen transitions

**Measured.** Navigation uses the View Transitions API heavily (over 400 `::view-transition-old` and `::view-transition-new` rules). Two named patterns:

- **Slide in and fade.** Forward navigation. The new screen comes in from 200 to 350px to the right while fading in. The old one moves the same distance left while fading out. 500 to 600ms, standard curve. Going back mirrors it.
- **Slide up from bottom.** Sheets and modals. Starts at `translateY(100%)`, or at `scale(0.8)` with zero opacity for the compact version. 500 to 667ms with a spring. The compact version takes 150ms.

Shared elements (logo, search bar, modal close button) have their own `view-transition-name` and morph independently of the screen.

### Feedback

**Measured.**

- **Press on a button.** It shrinks by 2px in each dimension, whatever its size: `scaleX((width - 2) / width) scaleY((height - 2) / height)`. A fixed pixel amount means a wide button and a small one give the same physical feedback. Simpler variants use `scale(0.98)`. The round search submit uses `scale(0.9)`.
- **Hover on a card or tile.** Elevation rises to level 3 over 200ms. Images scale by 1.02 to 1.08.
- **Hover on a small icon.** A 2px nudge, for example `translate(2px, -2px) rotate(13deg)` on a history arrow.
- **Stagger.** Opacity starts 75ms after the transform (`transform 150ms, opacity 150ms 75ms`).

### Reduced motion

**Measured.** Fifteen blocks use this query, which also covers slow displays such as e-ink:

```css
@media (prefers-reduced-motion: reduce), (update: slow), (update: none) { ... }
```

Motion is not simply removed. The slide-in-and-fade screen transition has a separate reduced version at 100ms, in which movement is dropped and a short fade remains. Larger decorative motion is wrapped the other way, in `prefers-reduced-motion: no-preference`.

### Performance

**Measured.** Animation is almost entirely on `transform` and `opacity`. `will-change` appears about a dozen times in 1.9 MB of CSS, only on elements that are actively animating.

---

## 10. Icons

**Measured.** There are two separate tiers.

### System icons (SVG)

- Every icon is drawn on a `0 0 32 32` grid, whatever size it is shown at.
- Display sizes: 12, 16, 20 and 24px. 16px is the default.
- Two styles: outline (`fill: none; stroke: currentColor`) and filled (`fill: currentColor`). Filled marks the selected state.
- Colour is inherited through `currentColor`, with a dedicated icon token set (`palette-icon-primary`, `-secondary`, `-disabled` and so on).
- `display: block` removes the inline baseline gap. `overflow: visible` stops strokes being clipped at the edge.
- Stroke width is set per instance so that the line is the same thickness on screen at any size:

| Shown at | `stroke-width` in the 32 grid | Line on screen |
|---|---|---|
| 12px | 5.333 | 2px |
| 16px | 4 | 2px |
| 16px (light) | 3 | 1.5px |
| 20px | 2.4 | 1.5px |
| 24px | 2.667 | 2px |

The rule is `stroke-width = target line in px * 32 / display size in px`.

- Accessibility: every SVG has `aria-hidden="true"` and `role="presentation"`. The name is on the parent button or link. On the results page 21 of 23 SVGs follow this. The other two have large non-square viewBoxes and appear to be logo artwork.

### Illustrated icons (raster)

The category tabs in the header (homes, experiences, services) are not SVG. They are illustrated, dimensional images served as PNG from the image service at the needed width, and marked decorative with an empty `alt`.

**Background.** Airbnb created the Lottie animation library, and its 2025 redesign introduced animated, three-dimensional category icons. The tab images seen here are the static frames of those.

### Strategy (inferred)

| Tier | Purpose | Tone |
|---|---|---|
| System icons | Actions and status: search, close, heart, arrows, filters | Quiet, uniform, monochrome |
| Illustrated icons | Top-level categories and moments of delight | Rich, colourful, few in number |

The system icons are deliberately plain so the few illustrated ones stand out. Icons almost always come with a text label. Icon-only buttons are limited to universally understood actions (close, back, save, share).

---

## 11. Universal design details

**Measured.**

- **Right to left.** Logical properties throughout (`padding-inline`, `margin-inline-end`, `inset-inline`). Gradients have separate right-to-left variants. Safe-area insets are mapped to logical start and end.
- **Safe areas.** `env(safe-area-inset-*)` on fixed bars and toasts.
- **High contrast.** `forced-colors: active` rules exist.
- **Zoom.** Type is in `rem`.
- **Landmarks.** One `h1` per page, even where it is visually hidden ("Airbnb homepage"). The footer has its own `h2`.
- **Print.** Three print style blocks.

---

## 12. Applying this in our frontend

Our frontend is Next.js 16 with Tailwind v4, the Geist font and a minimal [globals.css](../frontend/src/app/globals.css). Note that [frontend/AGENTS.md](../frontend/AGENTS.md) says this Next.js version differs from older ones, so check the bundled docs before using any framework API mentioned below.

### Token file

This is a starting `@theme` block for `globals.css`. Neutrals, scales, elevation and motion follow the measured Airbnb values. The brand slot is ours to fill. Geist stays as the typeface.

```css
@import "tailwindcss";

@theme {
  /* Breakpoints (measured) */
  --breakpoint-xs: 375px;
  --breakpoint-md: 744px;
  --breakpoint-lg: 950px;
  --breakpoint-xl: 1128px;
  --breakpoint-2xl: 1440px;
  --breakpoint-3xl: 1920px;

  /* Neutrals (measured) */
  --color-grey-0: #ffffff;
  --color-grey-100: #f7f7f7;
  --color-grey-200: #f2f2f2;
  --color-grey-300: #ebebeb;
  --color-grey-400: #dddddd;
  --color-grey-500: #c1c1c1;
  --color-grey-600: #8c8c8c;
  --color-grey-700: #6c6c6c;
  --color-grey-800: #515151;
  --color-grey-900: #3f3f3f;
  --color-grey-1000: #222222;

  /* Brand: replace with our own. Do not use Airbnb's pink. */
  --color-brand: #0d4daa;
  --color-brand-strong: #0a3d88;

  /* Semantic colours: components use only these */
  --color-surface: var(--color-grey-0);
  --color-surface-muted: var(--color-grey-100);
  --color-surface-hover: var(--color-grey-100);
  --color-fill: var(--color-grey-200);
  --color-fill-hover: var(--color-grey-300);
  --color-fill-inverse: var(--color-grey-1000);
  --color-fill-inverse-hover: var(--color-grey-900);
  --color-content: var(--color-grey-1000);
  --color-content-secondary: var(--color-grey-700);
  --color-content-tertiary: var(--color-grey-600);
  --color-content-disabled: var(--color-grey-500);
  --color-line: var(--color-grey-400);
  --color-line-strong: var(--color-grey-1000);
  --color-divider: var(--color-grey-300);
  --color-success: #038026;
  --color-success-tint: #e6f6e9;
  --color-warning: #eb6100;
  --color-danger: #c13515;
  --color-danger-tint: #fff5f3;
  --color-info: #0d4daa;
  --color-info-tint: #e8f3fe;

  /* Radius (measured) */
  --radius-xs: 4px;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --radius-2xl: 24px;
  --radius-3xl: 32px;

  /* Elevation (measured) */
  --shadow-0: inset 0 0 0 1px #dddddd;
  --shadow-1: 0 0 0 1px rgb(0 0 0 / 2%), 0 2px 4px rgb(0 0 0 / 16%);
  --shadow-2: 0 0 0 1px rgb(0 0 0 / 2%), 0 2px 6px rgb(0 0 0 / 4%), 0 4px 8px rgb(0 0 0 / 10%);
  --shadow-3: 0 0 0 1px rgb(0 0 0 / 2%), 0 8px 24px rgb(0 0 0 / 10%);
  --shadow-4: 0 0 0 1px rgb(0 0 0 / 2%), 0 4px 8px rgb(0 0 0 / 8%), 0 12px 30px rgb(0 0 0 / 18%);
  --shadow-5: 0 0 0 1px rgb(0 0 0 / 2%), 0 6px 8px rgb(0 0 0 / 8%), 0 16px 56px rgb(0 0 0 / 18%);
  --shadow-focus: 0 0 0 2px #ffffff, 0 0 0 4px #222222;

  /* Type pairs (measured sizes; font stays Geist) */
  --text-xs: 0.75rem;      --text-xs--line-height: 1rem;       /* 12/16 */
  --text-sm: 0.875rem;     --text-sm--line-height: 1.125rem;   /* 14/18 */
  --text-base: 1rem;       --text-base--line-height: 1.25rem;  /* 16/20 */
  --text-lg: 1.125rem;     --text-lg--line-height: 1.5rem;     /* 18/24 */
  --text-xl: 1.375rem;     --text-xl--line-height: 1.625rem;   /* 22/26 */
  --text-2xl: 1.625rem;    --text-2xl--line-height: 1.875rem;  /* 26/30 */
  --text-3xl: 2rem;        --text-3xl--line-height: 2.25rem;   /* 32/36 */
  --text-4xl: 2.5rem;      --text-4xl--line-height: 2.75rem;   /* 40/44 */
  --text-5xl: 3rem;        --text-5xl--line-height: 3.375rem;  /* 48/54 */

  /* Easing (measured) */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-enter: cubic-bezier(0.1, 0.9, 0.2, 1);
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);
  --ease-spring-snappy: linear(0, 0.193, 0.48, 0.697, 0.834, 0.913, 0.956, 0.979, 0.991, 0.997, 1);
  --ease-spring-fast: linear(0, 0.186, 0.465, 0.682, 0.822, 0.905, 0.951, 0.976, 0.99, 0.996, 1);
  --ease-spring: linear(0, 0.158, 0.415, 0.63, 0.78, 0.875, 0.932, 0.964, 0.982, 0.992, 0.997, 1);
  --ease-spring-bounce: linear(0, 0.202, 0.525, 0.773, 0.918, 0.985, 1.008, 1.011, 1.007, 1.003, 1);
}

:root {
  /* Durations. Each spring easing must be used with its own duration. */
  --duration-exit: 75ms;
  --duration-fade: 150ms;
  --duration-hover: 200ms;
  --duration-move: 250ms;
  --duration-spring-snappy: 294ms;
  --duration-spring-fast: 452ms;
  --duration-spring: 584ms;
  --duration-spring-bounce: 456ms;
  --duration-screen: 500ms;

  /* Page frame */
  --page-pad: 16px;
  --page-max: 1344px;
  --header-h: 80px;
}
@media (min-width: 744px)  { :root { --page-pad: 24px; } }
@media (min-width: 1128px) { :root { --page-pad: 32px; --header-h: 96px; } }

@media (prefers-reduced-motion: reduce), (update: slow), (update: none) {
  *, *::before, *::after {
    animation-duration: 100ms !important;
    transition-duration: 100ms !important;
    scroll-behavior: auto !important;
  }
}
```

The reduced-motion rule above is a blunt global fallback. Where a transition moves something a long way, also write a specific reduced version that fades without moving, as Airbnb does.

The existing dark-mode block in `globals.css` conflicts with a light-only neutral scale. Either remove it or define dark values for every semantic colour. Half a dark mode is worse than none.

### Component rules

1. Components reference semantic tokens only. No hex values and no arbitrary pixel values in component files.
2. Control heights are 32, 40 or 48px. Touch targets are at least 44px.
3. Radius: 8px for small controls, 12px for standard controls, 16 to 20px for cards and media, 32px for modals, full for pills.
4. One brand-coloured action per screen. Other primary actions are dark filled.
5. Every interactive component defines rest, hover, pressed, focus-visible, disabled and loading.
6. Hover styles go inside `@media (hover: hover)`. In Tailwind v4 the `hover:` variant already does this.
7. Focus is the double ring (`--shadow-focus`) on `:focus-visible` only.
8. Variants are variable overrides on one base, not separate components.
9. Grids use `repeat(n, minmax(0, 1fr))` with the row gap larger than the column gap.
10. Loading states are skeletons with the dimensions of the final content.

### Motion rules

1. Name the property. Never `transition: all`.
2. Animate `transform` and `opacity`. Shadow and colour are acceptable for hover.
3. Hover is 200ms on the standard curve.
4. Opacity uses linear easing at 150ms or less.
5. Exits take 75 to 100ms. Entrances take 250 to 600ms.
6. Press feedback is a 2px shrink, or `scale(0.98)`.
7. Use a spring for anything that moves across the screen. Use bounce only for small, playful elements.
8. If an element exists before and after a navigation, morph it instead of cross-fading. Check the bundled Next.js docs for the current view-transition support before choosing an approach.

### Icon rules

1. Pick one outline icon set on a single grid and use only that set.
2. Sizes are 16px by default, 20 or 24px for navigation, 12px inside dense controls.
3. Keep the on-screen line at 1.5 to 2px at every size by adjusting `stroke-width`.
4. Colour through `currentColor`.
5. Icons are decorative (`aria-hidden="true"`). The accessible name goes on the button.
6. Filled means selected. Outline means not selected.
7. Pair icons with text. Icon-only is for close, back, save, share and search.
8. Keep any illustrated icons to a handful of top-level categories.

### Suggested build order

1. Tokens in `globals.css`.
2. Primitives: Button, IconButton, Input, Chip, Card, Skeleton.
3. Page frame: header, container, responsive grid, carousel.
4. Overlays: modal that becomes a bottom sheet under 744px, toast, menu.
5. Motion: hover, press and focus first. Enter and exit for overlays next. Screen and shared-element transitions last.
6. Finish: edge effects, blurred materials, illustrated icons.

---

## 13. Checklist for reviewing a screen

- [ ] Is the content the most colourful thing on the screen?
- [ ] Is there at most one brand-coloured action?
- [ ] Does every text style come from the type table?
- [ ] Does every gap, radius and shadow come from a token?
- [ ] Is primary text `#222222` and secondary text `#6C6C6C`, with hierarchy from weight rather than size?
- [ ] Does every control have hover, pressed, focus, disabled and loading states?
- [ ] Is every touch target at least 44px?
- [ ] Does the layout work at 375, 744, 1128 and 1440px, and on a phone held sideways?
- [ ] Do carousels show part of the next item?
- [ ] Does the loading skeleton match the final layout?
- [ ] Do exits take about 100ms and entrances 250ms or more?
- [ ] Does it still work, and still make sense, with reduced motion turned on?
- [ ] Does every icon-only button have an accessible name?
