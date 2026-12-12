// saves the reviewer straight to a .pdf file instead of going through the print dialog (ark, 2026-12-13).
// the pages are pictures of the reviewer, so text in the pdf can't be selected; the print dialog
// is still the fallback when this can't run.

// a4 with the reviewer's own 11 mm margins, in css pixels (96 per inch)
const MM = 96 / 25.4;
const PAGE_W_MM = 210;
const PAGE_H_MM = 297;
const MARGIN_MM = 11;
const CONTENT_W = Math.round((PAGE_W_MM - MARGIN_MM * 2) * MM);
const CONTENT_H = Math.floor((PAGE_H_MM - MARGIN_MM * 2) * MM);
// sharp enough to read, small enough to send in a chat
const SCALE = 2;

// parts that should never be cut in half by a page break
const KEEP_WHOLE = ".box, .flow, tr, li, p, h1, h2, h3, h4, h5, h6, img, pre, blockquote, figure, dt, dd, caption";

function waitForLoad(frame: HTMLIFrameElement) {
  return new Promise<void>((resolve) => {
    frame.addEventListener("load", () => resolve(), { once: true });
  });
}

// the page breaks: as close to a full page as possible without cutting through a row, a line or a box
function pageBreaks(doc: Document, total: number): number[] {
  const spans = [...doc.body.querySelectorAll<HTMLElement>(KEEP_WHOLE)]
    .map((el) => {
      const box = el.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, heading: /^H\d$/.test(el.tagName) };
    })
    .filter((s) => s.bottom - s.top > 0);
  const inside = (y: number) => spans.some((s) => s.top < y - 0.5 && s.bottom > y + 0.5);
  const cuts = [...new Set(spans.flatMap((s) => [s.top, s.bottom]))].sort((a, b) => a - b);

  const breaks = [0];
  let top = 0;
  while (top + CONTENT_H < total) {
    const limit = top + CONTENT_H;
    // never leave less than half a page, or a very tall table would make many near-empty pages
    let cut = cuts.filter((y) => y > top + CONTENT_H / 2 && y <= limit && !inside(y)).pop() ?? limit;
    // a heading at the very bottom of a page moves to the next page with its content
    const heading = spans.find((s) => s.heading && Math.abs(s.bottom - cut) < 2);
    if (heading && heading.top > top + CONTENT_H / 2) cut = heading.top;
    breaks.push(cut);
    top = cut;
  }
  breaks.push(total);
  return breaks;
}

export async function exportReviewerPdf(html: string, title: string) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import("jspdf"), import("html2canvas-pro")]);

  // lay the reviewer out off-screen at the exact width of an a4 page's printable area
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${CONTENT_W}px;height:${CONTENT_H}px;border:0;visibility:hidden;`;
  const loaded = waitForLoad(frame);
  frame.srcdoc = html;
  document.body.appendChild(frame);

  try {
    await loaded;
    const doc = frame.contentDocument;
    if (!doc?.body) throw new Error("The reviewer didn't load.");
    await doc.fonts?.ready;
    // the margins come from the pdf page, so the page body itself has none
    doc.documentElement.style.background = "#fff";
    doc.body.style.margin = "0";

    const total = Math.ceil(doc.documentElement.scrollHeight);
    const breaks = pageBreaks(doc, total);
    const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });

    for (let i = 0; i < breaks.length - 1; i++) {
      const y = breaks[i];
      const height = Math.max(1, breaks[i + 1] - y);
      const canvas = await html2canvas(doc.body, {
        x: 0,
        y,
        width: CONTENT_W,
        height,
        windowWidth: CONTENT_W,
        windowHeight: total,
        scale: SCALE,
        backgroundColor: "#ffffff",
        logging: false,
      });
      if (i > 0) pdf.addPage();
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.9), "JPEG", MARGIN_MM, MARGIN_MM, PAGE_W_MM - MARGIN_MM * 2, height / MM);
    }

    pdf.setProperties({ title });
    pdf.save(`${title}.pdf`);
  } finally {
    frame.remove();
  }
}
