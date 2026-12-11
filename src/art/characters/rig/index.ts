/** Character rig public entry. See src/art/characters/README.md. */
export { bakeCharacter, characterSource, composeFrame, frameIndex } from './bake';
export { resolveLook, validateLook, BUILDS, HAIR_STYLES, TOPS, BOTTOMS, SHOES, HATS, FACE, ACCESSORIES, IDLES, GAITS, POSTURES } from './options';
export type { ResolvedLook, LookIssue } from './options';
export { CLOTH, HAIR_COLORS, SKINS } from './materials';
export { ANIMS, FACINGS, animLayout, type Facing } from './pose';
