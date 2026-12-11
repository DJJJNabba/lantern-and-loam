/** Public entry of the WebGL2 renderer. Most code should use `game.renderer` (IRenderer from '@/core/render'). */
export { Renderer, type RendererOptions } from './renderer';
export { DEFAULT_ATMOSPHERE } from './atmosphere-default';
export { pickUiScale, pickWorldScale, detectTouch } from './scale';
