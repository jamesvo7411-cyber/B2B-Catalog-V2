import type { CatalogueMetadata, GarmentCategory, GarmentGender, MetallicTheme } from '../types/catalogue';
import type { SectionId } from '../utils/catalogueOrder';
import type { CareSymbolSpec, StretchCategory } from '../utils/fabricEditorial';
import type { Language } from './LanguageContext';

export const CATALOGUE_META_VI: CatalogueMetadata = {
  season: 'Dream Tomorrow (DT) — Catalogue B2B Khổ Ngang',
  edition: 'Năng Lực CM · OEM · ODM & Bộ Sưu Tập 43 Thiết Kế',
  subtitle:
    'Hồ sơ năng lực sản xuất và thư viện chất liệu B2B của Dream Tomorrow (DT), được cấu trúc chuẩn mực cho đối tác gia công CM, OEM và ODM.',
  presentationNote:
    'Hệ thống khung ảnh liên kết trực tiếp với từng mã thiết kế và bảng màu vải chính thức. Kéo thả tệp ảnh từ máy tính vào bất kỳ khung Studio nào để xem trước trực tiếp.',
  contactPhone: '0392 52 68 52',
  contactEmail: 'contact@dtuniforms.com',
  showroomUrl: 'https://www.dtuniforms.com',
};

export const CATEGORIES_VI: Record<
  GarmentCategory,
  { name: string; craftFocus: string }
> = {
  Trousers: {
    name: 'Quần Tây',
    craftFocus: 'Phom quần tây đứng dáng, cạp đỉa thanh lịch và đường cắt túi tinh gọn',
  },
  Shorts: {
    name: 'Quần Short',
    craftFocus: 'Kaki và vải tây A82 co giãn nhẹ, gấu lơ-vê sắc nét cùng cạp ôm dáng',
  },
  Polos: {
    name: 'Áo Polo',
    craftFocus: 'Trụ cúc và khóa kéo tinh tế trên nền Cotton-Modal, Piqué 4 Chiều và Slub 20',
  },
  'Tees & V-Necks': {
    name: 'Áo Thun & Cổ Tim',
    craftFocus: 'Chất liệu Cotton chải kỹ, Cotton-Modal thoáng mát và phom dáng ứng dụng cao',
  },
  Skirts: {
    name: 'Chân Váy',
    craftFocus: 'Chân váy chữ A và váy xếp ly kèm quần bảo hộ may liền tinh tế',
  },
};

export const PILLARS_VI = [
  {
    index: '01',
    code: 'CM',
    title: 'Gia Công Cắt May',
    subtitle: 'Vải & Nguyên Phụ Liệu Khách Cung Cấp',
    buyerSupplies: 'Vải cây, phụ liệu & tài liệu kỹ thuật',
    dtDelivers: 'Cắt, may hoàn thiện & kiểm soát chất lượng (QC)',
    detail: 'Cắt rập chuẩn xác và hoàn thiện đường may theo chất liệu cùng thông số riêng của đối tác.',
  },
  {
    index: '02',
    code: 'OEM',
    title: 'Sản Xuất Trọn Gói',
    subtitle: 'Cung Ứng Nguyên Liệu Theo Yêu Cầu',
    buyerSupplies: 'Bảng thông số & mã màu Pantone TCX',
    dtDelivers: '15 dòng vải dệt kim & vải tây sản xuất số lượng lớn',
    detail: 'Chủ động nguồn cung từ 15 dòng vải dệt kim và vải tây tuyển chọn theo đúng hồ sơ kỹ thuật.',
  },
  {
    index: '03',
    code: 'ODM',
    title: 'Thiết Kế Độc Quyền',
    subtitle: 'Bộ Rập Hoàn Chỉnh Sẵn Gắn Nhãn',
    buyerSupplies: 'Nhãn thương hiệu & phân bổ bảng màu',
    dtDelivers: '43 mẫu thiết kế Nam & Nữ hoàn chỉnh',
    detail: '43 phom dáng Nam & Nữ chuẩn mực sẵn sàng gắn nhãn thương hiệu và ra mẫu nhanh chóng.',
  },
] as const;

