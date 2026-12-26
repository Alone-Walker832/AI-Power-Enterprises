import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { OrderDocument } from "./document";
import { pdfText } from "./shared";

const A4 = { width: 595.28, height: 841.89 };
const MARGIN = 48;
const INK = rgb(0.06, 0.09, 0.16);
const MUTED = rgb(0.36, 0.4, 0.47);
const ACCENT = rgb(0.02, 0.36, 0.75);
const RULE = rgb(0.86, 0.88, 0.92);

/** Splits text into lines no wider than `width`, breaking a single very long word if it must. */
function wrap(value: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let line = "";
  const fits = (text: string) => font.widthOfTextAtSize(text, size) <= width;
  for (let word of pdfText(value).split(" ").filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (fits(next)) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    while (!fits(word)) {
      let cut = word.length - 1;
      while (cut > 1 && !fits(word.slice(0, cut))) cut -= 1;
      lines.push(word.slice(0, cut));
      word = word.slice(cut);
    }
    line = word;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

/** A4 PDF of a slip, quotation or invoice. The caller checks fitsPdfFont() first. */
export async function renderPdf(document: OrderDocument): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${document.title}${document.number ? ` ${document.number}` : ""}`);
  pdf.setAuthor(document.company.name);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page: PDFPage = pdf.addPage([A4.width, A4.height]);
  let y = A4.height - MARGIN;
  const width = A4.width - MARGIN * 2;

  const room = (height: number) => {
    if (y - height >= MARGIN) return;
    page = pdf.addPage([A4.width, A4.height]);
    y = A4.height - MARGIN;
  };
  const write = (
    value: string,
    {
      x = MARGIN,
      size = 10,
      font = regular,
      color = INK,
      max = width,
      gap = 4,
    }: {
      x?: number;
      size?: number;
      font?: PDFFont;
      color?: ReturnType<typeof rgb>;
      max?: number;
      gap?: number;
    } = {},
  ) => {
    for (const line of wrap(value, font, size, max)) {
      room(size + gap);
      y -= size;
      page.drawText(line, { x, y, size, font, color });
      y -= gap;
    }
  };
  const rule = () => {
    room(16);
    y -= 8;
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: A4.width - MARGIN, y },
      thickness: 0.8,
      color: RULE,
    });
    y -= 10;
  };

  // The logo is a nicety: the document is complete without it.
  let textX = MARGIN;
  try {
    const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), "public", "logo.png")));
    const size = logo.scaleToFit(46, 46);
    page.drawImage(logo, { x: MARGIN, y: y - size.height, ...size });
    textX = MARGIN + size.width + 12;
  } catch {
    // Keep the text at the margin.
  }
  const head = { x: textX, max: A4.width - MARGIN - textX };
  write(document.company.name, { ...head, size: 15, font: bold });
  write(document.company.address, { ...head, size: 9, color: MUTED });
  write(`${document.company.phone}  |  ${document.company.email}`, {
    ...head,
    size: 9,
    color: MUTED,
  });
  y = Math.min(y, A4.height - MARGIN - 50);
  rule();

  write(document.title, { size: 18, font: bold, color: ACCENT, gap: 8 });
  if (document.number) {
    write(`${document.numberLabel ?? "Order number"}: ${document.number}`, { font: bold });
  }
  write(`Date: ${document.date}`);
  if (document.status) write(`Status: ${document.status}`, { font: bold });
  if (document.payment) write(`Payment method: ${document.payment}`);
  for (const [name, value] of document.details ?? []) write(`${name}: ${value}`);
  rule();

  write("Customer", { size: 11, font: bold, gap: 6 });
  for (const value of Object.values(document.customer)) if (value) write(value);
  rule();

  const quantityX = A4.width - MARGIN - 50;
  const typeX = quantityX - 80;
  const tableHead = () => {
    room(24);
    y -= 10;
    for (const [value, x] of [
      ["Item", MARGIN],
      ["Type", typeX],
      ["Qty", quantityX],
    ] as const) {
      page.drawText(value, { x, y, size: 10, font: bold, color: MUTED });
    }
    y -= 8;
  };
  tableHead();
  for (const item of document.items) {
    const lines = wrap(item.name, regular, 10, typeX - MARGIN - 12);
    const height = lines.length * 14 + 6;
    if (y - height < MARGIN) {
      room(height + 24);
      tableHead();
    }
    y -= 12;
    page.drawText(item.type, { x: typeX, y, size: 10, font: regular, color: INK });
    page.drawText(String(item.quantity), { x: quantityX, y, size: 10, font: regular, color: INK });
    for (const [index, line] of lines.entries()) {
      if (index > 0) y -= 14;
      page.drawText(line, { x: MARGIN, y, size: 10, font: regular, color: INK });
    }
    y -= 6;
  }
  rule();

  write(`Total quantity: ${document.items.reduce((total, item) => total + item.quantity, 0)}`);
  write(document.amount, { size: 13, font: bold, gap: 8 });
  if (document.note) {
    write("Your note", { font: bold });
    write(document.note, { color: MUTED });
  }
  rule();
  write(document.footer, { size: 9, color: MUTED });

  return pdf.save();
}

export function pdfResponse(bytes: Uint8Array, name: string) {
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}.pdf"`,
      // Private and always current: the status on a slip changes.
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
