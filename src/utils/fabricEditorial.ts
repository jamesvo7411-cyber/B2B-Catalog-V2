import type { FactoryFabricColor } from '../types/catalogue';

export type StretchCategory =
  | '4-WAY STRETCH'
  | '2-WAY STRETCH'
  | 'MECHANICAL WEAVE'
  | 'STRUCTURED WOVEN';

export interface StretchProfile {
  label: StretchCategory;
  /** 1..4 bars filled for architectural stretch meter */
  level: 1 | 2 | 3 | 4;
  axisNote: string;
}

export interface CareSymbolSpec {
  id: 'wash' | 'bleach' | 'iron' | 'dry' | 'tumble';
  label: string;
  detail: string;
}

export function isLegacyFloatingSwatchProgram(fabricCode: string): boolean {
  return fabricCode === 'PQ 4 CHIỀU / PIQUE NAM – 4 WAYS';
}

export function deriveStretchProfile(
  fabricCode: string,
  composition: string,
  stretchFeelNote: string
): StretchProfile {
  const combined = `${fabricCode} ${composition} ${stretchFeelNote}`.toLowerCase();

  if (
    combined.includes('4 chiều') ||
    combined.includes('4-way') ||
    combined.includes('4 way') ||
    combined.includes('30d') ||
    (combined.includes('spandex') &&
      (combined.includes('5%') ||
        combined.includes('7%') ||
        combined.includes('8%') ||
        combined.includes('10%') ||
        combined.includes('modal') ||
        combined.includes('yody')))
  ) {
    return {
      label: '4-WAY STRETCH',
      level: 4,
      axisNote: 'Warp & weft recovery',
    };
  }

  if (
    combined.includes('spandex') ||
    combined.includes('elastane') ||
    combined.includes('stretch') ||
    combined.includes('co giãn')
  ) {
    return {
      label: '2-WAY STRETCH',
      level: 3,
      axisNote: 'Cross-grain comfort give',
    };
  }

  if (
    combined.includes('knit') ||
    combined.includes('jersey') ||
    combined.includes('piqué') ||
    combined.includes('pique') ||
    combined.includes('slub') ||
    combined.includes('cm26') ||
    combined.includes('cm36') ||
    combined.includes('cm40')
  ) {
    return {
      label: 'MECHANICAL WEAVE',
      level: 2,
      axisNote: 'Natural knit yield',
    };
  }

  return {
    label: 'STRUCTURED WOVEN',
    level: 1,
    axisNote: 'Tailored drape stability',
  };
}

export function deriveTactileOneLiner(
  stretchFeelNote: string,
  composition: string,
  stretchLabel: StretchCategory
): string {
  const cleanNote = stretchFeelNote.replace(/\s+/g, ' ').trim();
  if (cleanNote) {
    // Keep concise single-sentence tactile cue
    const firstSentence = cleanNote.split(/(?<=[.!?])\s+/)[0] ?? cleanNote;
    return firstSentence.length > 118
      ? `${firstSentence.slice(0, 115).trimEnd()}…`
      : firstSentence;
  }
  const compLower = composition.toLowerCase();
  if (compLower.includes('modal')) {
    return `Silky cool-touch jersey with fluid drape and ${stretchLabel.toLowerCase()}.`;
  }
  if (compLower.includes('cotton')) {
    return `Breathable combed cotton handfeel with balanced ${stretchLabel.toLowerCase()}.`;
  }
  return `Crisp tailored mill finish with ${stretchLabel.toLowerCase()}.`;
}

export function deriveHandfeelTag(
  fabricCode: string,
  composition: string,
  stretchFeelNote: string
): string {
  const text = `${fabricCode} ${composition} ${stretchFeelNote}`.toLowerCase();
  if (text.includes('modal')) return 'Silky cool-touch · fluid';
  if (text.includes('slub')) return 'Dry grainy slub · airy';
  if (text.includes('yody') || text.includes('pique') || text.includes('piqué')) {
    return 'Textured micro-piqué · dry';
  }
  if (text.includes('a82') || text.includes('a29')) return 'Dense smooth suiting';
  if (text.includes('a28') || text.includes('k03')) return 'Brushed peach-twill';
  if (text.includes('76')) return 'Fluid draped suiting';
  if (text.includes('cm40')) return 'Fine featherweight';
  if (text.includes('cm36')) return 'Compact dense jersey';
  if (text.includes('cm30')) return 'Compact silky 4-way';
  return 'Smooth combed finish';
}

export function deriveCareInstructions(
  composition: string,
  weightGsm: string
): CareSymbolSpec[] {
  const lower = composition.toLowerCase();
  const isRayonOrModal = lower.includes('modal') || lower.includes('rayon');
  const isWoolBlend = lower.includes('wool');
  const isHighPoly = lower.includes('poly') && !lower.includes('cotton');

  return [
    {
      id: 'wash',
      label: isWoolBlend ? 'Gentle 30°' : 'Wash 30°C',
      detail: isWoolBlend
        ? 'Delicate cold wash or dry clean'
        : 'Machine wash cold 30°C inside out',
    },
    {
      id: 'bleach',
      label: 'No Bleach',
      detail: 'Do not use chlorine bleach',
    },
    {
      id: 'iron',
      label: isHighPoly || isRayonOrModal ? 'Low Iron' : 'Med Iron',
      detail:
        isHighPoly || isRayonOrModal
          ? 'Cool iron max 110°C · steam lightly'
          : `Warm iron max 150°C (${weightGsm || 'standard mill'})`,
    },
    {
      id: 'dry',
      label: isRayonOrModal ? 'Flat / Shade' : 'Line Dry',
      detail: 'Dry in shade away from direct sun',
    },
    {
      id: 'tumble',
      label: 'No Tumble',
      detail: 'Do not tumble dry to preserve stretch',
    },
  ];
}

export function formatPantoneOrPending(color: FactoryFabricColor): string {
  const ref = color.reference?.trim();
  if (!ref || ref === '-' || ref.toLowerCase().includes('pending')) {
    return 'TCX pending';
  }
  return ref;
}