export const ORDER_MINIMUMS_VI: ReadonlyArray<{
  caseLabel: string;
  minimum: string;
}> = [
  {
    caseLabel: 'Vải dệt mới từ nhà máy',
    minimum: '3.000 yard / màu, khoảng 3.000 sản phẩm (có thể kết hợp mẫu như polo, áo thun)',
  },
  {
    caseLabel: 'Vải nhuộm, casual',
    minimum: 'Khoảng 1.500–1.600 / màu',
  },
  {
    caseLabel: 'Vải có sẵn, casual',
    minimum: '300 / mẫu & màu, hoặc 600+ / màu & mẫu',
  },
];

export const SECTION_LABELS_VI: Record<SectionId, { label: string; shortLabel: string }> = {
  introduction: { label: 'Giới Thiệu', shortLabel: 'Mở Đầu' },
  fabrics: { label: 'Thư Viện Vải', shortLabel: 'Chất Liệu' },
  men: { label: 'Trang Phục Nam', shortLabel: 'Nam' },
  women: { label: 'Trang Phục Nữ', shortLabel: 'Nữ' },
  technical: { label: 'Thông Tin Kỹ Thuật', shortLabel: 'Thông Số' },
};

export const SHORT_CATEGORY_LABEL_VI: Record<GarmentCategory, string> = {
  Trousers: 'Quần Tây',
  Shorts: 'Quần Short',
  Polos: 'Áo Polo',
  'Tees & V-Necks': 'Áo Thun',
  Skirts: 'Chân Váy',
};

export function translateShortCategory(category: GarmentCategory, lang: Language): string {
  if (lang === 'en') return category === 'Tees & V-Necks' ? 'Tees' : category;
  return SHORT_CATEGORY_LABEL_VI[category] ?? category;
}

export const FABRIC_FAMILY_NAMES_VI: Record<string, string> = {
  A82: 'Vải Tây A82 Đứng Phom (330 GSM)',
  A28: 'Vải Tây Mài A28 Thoáng Mát (245–250 GSM)',
  A29: 'Vải Tây Dày Mài A29 Cao Cấp (330–350 GSM)',
  '76': 'Vải Tây Suông Mềm 76 (203 GSM)',
  K03: 'Kaki Cotton Co Giãn K03 (240 GSM)',
  'MODAL NAM': 'Cotton Modal Co Giãn 4 Chiều · Nam',
  'MODAL NỮ': 'Cotton Modal Mềm Mịn · Nữ',
  'PQ 4 CHIỀU / PIQUE NAM – 4 WAYS': 'Cá Sấu Piqué Co Giãn 4 Chiều · Nam',
  'SLUB 20': 'Cotton Slub 20 Nguyên Chất 100%',
  'YODY NỮ': 'Cá Sấu Piqué Đứng Phom · Nữ',
  'CM26 NAM': 'Cotton Chải Kỹ 26s · Nam',
  'CM26 NỮ': 'Cotton Chải Kỹ 26s · Nữ',
  CM36: 'Cotton Co Giãn Dày Dặn CM36 (220 GSM)',
  CM40: 'Cotton Chải Kỹ Mỏng Nhẹ CM40 (125–130 GSM)',
  CM30: 'Cotton Compact Co Giãn 4 Chiều CM30',
};

