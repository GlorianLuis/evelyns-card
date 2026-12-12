---
name: "study-reviewer-pdf"
description: "Turn lecture slides or notes (PDF/text) into a compact, complete study reviewer PDF with tables, red-flag boxes, a numbers cheat sheet, and Q&A for any embedded quiz questions."
---

# Study reviewer PDF

Use when the user uploads slides/notes (e.g. nursing lecture decks) and asks for a "reviewer", "study guide" or "summary" as a PDF. Output is a PDF file (they asked for a PDF), not an artifact.

## Workflow
1. **Read everything.** `pdftotext -layout file.pdf /tmp/src.txt`, then Read the whole text (in chunks if long). Check page count with `pdfinfo`. If the user already pasted/attached text, use that. Never summarize from the first pages only: the user wants *everything in the file covered*.
2. **Plan sections** by following the source's own outline (learning outcomes -> numbered sections -> summary). Keep the source's order so the user can study alongside the slides.
3. **Write one HTML file** (A4, Chrome-printable) with the layout below. Condense, don't drop: every table/slide topic, number, timeframe, mnemonic, red flag and nursing action must appear, in tighter wording. Use ↑/↓/→ arrows and abbreviations to save space.
4. **Render:** `google-chrome --headless --no-sandbox --disable-gpu --no-pdf-header-footer --print-to-pdf=OUT.pdf in.html` (wkhtmltopdf is also present but Chrome handles CSS better). Check `pdfinfo` page count and rasterize 1-2 pages with `pdftoppm -r 60 -png` and Read them to verify layout (no overflow, no cut tables).
5. **Deliver** with SendUserFile (display attach). Use the filename the user asked for. Final message: 2-4 lines: page count, what's covered, anything added/corrected by you, one next step. No recap of steps.

## Layout conventions
- Title banner (course, week, references), then a box with learning outcomes + outline.
- One `<h2>` per major section, `<h3>` per subtopic. Prefer **tables** (Concept | Key facts | Significance/Action) for comparisons; short bullets for lists; numbered lists for procedures; a single-line `.flow` strip for sequences (e.g. cardinal movements).
- Colored boxes: pink = key concept, **red = red flags / warning signs / urgent**, green = safety / tip.
- Mnemonics (BUBBLE-HE, REEDA, APGAR, 4 P's) get their own table with the letters highlighted.
- End with **MUST-MEMORIZE numbers** (two-column cheat sheet of all timeframes, ranges, cutoffs) and a one-line source credit.
- CSS baseline: DejaVu Sans 8.2pt, line-height 1.32, A4 with ~11mm margins; header color #9d2a5b (rose), table header #f6dce8, zebra rows #fcf5f8, `break-inside: avoid` on tables/boxes, `.cols` = 2-column CSS columns for small paired tables. Small tables/boxes use 7.2-7.8pt.

## Embedded quiz questions
If the source contains practice/clinical-judgment questions, add a **Practice Questions** section at the end in **question-and-answer format**: each question's full stem, ALL options (A-D), then `Answer: X` with a one-line rationale. Do not convert them into topic tables. For a source that is *primarily* a quiz/question bank, the whole reviewer uses this Q&A format instead of topic summaries.

## Accuracy rules
- Stay faithful to the source; if a slide has an obvious typo or outdated item, keep the intended meaning, fix it quietly (or footnote it) and mention it in the final message.
- Only add outside content when it is a well-known mnemonic or needed to answer an embedded question; label additions in the final message.
- Target length: roughly 1 reviewer page per 8-10 slides, unless the user asks for shorter.

## Final check
Every section of the source outline is present; numbers match the source; PDF opens, pages not clipped; file name matches the request.