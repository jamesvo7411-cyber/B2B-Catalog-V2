// Auto-measured pixel statistics sampled directly from public/assets/fabric-swatches/
// No color values invented: avgHex = arithmetic sRGB mean of central swatch crop;
// yarnDarkHex (~18th pct luminance) & yarnLightHex (~82nd pct luminance) represent the two dominant supporting yarn tones.

export interface MeasuredSwatchColorStats {
  avgHex: string;
  yarnDarkHex: string;
  yarnLightHex: string;
  isScannedPhysical: boolean;
}

export const MEASURED_SWATCH_COLORS: Record<string, MeasuredSwatchColorStats> = {
  "A82::Stone Grey": {
    "avgHex": "#252734",
    "yarnDarkHex": "#20212F",
    "yarnLightHex": "#2B2C39",
    "isScannedPhysical": true
  },
  "A82::Smoke Grey": {
    "avgHex": "#CFCED2",
    "yarnDarkHex": "#CCCACF",
    "yarnLightHex": "#D3D1D6",
    "isScannedPhysical": true
  },
  "A82::Black": {
    "avgHex": "#030308",
    "yarnDarkHex": "#010105",
    "yarnLightHex": "#040409",
    "isScannedPhysical": true
  },
  "A82::Beige": {
    "avgHex": "#C6B8B3",
    "yarnDarkHex": "#C1B2AD",
    "yarnLightHex": "#CBBEB8",
    "isScannedPhysical": true
  },
  "A28::Black": {
    "avgHex": "#04050D",
    "yarnDarkHex": "#02020A",
    "yarnLightHex": "#060710",
    "isScannedPhysical": true
  },
  "A28::Khaki": {
    "avgHex": "#B3A091",
    "yarnDarkHex": "#A99586",
    "yarnLightHex": "#BDAC9D",
    "isScannedPhysical": true
  },
  "A28::Navy": {
    "avgHex": "#03071B",
    "yarnDarkHex": "#010417",
    "yarnLightHex": "#040A20",
    "isScannedPhysical": true
  },
  "A28::Grey": {
    "avgHex": "#B8BCC6",
    "yarnDarkHex": "#B1B6C0",
    "yarnLightHex": "#BEC2CB",
    "isScannedPhysical": true
  },
  "A29::Black": {
    "avgHex": "#04040B",
    "yarnDarkHex": "#020209",
    "yarnLightHex": "#06060D",
    "isScannedPhysical": true
  },
  "A29::Navy": {
    "avgHex": "#050D27",
    "yarnDarkHex": "#020921",
    "yarnLightHex": "#07112C",
    "isScannedPhysical": true
  },
  "A29::Grey": {
    "avgHex": "#BBBEC8",
    "yarnDarkHex": "#B8BBC6",
    "yarnLightHex": "#BEC1CB",
    "isScannedPhysical": true
  },
  "A29::Khaki": {
    "avgHex": "#BBA89B",
    "yarnDarkHex": "#B7A497",
    "yarnLightHex": "#BEAC9F",
    "isScannedPhysical": true
  },
  "K03::Black": {
    "avgHex": "#05050D",
    "yarnDarkHex": "#03030B",
    "yarnLightHex": "#07070E",
    "isScannedPhysical": true
  },
  "K03::Olive Green": {
    "avgHex": "#68776C",
    "yarnDarkHex": "#647369",
    "yarnLightHex": "#6C7B6F",
    "isScannedPhysical": true
  },
  "K03::Navy": {
    "avgHex": "#091435",
    "yarnDarkHex": "#030C2B",
    "yarnLightHex": "#101C3E",
    "isScannedPhysical": true
  },
  "K03::Khaki": {
    "avgHex": "#BAB0A0",
    "yarnDarkHex": "#B4AA99",
    "yarnLightHex": "#C0B7A6",
    "isScannedPhysical": true
  },
  "MODAL NAM::Slate Blue-Grey": {
    "avgHex": "#71808E",
    "yarnDarkHex": "#667684",
    "yarnLightHex": "#7C8A98",
    "isScannedPhysical": true
  },
  "MODAL NAM::Mint": {
    "avgHex": "#6F828A",
    "yarnDarkHex": "#677A82",
    "yarnLightHex": "#778A91",
    "isScannedPhysical": true
  },
  "MODAL NAM::Charcoal Grey": {
    "avgHex": "#ABABB2",
    "yarnDarkHex": "#A1A1A9",
    "yarnLightHex": "#B5B5BA",
    "isScannedPhysical": true
  },
  "MODAL NAM::Dark Grey": {
    "avgHex": "#84889A",
    "yarnDarkHex": "#777B8C",
    "yarnLightHex": "#9296A7",
    "isScannedPhysical": true
  },
  "MODAL NAM::Black": {
    "avgHex": "#040409",
    "yarnDarkHex": "#020206",
    "yarnLightHex": "#06060B",
    "isScannedPhysical": true
  },
  "MODAL NAM::White": {
    "avgHex": "#DCDCE5",
    "yarnDarkHex": "#DAD9E3",
    "yarnLightHex": "#DFDEE7",
    "isScannedPhysical": true
  },
  "MODAL NAM::Navy": {
    "avgHex": "#05122C",
    "yarnDarkHex": "#020D25",
    "yarnLightHex": "#071732",
    "isScannedPhysical": true
  },
  "MODAL NAM::Light Grey": {
    "avgHex": "#B3B4BD",
    "yarnDarkHex": "#A9AAB4",
    "yarnLightHex": "#BDBEC5",
    "isScannedPhysical": true
  },
  "MODAL NỮ::Pink": {
    "avgHex": "#D49FBB",
    "yarnDarkHex": "#D297B5",
    "yarnLightHex": "#D6A8C1",
    "isScannedPhysical": true
  },
  "MODAL NỮ::Yellow": {
    "avgHex": "#DCBE95",
    "yarnDarkHex": "#DBB98B",
    "yarnLightHex": "#DEC29E",
    "isScannedPhysical": true
  },
  "MODAL NỮ::Purple": {
    "avgHex": "#A57DA8",
    "yarnDarkHex": "#9B709E",
    "yarnLightHex": "#AF8AB1",
    "isScannedPhysical": true
  },
  "PQ 4 CHIỀU / PIQUE NAM – 4 WAYS::Black": {
    "avgHex": "#0C0C0C",
    "yarnDarkHex": "#000000",
    "yarnLightHex": "#171817",
    "isScannedPhysical": false
  },
  "PQ 4 CHIỀU / PIQUE NAM – 4 WAYS::White": {
    "avgHex": "#D3D2D2",
    "yarnDarkHex": "#BDBBBA",
    "yarnLightHex": "#EBEBEE",
    "isScannedPhysical": false
  },
  "PQ 4 CHIỀU / PIQUE NAM – 4 WAYS::Light Pink": {
    "avgHex": "#7D584A",
    "yarnDarkHex": "#4F2C1F",
    "yarnLightHex": "#AF897A",
    "isScannedPhysical": false
  },
  "PQ 4 CHIỀU / PIQUE NAM – 4 WAYS::Peach": {
    "avgHex": "#A33B24",
    "yarnDarkHex": "#630401",
    "yarnLightHex": "#CF6142",
    "isScannedPhysical": false
  },
  "PQ 4 CHIỀU / PIQUE NAM – 4 WAYS::Dark Blue": {
    "avgHex": "#1F1E20",
    "yarnDarkHex": "#050606",
    "yarnLightHex": "#383639",
    "isScannedPhysical": false
  },
  "PQ 4 CHIỀU / PIQUE NAM – 4 WAYS::Turquoise": {
    "avgHex": "#0E3F4A",
    "yarnDarkHex": "#01181C",
    "yarnLightHex": "#18697D",
    "isScannedPhysical": false
  },
  "PQ 4 CHIỀU / PIQUE NAM – 4 WAYS::Navy": {
    "avgHex": "#1D2123",
    "yarnDarkHex": "#03070B",
    "yarnLightHex": "#383C3A",
    "isScannedPhysical": false
  },
  "PQ 4 CHIỀU / PIQUE NAM – 4 WAYS::Light Grey": {
    "avgHex": "#7F7F78",
    "yarnDarkHex": "#56564D",
    "yarnLightHex": "#B3B3AD",
    "isScannedPhysical": false
  },
  "SLUB 20::Dusty Rose": {
    "avgHex": "#A87F81",
    "yarnDarkHex": "#A07678",
    "yarnLightHex": "#B08789",
    "isScannedPhysical": true
  },
  "SLUB 20::Khaki": {
    "avgHex": "#988A75",
    "yarnDarkHex": "#8E806D",
    "yarnLightHex": "#A2937E",
    "isScannedPhysical": true
  },
  "SLUB 20::Dark Blue": {
    "avgHex": "#1B2032",
    "yarnDarkHex": "#131829",
    "yarnLightHex": "#23283A",
    "isScannedPhysical": true
  },
  "SLUB 20::Terracotta Orange": {
    "avgHex": "#926759",
    "yarnDarkHex": "#875C50",
    "yarnLightHex": "#9D7162",
    "isScannedPhysical": true
  },
  "SLUB 20::Stone Grey": {
    "avgHex": "#818A91",
    "yarnDarkHex": "#767F87",
    "yarnLightHex": "#8B959B",
    "isScannedPhysical": true
  },
  "SLUB 20::Black": {
    "avgHex": "#020205",
    "yarnDarkHex": "#000002",
    "yarnLightHex": "#030307",
    "isScannedPhysical": true
  },
  "SLUB 20::White": {
    "avgHex": "#E9E9ED",
    "yarnDarkHex": "#E7E6EA",
    "yarnLightHex": "#ECEBEF",
    "isScannedPhysical": true
  },
  "CM26 NAM::Sky Blue": {
    "avgHex": "#82A3D5",
    "yarnDarkHex": "#7A9DD0",
    "yarnLightHex": "#8AA9D9",
    "isScannedPhysical": true
  },
  "CM26 NAM::Black": {
    "avgHex": "#07060D",
    "yarnDarkHex": "#030309",
    "yarnLightHex": "#090810",
    "isScannedPhysical": true
  },
  "CM26 NAM::Dark Blue": {
    "avgHex": "#2A2F42",
    "yarnDarkHex": "#22273B",
    "yarnLightHex": "#31374A",
    "isScannedPhysical": true
  },
  "CM26 NAM::Khaki": {
    "avgHex": "#968A7D",
    "yarnDarkHex": "#8F8376",
    "yarnLightHex": "#9C9184",
    "isScannedPhysical": true
  },
  "CM26 NAM::Peach": {
    "avgHex": "#F29B7D",
    "yarnDarkHex": "#EF9071",
    "yarnLightHex": "#F4A589",
    "isScannedPhysical": true
  },
  "CM26 NAM::Stone Grey": {
    "avgHex": "#777E87",
    "yarnDarkHex": "#6B727B",
    "yarnLightHex": "#828B92",
    "isScannedPhysical": true
  },
  "CM26 NAM::White": {
    "avgHex": "#E9E8ED",
    "yarnDarkHex": "#E6E5EB",
    "yarnLightHex": "#EBEAF0",
    "isScannedPhysical": true
  },
  "CM26 NAM::Navy": {
    "avgHex": "#0B1535",
    "yarnDarkHex": "#030B29",
    "yarnLightHex": "#121E41",
    "isScannedPhysical": true
  },
  "CM26 NỮ::Deep Orange": {
    "avgHex": "#E06D62",
    "yarnDarkHex": "#DD665D",
    "yarnLightHex": "#E37368",
    "isScannedPhysical": true
  },
  "CM26 NỮ::White": {
    "avgHex": "#D6D5DA",
    "yarnDarkHex": "#D4D3D9",
    "yarnLightHex": "#D8D7DC",
    "isScannedPhysical": true
  },
  "CM26 NỮ::Black": {
    "avgHex": "#030207",
    "yarnDarkHex": "#010105",
    "yarnLightHex": "#050409",
    "isScannedPhysical": true
  },
  "CM26 NỮ::Deep Pink": {
    "avgHex": "#B0075A",
    "yarnDarkHex": "#AA0454",
    "yarnLightHex": "#B50960",
    "isScannedPhysical": true
  },
  "CM26 NỮ::Grey": {
    "avgHex": "#727486",
    "yarnDarkHex": "#6A6C7D",
    "yarnLightHex": "#7A7D8E",
    "isScannedPhysical": true
  },
  "CM36::Heather Grey (Melange)": {
    "avgHex": "#A7A7B0",
    "yarnDarkHex": "#9D9EA9",
    "yarnLightHex": "#B1B0B8",
    "isScannedPhysical": true
  },
  "CM36::Black": {
    "avgHex": "#000004",
    "yarnDarkHex": "#000002",
    "yarnLightHex": "#010005",
    "isScannedPhysical": true
  },
  "CM36::White": {
    "avgHex": "#D0CED5",
    "yarnDarkHex": "#CFCCD3",
    "yarnLightHex": "#D2CFD6",
    "isScannedPhysical": true
  },
  "CM36::Blue": {
    "avgHex": "#8FB4D4",
    "yarnDarkHex": "#8AB1D3",
    "yarnLightHex": "#93B7D6",
    "isScannedPhysical": true
  },
  "CM36::Navy": {
    "avgHex": "#01092B",
    "yarnDarkHex": "#010523",
    "yarnLightHex": "#020E32",
    "isScannedPhysical": true
  },
  "CM36::Cream": {
    "avgHex": "#E5D8C9",
    "yarnDarkHex": "#E3D5C6",
    "yarnLightHex": "#E8DBCB",
    "isScannedPhysical": true
  },
  "CM40::Black": {
    "avgHex": "#020207",
    "yarnDarkHex": "#010105",
    "yarnLightHex": "#040309",
    "isScannedPhysical": true
  },
  "CM40::White": {
    "avgHex": "#DDDCE2",
    "yarnDarkHex": "#DBDAE0",
    "yarnLightHex": "#DEDDE3",
    "isScannedPhysical": true
  },
  "CM40::Stone Grey": {
    "avgHex": "#747E8C",
    "yarnDarkHex": "#6F7887",
    "yarnLightHex": "#798391",
    "isScannedPhysical": true
  },
  "CM40::Peach": {
    "avgHex": "#EF9177",
    "yarnDarkHex": "#ED8B70",
    "yarnLightHex": "#F1977E",
    "isScannedPhysical": true
  },
  "CM40::Yellow": {
    "avgHex": "#F2CF47",
    "yarnDarkHex": "#F1CE40",
    "yarnLightHex": "#F3D14C",
    "isScannedPhysical": true
  },
  "CM40::Navy": {
    "avgHex": "#01071E",
    "yarnDarkHex": "#010418",
    "yarnLightHex": "#020923",
    "isScannedPhysical": true
  },
  "76::Grey": {
    "avgHex": "#8E898D",
    "yarnDarkHex": "#858185",
    "yarnLightHex": "#969295",
    "isScannedPhysical": true
  },
  "76::Black": {
    "avgHex": "#05050C",
    "yarnDarkHex": "#030209",
    "yarnLightHex": "#07070E",
    "isScannedPhysical": true
  },
  "YODY NỮ::Deep Orange": {
    "avgHex": "#C0615D",
    "yarnDarkHex": "#B65653",
    "yarnLightHex": "#CA6D66",
    "isScannedPhysical": true
  },
  "YODY NỮ::Brown": {
    "avgHex": "#1A0B0E",
    "yarnDarkHex": "#15070B",
    "yarnLightHex": "#1E0E11",
    "isScannedPhysical": true
  },
  "YODY NỮ::Pastel Orange": {
    "avgHex": "#BD8974",
    "yarnDarkHex": "#B8826E",
    "yarnLightHex": "#C29079",
    "isScannedPhysical": true
  },
  "YODY NỮ::Grey": {
    "avgHex": "#7E819A",
    "yarnDarkHex": "#6A6D8C",
    "yarnLightHex": "#9093A7",
    "isScannedPhysical": true
  },
  "YODY NỮ::Deep Pink": {
    "avgHex": "#B82163",
    "yarnDarkHex": "#B01D5B",
    "yarnLightHex": "#C1256B",
    "isScannedPhysical": true
  },
  "YODY NỮ::White": {
    "avgHex": "#E1E1E9",
    "yarnDarkHex": "#DCDBE5",
    "yarnLightHex": "#E6E6ED",
    "isScannedPhysical": true
  },
  "YODY NỮ::Black": {
    "avgHex": "#010101",
    "yarnDarkHex": "#000000",
    "yarnLightHex": "#010101",
    "isScannedPhysical": true
  },
  "YODY NỮ::Green": {
    "avgHex": "#80D3C7",
    "yarnDarkHex": "#75CEC2",
    "yarnLightHex": "#8CD8CC",
    "isScannedPhysical": true
  },
  "YODY NỮ::Mauve Pink": {
    "avgHex": "#C469AB",
    "yarnDarkHex": "#B95BA1",
    "yarnLightHex": "#CE75B5",
    "isScannedPhysical": true
  },
  "CM30::Cream White": {
    "avgHex": "#D7D3D2",
    "yarnDarkHex": "#D6D2D1",
    "yarnLightHex": "#D8D4D3",
    "isScannedPhysical": true
  },
  "CM30::Silver Sage": {
    "avgHex": "#877262",
    "yarnDarkHex": "#816C5C",
    "yarnLightHex": "#8D7968",
    "isScannedPhysical": true
  },
  "CM30::Olive Green": {
    "avgHex": "#20180D",
    "yarnDarkHex": "#1B130A",
    "yarnLightHex": "#251C0F",
    "isScannedPhysical": true
  }
};

export function getMeasuredSwatchColor(
  fabricCode: string,
  colorName: string
): MeasuredSwatchColorStats | undefined {
  return MEASURED_SWATCH_COLORS[`${fabricCode}::${colorName}`];
}
