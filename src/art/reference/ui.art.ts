/**
 * GOLDEN REFERENCE — UI "paper, ink and lacquer": a nine-slice panel (cream paper in a dark lacquered-wood frame
 * with brass corner fittings) and an 18x18 inventory slot. Top-left anchors, meta.slice = [l, t, r, b].
 * Slice rule: border bands must be uniform along their length (they get stretched/tiled); keep texture in corners.
 */
import { sprite, type PixelCanvas } from '@/art/kit';

const B = 6; // border width

function panel(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.3');
  // lacquered frame: outline, highlight, body, inner dark lip
  c.strokeRect(0, 0, w, h, 'wood.0');
  c.strokeRect(1, 1, w - 2, h - 2, 'wood.1');
  c.strokeRect(2, 2, w - 4, h - 4, 'wood.1');
  c.hline(1, w - 2, 1, 'wood.3'); // lit top edge
  c.vline(1, 1, h - 2, 'wood.2'); // lit left edge
  c.hline(2, w - 3, 2, 'wood.2');
  c.strokeRect(3, 3, w - 6, h - 6, 'wood.0');
  // paper inner shadow under the top and left frame (light from upper-left)
  c.hline(4, w - 5, 4, 'paper.1');
  c.vline(4, 4, h - 5, 'paper.2');
  c.hline(5, w - 5, 5, 'paper.2');
  c.set(4, 4, 'paper.1');
  // brass corner fittings with a rivet
  const corner = (x: number, y: number, fx: number, fy: number): void => {
    const px = (i: number, j: number, col: string): void => { c.set(x + i * fx, y + j * fy, col); };
    for (let i = 0; i < 4; i++) { px(i, 0, 'straw.3'); px(0, i, 'straw.3'); px(i, 1, 'straw.2'); px(1, i, 'straw.2'); }
    px(0, 0, 'straw.4'); px(2, 2, 'straw.1'); px(1, 1, 'straw.4');
    px(4, 0, 'straw.1'); px(0, 4, 'straw.1');
  };
  corner(1, 1, 1, 1);
  corner(w - 2, 1, -1, 1);
  corner(1, h - 2, 1, -1);
  corner(w - 2, h - 2, -1, -1);
}

function slot(c: PixelCanvas): void {
  const { w, h } = c;
  // recessed paper well: dark top-left (shadow of the rim), light bottom-right
  c.rect(1, 1, w - 2, h - 2, 'paper.2');
  c.rect(3, 3, w - 6, h - 6, 'paper.3');
  c.hline(2, w - 3, 2, 'paper.1'); c.vline(2, 2, h - 3, 'paper.1');
  c.hline(2, w - 3, h - 3, 'paper.4'); c.vline(w - 3, 2, h - 3, 'paper.4');
  c.strokeRect(1, 1, w - 2, h - 2, 'wood.1');
  c.strokeRect(0, 0, w, h, 'wood.0');
  c.set(0, 0, 0); c.set(w - 1, 0, 0); c.set(0, h - 1, 0); c.set(w - 1, h - 1, 0); // soft corners
}

export default [
  sprite({ id: 'ref.ui.panel', w: 24, h: 24, anchor: 'tl', meta: { slice: [B, B, B, B] }, draw: panel }),
  sprite({ id: 'ref.ui.slot', w: 18, h: 18, anchor: 'tl', draw: slot }),
];
