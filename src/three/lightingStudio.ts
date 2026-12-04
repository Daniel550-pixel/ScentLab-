import * as THREE from 'three';

export type LightingPresetKey =
  | 'boutique'
  | 'golden_hour'
  | 'cold_museum'
  | 'soft_candlelight';

export interface LightingStudioPreset {
  key: LightingPresetKey;
  label: string;
  kelvin: string;
  swatch: string;
  description: string;
  exposure: number;
  envIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyElevation: number;
  keyRadius: number;
  keyBaseAngleDeg: number;
  fillColor: number;
  fillIntensity: number;
  rimColor: number;
  rimIntensity: number;
  softbox1Color: number;
  softbox1Intensity: number;
  softbox2Color: number;
  softbox2Intensity: number;
  ledColor: number;
  ledIntensity: number;
  boutiqueCeilingColor: number;
  boutiqueCeilingIntensity: number;
  boutiqueBackSpotColor: number;
  boutiqueBackSpotIntensity: number;
  boutiqueBg: number;
  fogDensity: number;
  flicker?: boolean;
}

export const LIGHTING_STUDIO_PRESETS: LightingStudioPreset[] = [
  {
    key: 'boutique',
    label: 'Boetiek Standaard',
    kelvin: '3200K',
    swatch: '#f6c370',
    description: 'Warm atelier-spotlicht met gebalanceerde reflecties op glas en messing.',
    exposure: 1.15,
    envIntensity: 1.0,
    hemiSky: 0xfff1dc,
    hemiGround: 0x3a2416,
    hemiIntensity: 0.85,
    keyColor: 0xffeed6,
    keyIntensity: 2.35,
    keyElevation: 4.8,
    keyRadius: 4.25,
    keyBaseAngleDeg: 41,
    fillColor: 0xeadfce,
    fillIntensity: 0.85,
    rimColor: 0xf6c370,
    rimIntensity: 1.25,
    softbox1Color: 0xfff2db,
    softbox1Intensity: 3.4,
    softbox2Color: 0xffdfad,
    softbox2Intensity: 2.2,
    ledColor: 0xffdfa8,
    ledIntensity: 1.55,
    boutiqueCeilingColor: 0xffdfad,
    boutiqueCeilingIntensity: 2.35,
    boutiqueBackSpotColor: 0xffd796,
    boutiqueBackSpotIntensity: 2.6,
    boutiqueBg: 0x160f0a,
    fogDensity: 0.032,
  },
  {
    key: 'golden_hour',
    label: 'Golden Hour',
    kelvin: '2600K',
    swatch: '#f59e0b',
    description: 'Laagstaande zon met diepe amber-, koper- en gouden randlichten.',
    exposure: 1.22,
    envIntensity: 1.1,
    hemiSky: 0xffd39e,
    hemiGround: 0x4a2210,
    hemiIntensity: 0.95,
    keyColor: 0xffab52,
    keyIntensity: 3.35,
    keyElevation: 2.1,
    keyRadius: 5.0,
    keyBaseAngleDeg: 62,
    fillColor: 0xffd7b8,
    fillIntensity: 0.72,
    rimColor: 0xff7b39,
    rimIntensity: 2.15,
    softbox1Color: 0xffbe73,
    softbox1Intensity: 4.2,
    softbox2Color: 0xff985c,
    softbox2Intensity: 2.6,
    ledColor: 0xffb454,
    ledIntensity: 1.85,
    boutiqueCeilingColor: 0xffb968,
    boutiqueCeilingIntensity: 2.65,
    boutiqueBackSpotColor: 0xff8f40,
    boutiqueBackSpotIntensity: 3.1,
    boutiqueBg: 0x1d1109,
    fogDensity: 0.028,
  },
  {
    key: 'cold_museum',
    label: 'Cold Museum',
    kelvin: '6500K',
    swatch: '#7dd3fc',
    description: 'Helder galerielicht voor maximale kristal-, chroom- en reliëfdefinitie.',
    exposure: 1.18,
    envIntensity: 1.35,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x1e293b,
    hemiIntensity: 1.05,
    keyColor: 0xe8f4ff,
    keyIntensity: 2.75,
    keyElevation: 5.4,
    keyRadius: 3.8,
    keyBaseAngleDeg: 28,
    fillColor: 0xbae6fd,
    fillIntensity: 1.05,
    rimColor: 0x7dd3fc,
    rimIntensity: 1.85,
    softbox1Color: 0xf0f9ff,
    softbox1Intensity: 4.4,
    softbox2Color: 0xcbe7ff,
    softbox2Intensity: 3.1,
    ledColor: 0xdbeafe,
    ledIntensity: 1.75,
    boutiqueCeilingColor: 0xe2f0ff,
    boutiqueCeilingIntensity: 2.55,
    boutiqueBackSpotColor: 0xbfe3ff,
    boutiqueBackSpotIntensity: 2.8,
    boutiqueBg: 0x0d131a,
    fogDensity: 0.024,
  },
  {
    key: 'soft_candlelight',
    label: 'Soft Candlelight',
    kelvin: '1900K',
    swatch: '#ea580c',
    description: 'Intiem kaarslicht met subtiele vlambeweging en rijke schaduwen.',
    exposure: 0.98,
    envIntensity: 0.58,
    hemiSky: 0xffb878,
    hemiGround: 0x170b05,
    hemiIntensity: 0.42,
    keyColor: 0xff8a3d,
    keyIntensity: 2.45,
    keyElevation: 1.55,
    keyRadius: 3.4,
    keyBaseAngleDeg: 35,
    fillColor: 0xb45309,
    fillIntensity: 0.36,
    rimColor: 0xf59e0b,
    rimIntensity: 1.95,
    softbox1Color: 0xff9d4d,
    softbox1Intensity: 2.2,
    softbox2Color: 0xd97706,
    softbox2Intensity: 1.35,
    ledColor: 0xff9933,
    ledIntensity: 1.2,
    boutiqueCeilingColor: 0xff9b4a,
    boutiqueCeilingIntensity: 1.45,
    boutiqueBackSpotColor: 0xff7b29,
    boutiqueBackSpotIntensity: 2.1,
    boutiqueBg: 0x0b0603,
    fogDensity: 0.044,
    flicker: true,
  },
];

export function getLightingPreset(key: LightingPresetKey): LightingStudioPreset {
  return LIGHTING_STUDIO_PRESETS.find((p) => p.key === key) || LIGHTING_STUDIO_PRESETS[0];
}