const COLOR_NAME_MAP_VI: Record<string, string> = {
  black: 'Đen',
  'black beauty': 'Đen Tuyền',
  white: 'Trắng',
  'bright white': 'Trắng Sáng',
  'cream white': 'Trắng Kem',
  cream: 'Kem',
  egret: 'Kem Ngà',
  'stone grey': 'Xám Đá',
  'smoke grey': 'Xám Khói',
  'cement grey': 'Xám Xi Măng',
  'salt-and-pepper grey': 'Xám Tiêu',
  'heather grey': 'Xám Tiêu',
  'heather grey (melange)': 'Xám Tiêu (Melange)',
  'melange grey': 'Xám Melange',
  'charcoal grey': 'Xám Chuột',
  'dark grey': 'Xám Đậm',
  'light grey': 'Xám Nhạt',
  'slate blue-grey': 'Xám Xanh',
  'bean grey': 'Xám Đậu',
  grey: 'Xám',
  fog: 'Xám Sương',
  beige: 'Be',
  khaki: 'Kaki',
  'stone khaki': 'Kaki Đá',
  navy: 'Xanh Navy',
  'dark blue': 'Xanh Đen',
  'sky blue': 'Xanh Da Trời',
  'light blue': 'Xanh Nhạt',
  blue: 'Xanh Dương',
  'sea blue': 'Xanh Biển',
  turquoise: 'Xanh Ngọc',
  'orchid ice': 'Hồng Phấn Nhạt',
  peach: 'Cam Đào',
  mauve: 'Hồng Tím',
  'mauve pink': 'Hồng Vôi',
  brick: 'Đỏ Gạch',
  pink: 'Hồng',
  'light pink': 'Hồng Nhạt',
  'deep pink': 'Hồng Sen',
  'dusty rose': 'Hồng Đất',
  'lotus pink': 'Hồng Sen Nhạt',
  'lime pink': 'Hồng Phấn',
  yellow: 'Vàng',
  'butter yellow': 'Vàng Bơ',
  purple: 'Tím',
  carrot: 'Cam Cà Rốt',
  'cream orange': 'Cam Kem',
  'pastel orange': 'Cam Sữa',
  'deep orange': 'Cam Đậm',
  'terracotta orange': 'Cam Đất',
  brown: 'Nâu Sô-cô-la',
  chocolate: 'Nâu Sô-cô-la',
  green: 'Xanh Ngọc Lục',
  mint: 'Xanh Mint',
  'mint green': 'Xanh Mint',
  olive: 'Xanh Rêu',
  'olive green': 'Xanh Rêu',
  'silver sage': 'Xanh Xám Bạc',
  jade: 'Xanh Ngọc Bích',
};

export function translateColorName(label: string, lang: Language): string {
  if (lang === 'en') return label;
  const trimmed = label.trim();
  const parenMatch = trimmed.match(/^(.*?)\s*(\([^)]*\))$/);
  const base = (parenMatch ? parenMatch[1] : trimmed).trim();
  const suffix = parenMatch ? ` ${parenMatch[2]}` : '';
  const mapped = COLOR_NAME_MAP_VI[base.toLowerCase()];
  if (mapped) return `${mapped}${suffix}`;
  return trimmed;
}

export function translateCategory(category: GarmentCategory | 'All', lang: Language): string {
  if (lang === 'en') return category === 'All' ? 'All' : category;
  if (category === 'All') return 'Tất Cả';
  return CATEGORIES_VI[category]?.name ?? category;
}

export function translateGender(gender: GarmentGender, lang: Language): string {
  if (lang === 'en') return gender;
  return gender === 'Men' ? 'Nam' : 'Nữ';
}

export function translateSectionLabel(
  id: SectionId,
  lang: Language,
  fallbackLabel: string,
  short = false
): string {
  if (lang === 'en') return fallbackLabel;
  return short ? SECTION_LABELS_VI[id].shortLabel : SECTION_LABELS_VI[id].label;
}

export function translateFabricFamilyName(fabricCode: string, lang: Language): string {
  if (lang === 'en') return fabricCode;
  return FABRIC_FAMILY_NAMES_VI[fabricCode] ?? fabricCode;
}

const STRETCH_VI: Record<StretchCategory, { label: string; axisNote: string }> = {
  '4-WAY STRETCH': {
    label: 'CO GIÃN 4 CHIỀU',
    axisNote: 'Đàn hồi đa chiều, giữ phom bền bỉ',
  },
  '2-WAY STRETCH': {
    label: 'CO GIÃN 2 CHIỀU',
    axisNote: 'Co giãn êm ái theo chiều ngang thớ vải',
  },
  'MECHANICAL WEAVE': {
    label: 'DỆT KIM TỰ NHIÊN',
    axisNote: 'Độ rủ tự nhiên của sợi dệt kim',
  },
  'STRUCTURED WOVEN': {
    label: 'VẢI DỆT ĐỨNG PHOM',
    axisNote: 'Bề mặt ổn định, giữ nếp may sắc nét',
  },
};

