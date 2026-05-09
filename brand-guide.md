# Math CXCVIII · Korapsyon — Brand & Design Guide

> Extracted from the official logo. Intended for developers and frontend implementers building digital materials for Math CXCVIII Korapsyon.

---

## Table of Contents

1. [Color Palette](#1-color-palette)
2. [CSS Custom Properties](#2-css-custom-properties)
3. [Typography](#3-typography)
4. [Color Pairings & Contrast](#4-color-pairings--contrast)
5. [Tailwind Config](#5-tailwind-config)
6. [Visual Motifs & Symbolism](#6-visual-motifs--symbolism)
7. [Logo Usage Rules](#7-logo-usage-rules)
8. [Component Patterns](#8-component-patterns)
9. [Do / Don't](#9-do--dont)
10. [Tone & Voice](#10-tone--voice)

---

## 1. Color Palette

All hex values sampled from the logo. Source files (`.ai`, `.fig`, `.svg`) should be treated as the canonical reference if available.

| Name            | Hex       | Role                                      |
|-----------------|-----------|-------------------------------------------|
| Midnight Navy   | `#1A1C2E` | Primary — backgrounds, body text on light |
| Deep Indigo     | `#2C3270` | Secondary — inner circle, borders, UI chrome |
| Solar Gold      | `#F5C842` | Accent — ray petals, CTAs, highlights     |
| Burnished Gold  | `#D4A830` | Accent shadow — petal depth, icon strokes |
| Parchment       | `#F5F1E4` | Background — outer ring, text on dark     |
| Crimson Iris    | `#6B2A22` | Detail — eye pupil/iris, error states     |

> ⚠️ Hex values are visually sampled approximations. Verify against source files before production use.

---

## 2. CSS Custom Properties

Drop this into your `:root` or design token file.

```css
:root {
  /* Core brand colors */
  --color-navy:           #1A1C2E;
  --color-indigo:         #2C3270;
  --color-gold:           #F5C842;
  --color-gold-dark:      #D4A830;
  --color-parchment:      #F5F1E4;
  --color-crimson:        #6B2A22;

  /* Semantic aliases */
  --color-bg-primary:     var(--color-navy);
  --color-bg-surface:     var(--color-indigo);
  --color-bg-light:       var(--color-parchment);
  --color-text-on-dark:   var(--color-parchment);
  --color-text-on-light:  var(--color-navy);
  --color-accent:         var(--color-gold);
  --color-accent-muted:   var(--color-gold-dark);
  --color-danger:         var(--color-crimson);

  /* Typography */
  --font-display:   'IM Fell English', 'Playfair Display', Georgia, serif;
  --font-label:     'Oswald', 'Bebas Neue', 'Arial Narrow', sans-serif;
  --font-body:      'Source Serif 4', 'Lora', Georgia, serif;
  --font-mono:      'JetBrains Mono', 'Fira Code', monospace;

  /* Spacing scale */
  --space-xs:  4px;
  --space-sm:  8px;
  --space-md:  16px;
  --space-lg:  24px;
  --space-xl:  40px;
  --space-2xl: 64px;

  /* Borders */
  --radius-sm:  4px;
  --radius-md:  8px;
  --radius-lg:  12px;
  --radius-pill: 9999px;
  --radius-seal: 50%;

  /* Elevation — use sparingly */
  --shadow-card: 0 2px 12px rgba(26, 28, 46, 0.25);
  --shadow-seal: 0 4px 24px rgba(26, 28, 46, 0.40);
}

/* Dark mode — the brand is inherently dark-first */
@media (prefers-color-scheme: dark) {
  :root {
    --color-bg-primary:   #0F1020;
    --color-bg-surface:   #1A1C2E;
    --color-bg-light:     #1E2040;
    --color-text-on-dark: #F5F1E4;
  }
}
```

---

## 3. Typography

The logo uses two distinct type treatments:

| Role        | Style                          | Suggested Google Font          | Letter Spacing | Weight |
|-------------|--------------------------------|-------------------------------|----------------|--------|
| Display     | Distressed serif, arced        | `IM Fell English`, `Playfair Display` | `0.04em`  | 700    |
| Label / ID  | Wide-tracked uppercase serif   | `Oswald`, `Bebas Neue`         | `0.10–0.14em`  | 500    |
| Script      | Stylized brush/gothic script   | `MedievalSharp`, `UnifrakturMaguntia` | normal   | 400    |
| Body        | Readable serif, legible        | `Source Serif 4`, `Lora`       | normal         | 400    |

### Usage rules

- **Display** — hero headlines, logo reproductions, section dividers only.
- **Labels** — batch IDs (CXCVIII), navigation items, metadata. Always uppercase.
- **Body** — paragraphs, descriptions, event details. Minimum `16px`, line-height `1.7`.
- **Never** use Inter, Roboto, or Arial. They clash with the brand's classical tone.

### Google Fonts import

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=Oswald:wght@400;500;600&family=Source+Serif+4:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">
```

---

## 4. Color Pairings & Contrast

Verified pairings for accessibility. Use WCAG AA (4.5:1) as minimum for body text.

| Background      | Foreground     | Ratio  | Use case                        |
|-----------------|----------------|--------|---------------------------------|
| `#1A1C2E` Navy  | `#F5F1E4` Parchment | ~11:1 ✅ | Hero sections, primary UI       |
| `#F5C842` Gold  | `#1A1C2E` Navy | ~8.5:1 ✅ | Buttons, badges, CTAs           |
| `#2C3270` Indigo | `#F5C842` Gold | ~5.2:1 ✅ | Secondary headings, cards       |
| `#F5F1E4` Parchment | `#1A1C2E` Navy | ~11:1 ✅ | Light mode body text         |
| `#2C3270` Indigo | `#F5F1E4` Parchment | ~7.3:1 ✅ | UI chrome, nav bars          |
| `#F5C842` Gold  | `#F5F1E4` Parchment | ~1.4:1 ❌ | **Never use — fails contrast** |

> ⚠️ Never put Gold text on Parchment or Gold on white. The similarity in lightness fails all contrast thresholds.

---

## 5. Tailwind Config

If you're using Tailwind CSS, extend the config with the brand tokens:

```js
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          navy:      '#1A1C2E',
          indigo:    '#2C3270',
          gold:      '#F5C842',
          'gold-dark': '#D4A830',
          parchment: '#F5F1E4',
          crimson:   '#6B2A22',
        }
      },
      fontFamily: {
        display: ['"IM Fell English"', 'Georgia', 'serif'],
        label:   ['Oswald', '"Arial Narrow"', 'sans-serif'],
        body:    ['"Source Serif 4"', 'Lora', 'Georgia', 'serif'],
      },
      letterSpacing: {
        'brand-wide': '0.10em',
        'brand-xl':   '0.14em',
      },
      borderRadius: {
        seal: '50%',
      },
      boxShadow: {
        card: '0 2px 12px rgba(26, 28, 46, 0.25)',
        seal: '0 4px 24px rgba(26, 28, 46, 0.40)',
      }
    }
  }
}
```

### Example usage

```html
<!-- Badge / Batch ID -->
<span class="bg-brand-gold text-brand-navy font-label uppercase tracking-brand-wide text-sm px-3 py-1 rounded-md">
  CXCVIII
</span>

<!-- Hero heading -->
<h1 class="font-display text-brand-parchment text-5xl tracking-wide">
  Math · CXCVIII
</h1>

<!-- Card -->
<div class="bg-brand-navy border border-brand-indigo rounded-lg p-6 shadow-card">
  <p class="text-brand-parchment font-body leading-relaxed">...</p>
</div>
```

---

## 6. Visual Motifs & Symbolism

Understanding these motifs is important for maintaining brand coherence in digital materials.

### All-Seeing Eye
The central element. Represents vigilance, knowledge, and mathematical insight. The crimson iris gives it weight and precision. Do not trivialize this element — avoid making it playful or cartoonish in digital reproductions.

### Solar Rays / Petals
Eight gold ray petals surround the eye. This is a reference to the **Philippine sun** (eight rays = eight revolutionary provinces). This connects the brand to national identity and institutional pride. It is not merely decorative.

### Circular Seal Form
The overall composition follows the format of an institutional seal — a form that implies authority, tradition, and belonging. Collateral should respect this gravity.

### Roman Numerals (CXCVIII = 198)
Likely the batch or section number. The use of Roman numerals instead of Arabic numerals is an intentional classical register. Maintain this in any digital labeling (e.g., don't write "198" where "CXCVIII" is appropriate in formal contexts).

### "KORAPSYON"
The name appears in a stylized gothic/blackletter script. It is a Filipino word meaning "corruption" — which in the context of a math organization likely functions as a playful, self-aware name (a nod to social commentary or game culture). The name should always be treated as a proper noun and reproduced in consistent casing.

---

## 7. Logo Usage Rules

### Approved backgrounds
- `#1A1C2E` Midnight Navy ✅
- `#F5F1E4` Parchment ✅
- `#2C3270` Deep Indigo ✅ (reduced clearance, use at ≥32px padding)

### Prohibited backgrounds
- Bright saturated colors ❌
- White (`#FFFFFF`) — too stark, loses the warm tone ❌
- Any background where the gold petals lose legibility ❌
- Photographic backgrounds without a dark overlay ❌

### Minimum size
- Digital: `48px` minimum diameter (below this, the eye detail becomes illegible)
- Print: `12mm` minimum diameter

### Clearspace
Maintain a clearspace equal to **1/4 of the logo diameter** on all sides. Do not allow text, borders, or other elements to intrude into this zone.

### Never do this
- Stretch or distort the aspect ratio (it's a circle — keep it square)
- Apply drop shadows or glows to the mark
- Recolor the logo for "themes" (use the original palette only)
- Separate the eye from the ray petals out of context
- Add gradients to any logo element

---

## 8. Component Patterns

### Badge / ID Tag

```html
<span style="
  background: #F5C842;
  color: #1A1C2E;
  font-family: 'Oswald', sans-serif;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.10em;
  text-transform: uppercase;
  padding: 4px 12px;
  border-radius: 4px;
">CXCVIII</span>
```

### Dark Card

```html
<div style="
  background: #1A1C2E;
  border: 1px solid #2C3270;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 12px rgba(26, 28, 46, 0.25);
">
  <h3 style="
    font-family: 'IM Fell English', serif;
    color: #F5F1E4;
    font-size: 20px;
    margin-bottom: 8px;
  ">Section Title</h3>
  <p style="
    font-family: 'Source Serif 4', serif;
    color: #C8C4A0;
    font-size: 14px;
    line-height: 1.7;
  ">Body text content here.</p>
</div>
```

### Primary Button

```html
<button style="
  background: #F5C842;
  color: #1A1C2E;
  font-family: 'Oswald', sans-serif;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 10px 24px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s ease;
">
  Learn More
</button>
```

### Secondary Button (Outline)

```html
<button style="
  background: transparent;
  color: #F5C842;
  font-family: 'Oswald', sans-serif;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 10px 24px;
  border: 1.5px solid #F5C842;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
">
  View Details
</button>
```

### Divider with Accent

```html
<div style="display: flex; align-items: center; gap: 12px; margin: 24px 0;">
  <div style="flex: 1; height: 1px; background: #2C3270;"></div>
  <span style="
    font-family: 'Oswald', sans-serif;
    font-size: 11px;
    letter-spacing: 0.14em;
    color: #F5C842;
    text-transform: uppercase;
  ">MATH · CXCVIII</span>
  <div style="flex: 1; height: 1px; background: #2C3270;"></div>
</div>
```

---

## 9. Do / Don't

| ✅ Do | ❌ Don't |
|-------|----------|
| Use Navy + Gold as the primary color axis | Use Gold as a background color — it's an accent only |
| Wide letter-spacing on all uppercase labels | Use Inter, Roboto, or system fonts |
| Place the logo on Navy or Parchment backgrounds | Drop shadow or add glow effects to the logo |
| Treat "KORAPSYON" as a proper noun | Abbreviate the name (e.g., "Koraps" or "KPS") |
| Use the Philippine sun motif with awareness of its meaning | Recolor or reinterpret the ray petals casually |
| Maintain the circular/seal composition of the mark | Crop or isolate parts of the logo for UI elements |
| Test all text against WCAG AA contrast ratios | Place Gold text on Parchment (contrast fails) |

---

## 10. Tone & Voice

The brand sits at the intersection of **academic authority** and **cultural pride**, with a layer of self-aware irony (the name "Korapsyon" signals this).

- **Precise** — mathematical language is appropriate. Be exact, not approximate.
- **Grounded** — the Philippine sun motif is not decoration. The brand has roots. Respect them.
- **Wry** — the name is intentional. A light irreverence is permitted in informal communications.
- **Never cold** — the distressed, hand-drawn logo has warmth. Avoid sterile, overly corporate digital aesthetics.

### Examples

| Context | Tone |
|---------|------|
| Formal event materials | Academic, dignified, classical typography |
| Social media / posts | Wry, proud, culturally aware |
| Internal announcements | Warm, community-first |
| Error / 404 pages | Playful nod to "korapsyon" concept |

---

*Brand guide extracted from the Math CXCVIII · Korapsyon logo. For questions or source files, coordinate with the org's design lead.*
