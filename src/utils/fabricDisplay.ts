import type { FactoryFabricColor } from '../types/catalogue';

export function getDisplayColorName(color: FactoryFabricColor): string {
  return color.colorName.trim();
}