export function translateStretchProfile(
  label: StretchCategory,
  axisNote: string,
  lang: Language
): { label: string; axisNote: string } {
  if (lang === 'en') return { label, axisNote };
  return STRETCH_VI[label] ?? { label, axisNote };
}

const HANDFEEL_VI: Record<string, string> = {
  'Silky cool-touch · fluid': 'Mịn mát tựa lụa · rủ nhẹ',
  'Dry grainy slub · airy': 'Sợi slub ráo mịn · thoáng khí',
  'Textured micro-piqué · dry': 'Mắt dệt cá sấu · khô ráo',
  'Dense smooth suiting': 'Vải tây dày mịn · đứng phom',
  'Brushed peach-twill': 'Dệt chéo mài nhẹ · êm tay',
  'Fluid draped suiting': 'Vải tây mềm rủ · bay dáng',
  'Fine featherweight': 'Sợi mảnh siêu nhẹ · thoáng mát',
  'Compact dense jersey': 'Thun dệt dày dặn · giữ phom',
  'Compact silky 4-way': 'Sợi mảnh co giãn 4 chiều · êm mịn',
  'Smooth combed finish': 'Bề mặt cotton chải kỹ mịn mướt',
};

export function translateHandfeelTag(tag: string, lang: Language): string {
  if (lang === 'en') return tag;
  return HANDFEEL_VI[tag] ?? tag;
}

export function translateTactileFallback(
  composition: string,
  stretchLabel: StretchCategory,
  lang: Language
): string {
  if (lang === 'en') return '';
  const compLower = composition.toLowerCase();
  const stretchText = STRETCH_VI[stretchLabel]?.label.toLowerCase() ?? 'co giãn cân bằng';
  if (compLower.includes('modal')) {
    return `Chất thun Modal mát mịn tựa lụa với độ rủ mềm mại và khả năng ${stretchText}.`;
  }
  if (compLower.includes('cotton')) {
    return `Bề mặt cotton chải kỹ thoáng khí, mềm mại cùng độ ${stretchText} chuẩn mực.`;
  }
  return `Bề mặt dệt sắc sảo, đứng phom thanh lịch với cấu trúc ${stretchText}.`;
}

export function translateCareSpec(spec: CareSymbolSpec, lang: Language): CareSymbolSpec {
  if (lang === 'en') return spec;
  switch (spec.id) {
    case 'wash':
      return {
        ...spec,
        label: spec.label.includes('Gentle') ? 'Giặt nhẹ 30°' : 'Giặt 30°C',
        detail: spec.label.includes('Gentle')
          ? 'Giặt nhẹ nước lạnh hoặc giặt khô'
          : 'Giặt máy nước lạnh 30°C (lộn trái)',
      };
    case 'bleach':
      return {
        ...spec,
        label: 'Không tẩy',
        detail: 'Không sử dụng chất tẩy chứa clo',
      };
    case 'iron':
      return {
        ...spec,
        label: spec.label.includes('Low') ? 'Ủi nhiệt thấp' : 'Ủi nhiệt vừa',
        detail: spec.label.includes('Low')
          ? 'Ủi nhẹ tối đa 110°C · ưu tiên bàn ủi hơi nước'
          : 'Ủi ấm tối đa 150°C theo định lượng vải',
      };
    case 'dry':
      return {
        ...spec,
        label: spec.label.includes('Flat') ? 'Phơi phẳng / râm' : 'Phơi râm mát',
        detail: 'Phơi nơi thoáng gió, tránh ánh nắng trực tiếp',
      };
    case 'tumble':
      return {
        ...spec,
        label: 'Không sấy nhiệt',
        detail: 'Không sấy khô bằng máy để bảo toàn độ đàn hồi',
      };
    default:
      return spec;
  }
}

export function translateMetallicThemeLabel(theme: MetallicTheme, lang: Language): string {
  if (lang === 'en') {
    if (theme === 'platinum') return 'Brushed Platinum';
    if (theme === 'champagne') return 'Champagne Brass';
    return 'Graphite Steel';
  }
  if (theme === 'platinum') return 'Bạch Kim Mờ';
  if (theme === 'champagne') return 'Đồng Sâm-Panh';
  return 'Thép Graphite';
}

