/** Public entry of the atmosphere module (see README.md). */
export { atmosphere } from './provider';
export { Director, zoneMistAt, WEATHER_BLEND_SECONDS, MISTY_MORNING_CHANCE, type DirectorInput } from './director';
export { Composer, darknessOf, newAtmosphere, NIGHT_FLOOR, type ComposeInput } from './compose';
export { TIME_KEYS, sampleTime, shadowDirection, dayHour, type TimeGrade, type TimeKey } from './keyframes';
export { SEASON_GRADES, SEASON_FADE_DAYS, seasonBlend, blendSeasonGrade, seasonalHour } from './season';
export { WEATHERS, WEATHER_GRADES, blendWeather, stepWeights, weightsOf, type WeatherWeights } from './weather';
export { WEATHER_TABLES, pickWeather, weatherDistribution, addDays, DEFAULT_FESTIVAL_DAYS } from './weather-table';
export { WEATHER_STORE, pickTomorrow, type WeatherMemory } from './weather-authority';
export { Particles, type ParticleCtx } from './particles';
export { chooseAmbience, musicCandidates, musicLayers } from './sound';
