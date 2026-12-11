/** The render plan the Node driver hands to the offline page (plain JSON). All times in SECONDS. */
import type { AmbienceDef, MusicDef, SfxDef } from '../../../src/core/schema/audio.ts';

export interface PlanSegment { name: string; start: number; def: MusicDef; auto: [number, number][]; cutAt?: number }
/** A recorded game sound: dx/dy = source minus listener in world px (absent = centred). */
export interface PlanGameCue { t: number; id: string; volume?: number; pitch?: number; dx?: number; dy?: number }
export interface PlanBed { id: string; def?: AmbienceDef; start: number; end: number; points: [number, number][] }
export interface PlanDesignCue { t: number; id?: string; recipe?: Omit<SfxDef, 'id'>; gain: number; pan: number; pitch: number }

export interface Plan {
  sampleRate: number;
  seconds: number;
  seed: number;
  segments: PlanSegment[];
  game: PlanGameCue[];
  ambience: PlanBed[];
  design: PlanDesignCue[];
  designBeds: PlanBed[];
  /** Hard cuts (seconds): every game / design / ambience sound that started before one is silenced there (reverb too). */
  hardCuts: number[];
  /** Start of every cut of the edit (seconds): game sound renders one window per cut. */
  cutStarts: number[];
  /** Which stems to render. */
  stems: ('music' | 'game' | 'ambience' | 'design')[];
}

export interface StemResult { name: string; ms: number; missing: string[]; played: number; skipped: number }
