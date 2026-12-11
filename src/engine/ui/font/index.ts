/** Public entry of the font module. See README.md. */
export type {
  Font, FontGlyph, FontMetrics, MarkupNode, TokenResolver, LayoutOptions, LayoutItem, GlyphItem, IconItem,
  LayoutLine, TextMark, TextLayout, DrawTextOptions, ColorValue,
} from './types';
export { parseMarkup, stripMarkup } from './markup';
export { FontRegistry, fonts, registerFont, glyphFor } from './registry';
export { layoutText, measureText, measureText as measure } from './layout';
export { drawText, drawRichText } from './draw';
export { setColorResolver, resolveColor, builtinColor } from './colors';
