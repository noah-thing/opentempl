import type { DesignDoc } from '../doc/design';
import type { DesignSnapshot, Element, Id, TextElement } from '../doc/types';
import { canvasToBlob, elementSvg, pageSvg, rasterize } from './render';
import { layoutText, styledParagraphs } from '../text/layout';
import { fontsVersion } from '../fonts/fonts';

// PowerPoint export. Plain text stays editable text (with its styled runs),
// photos and simple shapes go in natively, and anything PowerPoint cannot
// draw (effects, charts, graphics, curves) is placed as a sharp image.

const IN = 1 / 96; // design units are CSS pixels at 96 dpi

// PowerPoint wants six digits and keeps see-through apart from the colour.
export function pptxColor(c: string, opacity = 1): { color: string; transparency: number } {
  const digits = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(c.trim())?.[1];
  if (!digits) return { color: 'FFFFFF', transparency: 100 };
  const full = digits.length < 6 ? [...digits].map((d) => d + d).join('') : digits;
  const alpha = full.length === 8 ? parseInt(full.slice(6), 16) / 255 : 1;
  return { color: full.slice(0, 6).toUpperCase(), transparency: Math.round((1 - alpha * opacity) * 100) };
}
const hex = (c: string) => pptxColor(c).color;

async function blobToDataUrl(b: Blob) {
  return await new Promise<string>((r) => {
    const fr = new FileReader();
    fr.onload = () => r(String(fr.result));
    fr.readAsDataURL(b);
  });
}

function nativeText(el: TextElement) {
  return el.effect.kind === 'none' && !el.curve && !el.gradient && !el.shadow && !el.blur && el.color.startsWith('#');
}

export async function exportPptx(doc: DesignDoc, snap: DesignSnapshot, pageIds: Id[], onProgress?: (d: number, t: number) => void) {
  const { default: PptxGenJS } = await import('pptxgenjs');
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'OPENTEMPL', width: snap.meta.width * IN, height: snap.meta.height * IN });
  pptx.layout = 'OPENTEMPL';
  pptx.title = snap.meta.title;

  let done = 0;
  for (const pid of pageIds) {
    const page = snap.pages[pid];
    const slide = pptx.addSlide();
    if (page.background.type === 'solid') slide.background = { color: hex(page.background.color) };
    else {
      // Gradients, patterns and photo backgrounds go in as a full slide picture.
      const bgOnly = { ...snap, pages: { ...snap.pages, [pid]: { ...page, elementIds: [] } } };
      const canvas = await rasterize(await pageSvg(doc, bgOnly, pid, { idPrefix: `bg-${pid}-` }), snap.meta.width, snap.meta.height, 1.5);
      slide.background = { data: await blobToDataUrl(await canvasToBlob(canvas, 'image/jpeg', 0.9)) };
    }
    for (const id of page.elementIds) {
      const el = snap.elements[id] as Element;
      if (!el || el.hidden) continue;
      const pos = { x: el.x * IN, y: el.y * IN, w: el.w * IN, h: el.h * IN, rotate: el.rotation || undefined };
      if (el.type === 'text' && nativeText(el)) {
        const lay = layoutText(el, fontsVersion());
        // Runs become text pieces with their own options. PowerPoint wraps the lines, so
        // lists keep counting and justified text stays justified.
        const bullet = el.list === 'bullet' ? true : el.list === 'number' ? { type: 'number' as const } : undefined;
        const paragraphs = styledParagraphs(el);
        const pieces = paragraphs.flatMap(({ rtl, pieces }, i) =>
          pieces.map((p, j) => ({
            text: p.text,
            options: {
              bold: p.style.fontWeight >= 600,
              italic: p.style.italic,
              underline: p.style.underline ? { style: 'sng' as const } : undefined,
              strike: p.style.strike ? ('sngStrike' as const) : undefined,
              color: hex(p.style.color ?? el.color),
              rtlMode: rtl || undefined,
              // The first piece carries the paragraph's bullet.
              bullet: j === 0 && p.text.trim() ? bullet : undefined,
              breakLine: j === pieces.length - 1 && i < paragraphs.length - 1,
            },
          })),
        );
        slide.addText(pieces, {
          ...pos,
          h: Math.max(pos.h, lay.height * IN),
          fontFace: el.fontFamily,
          fontSize: el.fontSize * 0.75,
          align: el.align === 'justify' ? 'justify' : el.align,
          valign: 'top',
          margin: 0,
          // PowerPoint measures in multiples of single spacing, which is about 1.2 em.
          lineSpacingMultiple: el.lineHeight / 1.2,
          charSpacing: (el.letterSpacing / 1000) * el.fontSize * 0.75,
          transparency: Math.round((1 - el.opacity) * 100),
          fit: 'none',
          wrap: true,
        });
        continue;
      }
      if (el.type === 'shape' && el.fill.type === 'solid' && (el.shape === 'rect' || el.shape === 'ellipse') && !el.shadow && !el.blur) {
        slide.addShape(el.shape === 'ellipse' ? 'ellipse' : el.radius ? 'roundRect' : 'rect', {
          ...pos,
          fill: pptxColor(el.fill.color, el.opacity),
          line: el.stroke && el.stroke.width ? { ...pptxColor(el.stroke.color, el.opacity), width: el.stroke.width * 0.75 } : { type: 'none' },
          rectRadius: el.shape === 'rect' && el.radius ? Math.min(0.5, el.radius / Math.min(el.w, el.h)) : undefined,
        });
        continue;
      }
      // Everything else: render the element alone at 2x and place the picture.
      const { svg, box } = await elementSvg(doc, snap, id);
      const canvas = await rasterize(svg, box.w, box.h, 2);
      slide.addImage({ data: await blobToDataUrl(await canvasToBlob(canvas, 'image/png')), x: box.x * IN, y: box.y * IN, w: box.w * IN, h: box.h * IN });
    }
    if (page.notes) slide.addNotes(page.notes);
    onProgress?.(++done, pageIds.length);
  }
  return (await pptx.write({ outputType: 'blob' })) as Blob;
}