export function translateComposition(comp: string, lang: Language): string {
  if (lang === 'en') return comp;
  return comp
    .replace(/Swatch book:/gi, 'Theo bảng vải:')
    .replace(/product text states/gi, 'mô tả sản phẩm ghi')
    .replace(/Combed/gi, 'Chải kỹ')
    .replace(/Featherweight/gi, 'Siêu nhẹ')
    .replace(/4-Way Piqué/gi, 'Cá sấu Piqué 4 chiều')
    .replace(/Slub 20 knit/gi, 'Dệt Slub 20')
    .replace(/CM26-F/gi, 'CM26 Nữ')
    .replace(/MODAL-M/gi, 'MODAL NAM');
}

export function translateSlotBadgeLabel(label: string, lang: Language): string {
  if (lang === 'en') return label;
  const map: Record<string, string> = {
    'Hero Silhouette': 'Dáng Áo / Quần Chính',
    'Primary image': 'Ảnh Chính',
    'Detail 01': 'Chi Tiết 01',
    'Detail 02': 'Chi Tiết 02',
    'Detail 03': 'Chi Tiết 03',
    'Fabric Drape': 'Mẫu Vải & Độ Rủ',
    'Fabric Image': 'Bề Mặt Vải',
    'Custom Detail': 'Chi Tiết Bổ Sung',
    Hero: 'Ảnh Chính',
    Pocket: 'Chi Tiết Túi / Cổ',
    Seam: 'Đường May',
    Swatch: 'Mẫu Vải',
    Detail: 'Chi Tiết',
  };
  return map[label] ?? label;
}

export const SIZE_CHART_VI = {
  womenTitleLine1: 'Bảng Size',
  womenTitleLine2: 'Trang Phục Nữ',
  menTitleLine1: 'Bảng Size',
  menTitleLine2: 'Trang Phục Nam',
  topTableTitle: 'Áo Polo & Áo Thun',
  bottomTableTitle: 'Quần Tây, Quần Short & Chân Váy',
  topHeaders: [
    'Size',
    'Rộng vai (cm)',
    'Vòng ngực (cm)',
    'Dài áo (cm)',
    'Cân nặng (kg)',
    'Chiều cao (cm)',
  ] as [string, string, string, string, string, string],
  bottomHeaders: [
    'Size',
    'Vòng eo (cm)',
    'Vòng mông (cm)',
    'Dài quần (cm)',
    'Cân nặng (kg)',
    'Chiều cao (cm)',
  ] as [string, string, string, string, string, string],
  tolerance: 'Sai số cho phép: ±3 cm · Phát triển trên hệ rập chuẩn ứng dụng hằng ngày',
} as const;

export const THANK_YOU_VI = {
  seriesLabel: 'D.T Apparel · Bộ Sưu Tập 01',
  closingFolio: 'Trang Kết',
  eyebrow: 'Dream Tomorrow · Đối Tác Sản Xuất Chiến Lược',
  heading: 'Chỉn Chu Từng Đường Kim, Vững Vàng Cùng Thương Hiệu.',
  body: 'Trân trọng cảm ơn Quý đối tác đã dành thời gian khám phá bộ sưu tập 43 mẫu thiết kế và thư viện chất liệu của Dream Tomorrow. Vui lòng gửi mã thiết kế hoặc mã vải để chúng tôi hỗ trợ cắt mẫu, nhuộm màu riêng và báo giá sản xuất nhanh chóng.',
  nextSteps: [
    {
      num: '01',
      title: 'Duyệt Vải & Lên Mẫu',
      detail: 'Ra rập đối mẫu, nhuộm màu phòng lab & duyệt phụ liệu',
    },
    {
      num: '02',
      title: '15 Dòng Vải Tuyển Chọn',
      detail: 'Cá sấu Piqué, thun Cotton-Modal & vải tây cao cấp',
    },
    {
      num: '03',
      title: 'Gia Công CM / OEM / ODM',
      detail: 'Từ 300 sp vải có sẵn · 1.500–3.000 nhuộm / dệt mới',
    },
  ],
  deskLabel: 'Bộ Phận Tư Vấn & Đơn Hàng Doanh Nghiệp',
  tagline: '“Work your shift, own your style.”',
} as const;
