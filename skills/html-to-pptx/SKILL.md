---
name: html-to-pptx
description: >-
  Convert a slide HTML page (together with its rendered PNG) into an editable
  PowerPoint .pptx where every text block, shape and colour can still be edited
  in PowerPoint or Keynote. Use when the user hands over an HTML slide, a
  screenshot of a slide, or asks to "turn this slide into a PPT" / "生成可编辑
  PPT" / "html 转 pptx". Not for producing pictures of slides.
---

# HTML slide → editable PPTX

The goal is a deck a human can keep editing: select a word and retype it, drag a
box, change a fill. A pixel-perfect picture of the slide is a failure, even if it
looks identical.

## Hard rules

1. **Never place the screenshot into a slide.** The PNG exists so you can judge
   layout, spacing and visual hierarchy. It is reference only. A slide that is a
   single full-bleed picture is a failed run.
2. **Text comes from the HTML source, never from reading the picture.** Scientific
   terms, sub/superscripts, Greek letters and units get misread from pixels. Copy
   the exact string out of the markup.
3. **Output a build script, not a hand-made file.** Write `build.mjs` that uses
   `pptxgenjs` to build the deck, then run it. The script is the deliverable; the
   `.pptx` is its product. This keeps re-runs deterministic.

## Geometry contract

- Canvas: 16:9, **13.333 in × 7.5 in** (`pptx.defineLayout({ name:'16x9', width:13.333, height:7.5 })`).
- If a `layout.json` is supplied, trust it: each item carries `text`, `x`, `y`,
  `w`, `h` already in inches, plus `fontSize` (pt), `color`, `bold`.
- Otherwise measure from the HTML/CSS. The reference render is **1600 × 900 px**,
  so `inches = px / 1600 * 13.333` horizontally and `px / 900 * 7.5` vertically.
- Otherwise estimate from the PNG on that same 1600 × 900 grid.

## Mapping rules

| HTML | PPTX |
| --- | --- |
| heading, paragraph, list item, footer | `slide.addText(...)`, one box per block, `valign:'top'` |
| solid background / card / rule | `slide.addShape(pptx.ShapeType.rect, …)` |
| `<img>`, inline `<svg>` illustration | `slide.addImage({ path })` with the true aspect ratio |
| chart-ish bars | `addChart` or shapes; never a picture of bars |

- Colours: hex **without** `#`. Convert `rgb(r, g, b)`.
- Fonts: keep the declared family when it exists on the machine, otherwise map to
  a close system face; always set `fontFace` explicitly so it does not drift.
- Font size: `pt` straight from CSS. Do not rescale to "look right".
- Line height: `lineSpacingMultiple ≈ 1.15` unless the CSS says otherwise.
- Keep z-order: background first, then decoration, then text on top.

## Self-check before you finish

Unzip the generated file and verify, for **every** slide:

```bash
unzip -p deck.pptx ppt/slides/slide1.xml | grep -c '<a:t>'   # must be > 0
```

- Every slide has at least one `<a:t>` text run.
- No slide consists only of one `<p:pic>` covering the full canvas.
- Count text boxes per slide and compare with the number of text blocks you
  mapped. If they differ, you dropped content — fix it.

Report the file path, slide count, and the per-slide text-box count when done.
