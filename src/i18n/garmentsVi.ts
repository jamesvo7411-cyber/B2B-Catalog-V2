import type { GarmentItem } from '../types/catalogue';
import type { Language } from './LanguageContext';

export interface GarmentViCopy {
  title: string;
  summary: string;
  stretchFeelNote: string;
  keyFeatures: string[];
  seamFinish: string;
  pocketConstruction: string;
  detailHints: {
    pocket: string;
    seam: string;
    custom: string;
  };
}

export const GARMENTS_VI: Record<string, GarmentViCopy> = {
  MLPA82: {
    title: 'Quần Tây Nam Ống Đứng Dáng Chuẩn',
    summary:
      'Thiết kế quần tây ống đứng kinh điển từ vải suiting Rayon-Polyester 330 GSM dày mịn, chống nhăn hiệu quả cùng độ rủ sắc nét.',
    stretchFeelNote:
      'Chất liệu vải tây 330 GSM bề mặt đanh mịn, đứng phom và đàn hồi nhẹ đầy thoải mái.',
    keyFeatures: [
      '95% Rayon Polyester, 5% Spandex',
      'Phom ống đứng suông dài thanh lịch',
      'Cạp đỉa luồn thắt lưng kèm khuy cài và khóa kéo',
      '2 túi chéo viền thanh lịch + 2 túi hậu cài cúc',
    ],
    seamFinish: 'Cạp đỉa thắt lưng, khóa kéo ẩn và ống đứng suông dài chuẩn mực',
    pocketConstruction: '4 túi: 2 túi chéo viền trước & 2 túi hậu cài cúc',
    detailHints: {
      pocket: 'Cận cảnh túi chéo viền & cạp quần',
      seam: 'Chi tiết túi hậu bổ viền cài cúc',
      custom: 'Độ rủ ống đứng nơi gấu quần',
    },
  },
  MLPA28: {
    title: 'Quần Tây Nam Ống Đứng Vải Mài A28',
    summary:
      'Quần tây công sở ống đứng từ dòng vải Poly-Rayon-Spandex 75/20/5 thoáng khí, giữ ly sắc sảo xuyên suốt ngày dài.',
    stretchFeelNote:
      'Chất liệu vải tây định lượng trung bình thoáng nhẹ, ít nhăn và linh hoạt khi di chuyển.',
    keyFeatures: [
      '75% Polyester, 20% Rayon, 5% Spandex',
      'Phom ống đứng suông dài chuẩn mực',
      'Cạp đỉa thắt lưng kèm khuy cài và khóa kéo',
      '2 túi chéo trước + 2 túi hậu cài cúc',
    ],
    seamFinish: 'Cạp đỉa thắt lưng, khuy cài khóa kéo & phom ống đứng thanh thoát',
    pocketConstruction: '4 túi: 2 túi chéo trước & 2 túi hậu cài cúc',
    detailHints: {
      pocket: 'Chi tiết túi trước & đường cạp',
      seam: 'Đường may ráp & xử lý bề mặt vải',
      custom: 'Phom dáng tổng thể khi lên mẫu',
    },
  },
  MLPA29: {
    title: 'Quần Tây Nam Ống Đứng Dáng Thu Đông',
    summary:
      'Quần tây định lượng dày dặn mang phom dáng đứng vững chãi, tạo điểm nhấn với đường túi trước uốn cong chữ S tinh tế.',
    stretchFeelNote:
      'Vải tây dày dặn 330–350 GSM cho mùa thu đông, giữ đường ly thẳng tắp và độ rủ chuẩn xác.',
    keyFeatures: [
      '75% Polyester, 20% Rayon, 5% Spandex',
      'Phom ống đứng suông dài lịch lãm',
      'Cạp đỉa thắt lưng kèm khuy cài và khóa kéo',
      '2 túi trước dáng cong chữ S + 2 túi hậu',
    ],
    seamFinish: 'Cạp đỉa thắt lưng, khóa kéo chuẩn & độ rủ đầm tay mùa thu đông',
    pocketConstruction: '4 túi: 2 túi trước uốn cong chữ S mềm mại & 2 túi hậu',
    detailHints: {
      pocket: 'Chi tiết túi cong chữ S & cạp quần',
      seam: 'Cận cảnh đường may & mặt vải A29',
      custom: 'Phom ống đứng dày dặn',
    },
  },
  WBL0001: {
    title: 'Quần Tây Nữ Ống Loе Nhẹ Tôn Dáng',
    summary:
      'Quần tây công sở ống loe nhẹ giúp kéo dài tỷ lệ đôi chân, may trên nền vải Poly-Rayon-Spandex mềm rủ kết hợp gấu lơ-vê bản rộng.',
    stretchFeelNote:
      'Chất vải tây rủ nhẹ 203 GSM chống nhăn tự nhiên và chuyển động uyển chuyển theo từng bước đi.',
    keyFeatures: [
      '76% Polyester, 18% Rayon, 6% Spandex',
      'Phom ống đứng loe nhẹ tôn dáng',
      'Cạp vừa vặn kèm khuy cài và khóa kéo trước',
      'Gấu lơ-vê bản rộng + 3 túi (2 túi chéo trước, 1 túi hậu phải)',
    ],
    seamFinish: 'Cạp vừa, khuy khóa kéo trước & điểm nhấn gấu lơ-vê bản rộng',
    pocketConstruction: '3 túi: 2 túi chéo trước & 1 túi hậu bên phải',
    detailHints: {
      pocket: 'Chi tiết túi chéo & đường cạp vừa',
      seam: 'Gấu lơ-vê bản rộng & đường may tinh tế',
      custom: 'Độ loe nhẹ thanh thoát nơi ống quần',
    },
  },
  MSPA28: {
    title: 'Quần Short Tây Nam Ống Đứng A28',
    summary:
      'Quần short nam phom ống đứng chỉn chu từ chất liệu vải tây A28 ít nhăn, cân bằng hoàn hảo giữa vẻ thanh lịch và sự năng động.',
    stretchFeelNote:
      'Bề mặt vải tây chải mịn đồng bộ dòng quần dài A28 với độ đàn hồi thoáng nhẹ.',
    keyFeatures: [
      '75% Polyester, 20% Rayon, 5% Spandex',
      'Phom ống đứng trên gối gọn gàng',
      'Cạp đỉa tiêu chuẩn kèm khuy cài và khóa kéo',
      '4 túi (2 túi chéo trước, 2 túi hậu)',
    ],
    seamFinish: 'Cạp đỉa thắt lưng tiêu chuẩn kèm khuy cài và khóa kéo',
    pocketConstruction: '4 túi: 2 túi chéo trước & 2 túi hậu bổ viền',
    detailHints: {
      pocket: 'Cận cảnh túi hậu bổ viền & nhãn DT',
      seam: 'Chi tiết cạp sau & đường may đáy',
      custom: 'Cận cảnh túi chéo & khóa kéo trước',
    },
  },
  MSPK03: {
    title: 'Quần Short Kaki Nam Ống Đứng K03',
    summary:
      'Quần short kaki ống đứng khỏe khoắn dệt từ 95% cotton pha spandex, thoáng khí và bền bỉ cho nhịp sống thường nhật.',
    stretchFeelNote:
      'Kaki cotton dày dặn 240 GSM thấm hút tự nhiên kết hợp 5% spandex co giãn linh hoạt.',
    keyFeatures: [
      '95% Cotton, 5% Spandex',
      'Phom quần short kaki ống đứng bền dáng',
      'Cạp đỉa tiêu chuẩn kèm khuy cài và khóa kéo',
      '4 túi (2 túi chéo trước, 2 túi hậu)',
    ],
    seamFinish: 'Cạp đỉa tiêu chuẩn kèm khuy cài và khóa kéo',
    pocketConstruction: '4 túi: 2 túi chéo trước & 2 túi hậu',
    detailHints: {
      pocket: 'Cận cảnh túi hậu & nhãn dệt DT',
      seam: 'Chi tiết cạp quần & khuy khóa kéo',
      custom: 'Bề mặt kaki cotton & đường gấu',
    },
  },
  'WBS0001-A82': {
    title: 'Quần Short Nữ Cạp Cao Gấu Lơ-Vê',
    summary:
      'Quần short nữ cạp cao cắt may sắc sảo từ vải A82 với đường ly giả chạy dọc chính giữa và gấu lơ-vê thanh lịch.',
    stretchFeelNote:
      'Chất liệu vải tây 330 GSM phẳng mịn, đứng phom cao cấp và co giãn nhẹ đầy thoải mái.',
    keyFeatures: [
      '95% Rayon Polyester, 5% Spandex',
      'Cạp cao ôm phẳng phần bụng, phom suông thẳng',
      'Khóa kéo giọt lệ ẩn phía sau',
      'Đường diễu ly chính giữa & gấu lơ-vê vừa vặn',
    ],
    seamFinish: 'Cạp cao phẳng mượt, khóa kéo ẩn phía sau & gấu lơ-vê thanh lịch',
    pocketConstruction: 'Mặt trước tối giản không túi với đường diễu ly chính giữa',
    detailHints: {
      pocket: 'Đường ly giữa & cạp cao mặt trước',
      seam: 'Chi tiết khóa kéo ẩn & đường ráp sau',
      custom: 'Gấu lơ-vê & phom dáng mặt bên',
    },
  },
  'WBS0002-A82': {
    title: 'Quần Short Nữ Dáng Chữ A Cạp Cao',
    summary:
      'Quần short dáng chữ A tôn vòng eo với bản cạp rộng ôm gọn, khóa kéo ẩn phía sau và đường xẻ tà nhỏ bên hông.',
    stretchFeelNote:
      'Vải tây 330 GSM định hình độ xòe chữ A sắc nét và hạn chế nhăn nhàu tối đa.',
    keyFeatures: [
      '95% Rayon Polyester, 5% Spandex',
      'Dáng chữ A xòe nhẹ, cạp cao tôn eo',
      'Bản cạp rộng cắt ôm phẳng thân trước',
      'Khóa kéo ẩn phía sau & xẻ gấu hai bên hông',
    ],
    seamFinish: 'Bản cạp cao ôm eo, khóa kéo sau & xẻ tà nhỏ hai bên gấu',
    pocketConstruction: 'Thiết kế thân trước liền mạch tạo độ xòe chữ A tự nhiên',
    detailHints: {
      pocket: 'Bản cạp rộng & đường xẻ gấu bên hông',
      seam: 'Cận cảnh khóa kéo ẩn phía sau',
      custom: 'Độ xòe gấu chữ A thanh thoát',
    },
  },
  'WBS0003-A82': {
    title: 'Quần Short Nữ Chữ A Chun Sau',
    summary:
      'Quần short chữ A cạp cao kết hợp mặt trước may khuy khóa như quần tây và phần chun co giãn khéo léo phía sau lưng.',
    stretchFeelNote:
      'Chất liệu 330 GSM mịn mượt giữ vững cấu trúc chữ A gọn gàng mà vẫn dễ chăm sóc.',
    keyFeatures: [
      '95% Rayon Polyester, 5% Spandex',
      'Phom dáng chữ A cạp cao',
      'Bản cạp rộng phối chun co giãn lưng sau',
      'Cài khuy và khóa kéo phía trước',
    ],
    seamFinish: 'Cạp trước phẳng kiểu quần tây kết hợp chun lưng sau tinh tế',
    pocketConstruction: 'Túi sườn chéo ẩn khéo léo theo đường cắt chữ A',
    detailHints: {
      pocket: 'Cận cảnh thân trước & khóa kéo',
      seam: 'Chi tiết bản cạp chun phía sau lưng',
      custom: 'Độ rủ dáng chữ A nhìn từ cạnh bên',
    },
  },
  'MPOLO-MD1': {
    title: 'Áo Polo Nam 3 Cúc Cotton Modal',
    summary:
      'Áo polo nam 3 cúc phong cách smart-casual từ thun Cotton-Modal co giãn mát lạnh, hoàn thiện với bo tay chun và xẻ tà 3 cm.',
    stretchFeelNote:
      'Thun Cotton-Modal mịn mướt, chạm mát tức thì, ít nhăn cùng độ co giãn 4 chiều linh hoạt.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Cổ polo · Trụ 3 cúc dài 13 cm',
      'Tay ngắn bo chun gọn gàng',
      'Phom suông vừa kèm xẻ tà 3 cm',
    ],
    seamFinish: 'Cổ polo đứng phom, tay ngắn bo chun & xẻ tà 3 cm',
    pocketConstruction: 'Trụ 3 cúc dài 13 cm; thân áo trơn tối giản',
    detailHints: {
      pocket: 'Cận cảnh trụ 3 cúc dài 13 cm',
      seam: 'Chi tiết cổ polo & bo tay chun',
      custom: 'Độ rủ phom suông chuẩn mực',
    },
  },
  'MPOLO-MD2': {
    title: 'Áo Polo Nam Giả Túi Ngực',
    summary:
      'Áo polo phom suông tinh giản với trụ 2 cúc dài 13 cm, tay ngắn bo chun và điểm nhấn viền túi ngực trang trí thanh lịch.',
    stretchFeelNote:
      'Sợi Cotton-Modal mềm mượt như lụa, thoáng khí, thấm hút tốt và giữ phom ổn định.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Cổ polo · Trụ 2 cúc dài 13 cm',
      '1 chi tiết giả túi ngực tinh tế',
      'Tay ngắn bo chun & xẻ tà 3 cm',
    ],
    seamFinish: 'Cổ polo sắc nét, bo tay chun & xẻ tà 3 cm',
    pocketConstruction: 'Trụ 2 cúc 13 cm kết hợp 1 chi tiết giả túi ngực',
    detailHints: {
      pocket: 'Trụ 2 cúc & điểm nhấn giả túi ngực',
      seam: 'Cận cảnh cổ áo & bo tay chun',
      custom: 'Độ rủ thân áo & đường xẻ tà',
    },
  },
  'MPOLO-MD3': {
    title: 'Áo Polo Nam Khóa Kéo Ánh Kim',
    summary:
      'Phiên bản polo hiện đại thay thế hàng cúc bằng dây khóa kéo ánh kim sáng bóng dài 13 cm trên nền thun Modal co giãn mượt mà.',
    stretchFeelNote:
      'Vải Cotton-Modal siêu mềm mại, tạo cảm giác mát dịu và đàn hồi 4 chiều êm ái.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Cổ polo · Trụ khóa kéo kim loại ánh gương 13 cm',
      'Tay ngắn bo chun ôm nhẹ bắp tay',
      'Phom suông vừa kèm xẻ tà 3 cm',
    ],
    seamFinish: 'Cổ polo, bo tay chun & xẻ tà 3 cm tinh gọn',
    pocketConstruction: 'Trụ khóa kéo kim loại sáng bóng dài 13 cm',
    detailHints: {
      pocket: 'Cận cảnh khóa kéo kim loại 13 cm',
      seam: 'Chi tiết cổ polo & bo tay',
      custom: 'Phom dáng hiện đại trên thân áo',
    },
  },
  'MPOLO-MD4': {
    title: 'Áo Polo Nam Khóa Kéo Giấu Nẹp',
    summary:
      'Áo polo theo tinh thần tối giản đương đại với nẹp khóa kéo giấu phẳng dài 13 cm đồng màu vải và tay áo bo chun.',
    stretchFeelNote:
      'Chất liệu Cotton-Modal thoáng nhẹ, giữ màu bền đẹp và đứng dáng qua nhiều lần giặt.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Cổ polo · Trụ khóa kéo giấu nẹp 13 cm',
      'Tay ngắn bo chun thanh gọn',
      'Phom suông vừa kèm xẻ tà 3 cm',
    ],
    seamFinish: 'Cổ polo chuẩn mực, tay bo chun & xẻ tà 3 cm',
    pocketConstruction: 'Trụ khóa kéo giấu nẹp phẳng dài 13 cm',
    detailHints: {
      pocket: 'Trụ khóa kéo giấu nẹp 13 cm',
      seam: 'Cận cảnh cổ áo & đường bo tay',
      custom: 'Độ rủ phom suông phẳng mượt',
    },
  },
  'MPOLO-PQ1': {
    title: 'Áo Polo Nam Cá Sấu 2 Cúc',
    summary:
      'Áo polo nam 2 cúc dệt từ cotton piqué co giãn 4 chiều thoáng khí, giữ phom vai vuông vắn cùng xẻ tà 3 cm.',
    stretchFeelNote:
      'Mắt dệt cá sấu cotton-spandex đứng phom, mềm tay và co giãn 4 chiều thoải mái.',
    keyFeatures: [
      '95% Cotton, 5% Spandex · Piqué 4 Chiều',
      'Cổ polo · Trụ 2 cúc dài 13 cm',
      'Tay ngắn bo chun',
      'Phom suông vừa kèm xẻ tà 3 cm',
    ],
    seamFinish: 'Cổ polo đứng dáng, tay bo chun & xẻ tà 3 cm',
    pocketConstruction: 'Trụ 2 cúc 13 cm; mặt trước gọn gàng không túi',
    detailHints: {
      pocket: 'Trụ 2 cúc 13 cm & mắt dệt piqué',
      seam: 'Chi tiết cổ polo & bo tay',
      custom: 'Phom áo đứng dáng lịch lãm',
    },
  },
  'MPOLO-PQ2': {
    title: 'Áo Polo Nam Cá Sấu 3 Cúc Bo Dệt',
    summary:
      'Thiết kế polo nam tính từ vải cá sấu 4 chiều với phần trụ 3 cúc kéo dài 15 cm, bo tay dệt gân mịn và xẻ tà 2 cm.',
    stretchFeelNote:
      'Vải cá sấu mắt tổ ong thoáng khí, co giãn 4 chiều và hạn chế xù lông hiệu quả.',
    keyFeatures: [
      '95% Cotton, 5% Spandex · Piqué 4 Chiều',
      'Cổ polo · Trụ 3 cúc dài 15 cm',
      'Tay ngắn phối bo dệt gân chắc chắn',
      'Phom suông vừa kèm xẻ tà 2 cm',
    ],
    seamFinish: 'Cổ polo, bo tay dệt gân mịn & xẻ tà 2 cm',
    pocketConstruction: 'Trụ 3 cúc dáng dài 15 cm',
    detailHints: {
      pocket: 'Trụ 3 cúc 15 cm & mắt vải cá sấu',
      seam: 'Cận cảnh xẻ tà 2 cm & gấu áo',
      custom: 'Chi tiết bo cổ và bo tay dệt gân',
    },
  },
  'MPOLO-PQ3': {
    title: 'Áo Polo Nam Cá Sấu Khóa Kéo Sáng',
    summary:
      'Áo polo cá sấu 4 chiều kết hợp nét lịch thiệp và tinh thần thể thao qua trụ khóa kéo kim loại ánh gương 13 cm cùng tay bo gân.',
    stretchFeelNote:
      'Vải micro-piqué cotton-spandex đanh mịn, giữ cấu trúc cổ áo sắc nét sau nhiều lần giặt.',
    keyFeatures: [
      '95% Cotton, 5% Spandex · Piqué 4 Chiều',
      'Cổ polo · Trụ khóa kéo ánh gương 13 cm',
      'Tay ngắn bo dệt gân',
      'Phom suông vừa kèm xẻ tà 2 cm',
    ],
    seamFinish: 'Cổ polo, bo tay dệt gân & xẻ tà 2 cm',
    pocketConstruction: 'Trụ khóa kéo kim loại ánh gương dài 13 cm',
    detailHints: {
      pocket: 'Cận cảnh khóa kéo ánh gương & cổ áo',
      seam: 'Chi tiết bo tay dệt gân & thân áo',
      custom: 'Phom dáng thể thao lịch lãm',
    },
  },
  'MPOLO-PQ4': {
    title: 'Áo Polo Nam Cá Sấu Khóa Giấu Nẹp',
    summary:
      'Áo polo piqué 4 chiều thiết kế tối giản sang trọng, kết hợp trụ khóa kéo giấu nẹp 13 cm cùng bo tay dệt gân ôm nhẹ.',
    stretchFeelNote:
      'Vải cá sấu cotton co giãn 4 chiều thoáng mát, cấu trúc đứng phom chống bai nhão.',
    keyFeatures: [
      '95% Cotton, 5% Spandex · Piqué 4 Chiều',
      'Cổ polo · Trụ khóa kéo giấu nẹp 13 cm',
      'Tay ngắn bo dệt gân',
      'Phom suông vừa kèm xẻ tà 2 cm',
    ],
    seamFinish: 'Cổ polo, bo tay dệt gân & xẻ tà 2 cm',
    pocketConstruction: 'Trụ khóa kéo ẩn dưới nẹp vải dài 13 cm',
    detailHints: {
      pocket: 'Khóa kéo giấu nẹp 13 cm & cổ polo',
      seam: 'Cận cảnh bo tay dệt gân & bề mặt vải',
      custom: 'Phom suông đứng chuẩn mực',
    },
  },
  'MPOLO-SL201': {
    title: 'Áo Polo Nam Slub 20 · 100% Cotton',
    summary:
      'Áo polo 100% cotton sợi Slub thoáng khí tự nhiên, cắt phom suông sạch sẽ với trụ 3 cúc 13 cm và tay suông không bo.',
    stretchFeelNote:
      'Sợi cotton Slub 20 nguyên chất có vân thớ mộc mạc, bề mặt khô ráo và độ rủ tự nhiên.',
    keyFeatures: [
      '100% Cotton · Dệt Slub 20',
      'Cổ polo · Trụ 3 cúc dài 13 cm',
      'Tay ngắn suông viền gấu gọn gàng',
      'Phom suông vừa kèm xẻ tà 2 cm',
    ],
    seamFinish: 'Cổ polo, tay ngắn suông & xẻ tà 2 cm',
    pocketConstruction: 'Trụ 3 cúc 13 cm trên nền sợi Slub có gân mảnh',
    detailHints: {
      pocket: 'Trụ 3 cúc & vân sợi Slub tự nhiên',
      seam: 'Đường tay suông & xẻ tà 2 cm',
      custom: 'Độ rủ mộc mạc của 100% cotton Slub',
    },
  },
  'MPOLO-SL203': {
    title: 'Áo Polo Nam Khóa Kéo Slub 20',
    summary:
      'Áo polo 100% cotton sợi Slub mang hơi thở đương đại với khóa kéo ánh kim 13 cm bắt sáng tinh tế cùng xẻ tà 3 cm.',
    stretchFeelNote:
      '100% sợi cotton Slub thấm hút nhanh, mang lại cảm giác khô thoáng và sờ tay chắc mịn.',
    keyFeatures: [
      '100% Cotton · Dệt Slub 20',
      'Cổ polo · Trụ khóa kéo ánh gương 13 cm',
      'Tay ngắn suông thoải mái',
      'Phom suông vừa kèm xẻ tà 3 cm',
    ],
    seamFinish: 'Cổ polo, tay ngắn suông & xẻ tà 3 cm',
    pocketConstruction: 'Trụ khóa kéo kim loại ánh gương 13 cm',
    detailHints: {
      pocket: 'Khóa kéo ánh gương 13 cm & thớ vải Slub',
      seam: 'Cận cảnh cổ polo & ống tay suông',
      custom: 'Phom dáng gọn gàng thoáng mát',
    },
  },
  'WPOLO-MD1': {
    title: 'Áo Polo Nữ Tay Lỡ Khóa Kéo Dáng Ôm',
    summary:
      'Áo polo nữ phom ôm năng động trên nền Cotton-Modal co giãn mát mượt, nổi bật với tay lỡ 3/4 thanh lịch và khóa kéo kim loại 21 cm.',
    stretchFeelNote:
      'Chất thun Cotton-Modal mịn mát rũ nhẹ, ôm vừa vặn theo đường nét cơ thể.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Cổ polo · Khóa kéo kim loại xẻ sâu 21 cm',
      'Thiết kế tay lỡ 3/4 thanh thoát',
      'Phom ôm gọn tôn dáng',
    ],
    seamFinish: 'Phom ôm tay lỡ 3/4 kết hợp cổ polo thanh lịch',
    pocketConstruction: 'Trụ khóa kéo kim loại nổi dài 21 cm',
    detailHints: {
      pocket: 'Cận cảnh khóa kéo kim loại 21 cm',
      seam: 'Chi tiết tay lỡ 3/4 & cổ áo',
      custom: 'Phom ôm gọn tôn đường nét nữ tính',
    },
  },
  'WPOLO-MD2': {
    title: 'Áo Polo Nữ 5 Cúc Chiết Eo Cotton Modal',
    summary:
      'Áo polo nữ mềm mại từ 94% Cotton Modal, được nhấn eo nhẹ nhàng cùng hàng trụ 5 cúc mảnh dài 16 cm đầy nữ tính.',
    stretchFeelNote:
      'Sợi Cotton Modal mát mịn như lụa, thoáng khí và đàn hồi nhẹ nhàng theo từng chuyển động.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Cổ polo · Trụ mảnh 5 cúc dài 16 cm',
      'Tay ngắn gọn gàng',
      'Phom vừa chiết eo nhẹ & xẻ tà 5 cm',
    ],
    seamFinish: 'Phom chiết eo tôn dáng, tay ngắn & xẻ tà 5 cm',
    pocketConstruction: 'Trụ mảnh 5 cúc dài 16 cm thanh thoát',
    detailHints: {
      pocket: 'Cận cảnh trụ 5 cúc dài 16 cm',
      seam: 'Đường chiết eo & xẻ tà 5 cm',
      custom: 'Phom tay ngắn thanh lịch',
    },
  },
  'WPOLO-YD1': {
    title: 'Áo Polo Nữ Dáng Ôm 5 Cúc YODY',
    summary:
      'Áo polo nữ phom ôm từ vải cá sấu Poly-Cotton-Spandex bền màu, nổi bật với trụ 5 cúc dáng dài 20 cm và xẻ tà sâu 5 cm.',
    stretchFeelNote:
      'Chất vải cá sấu công năng nhanh khô, giữ màu sắc tươi tắn và đứng dáng bền bỉ.',
    keyFeatures: [
      '50% Polyester, 45% Cotton, 5% Spandex',
      'Cổ polo · Trụ 5 cúc dài 20 cm',
      'Tay ngắn ôm gọn',
      'Phom ôm tôn dáng kèm xẻ tà sâu 5 cm',
    ],
    seamFinish: 'Phom ôm vải cá sấu kèm xẻ tà sâu 5 cm',
    pocketConstruction: 'Trụ mảnh 5 cúc kéo dài 20 cm thanh mảnh',
    detailHints: {
      pocket: 'Trụ 5 cúc 20 cm & mắt vải cá sấu',
      seam: 'Cận cảnh cổ áo & xẻ tà 5 cm',
      custom: 'Phom ôm năng động tôn eo',
    },
  },
  'WPOLO-YD2': {
    title: 'Áo Polo Nữ Phối Nẹp Viền Trắng',
    summary:
      'Áo polo nữ thanh lịch với đường viền nẹp trong màu trắng tương phản, điểm xuyết 3 cúc trang trí và dáng chiết eo nhẹ.',
    stretchFeelNote:
      'Vải cá sấu Poly-Cotton-Spandex ít nhăn, giữ trọn sắc độ tươi mới và kết cấu cổ áo.',
    keyFeatures: [
      '50% Polyester, 45% Cotton, 5% Spandex',
      'Cổ polo · Trụ 18 cm phối nẹp trong màu trắng tương phản',
      '3 cúc trang trí · Tay ngắn',
      'Phom vừa chiết eo & xẻ tà 5 cm',
    ],
    seamFinish: 'Phom chiết eo, nẹp cổ phối màu tương phản & xẻ tà 5 cm',
    pocketConstruction: 'Trụ 18 cm phối viền trắng cùng 3 cúc trang trí',
    detailHints: {
      pocket: 'Chi tiết trụ 18 cm phối nẹp tương phản',
      seam: 'Cận cảnh 3 cúc trang trí & cổ polo',
      custom: 'Dáng chiết eo nhẹ nhàng nữ tính',
    },
  },
  'MTSHIRT-MD1': {
    title: 'Áo Thun Nam Cổ Tròn Suông Tối Giản',
    summary:
      'Áo thun cổ tròn phom suông tối giản từ thun Modal co giãn mát mịn, thấm hút mồ hôi tốt và giữ cổ áo bền dáng.',
    stretchFeelNote:
      'Chất thun co giãn mịn màng, thoáng khí cùng độ mềm mại tự nhiên của sợi Modal.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Bo cổ tròn dệt gân giữ phom bền bỉ',
      'Phom suông vừa vặn',
      'Tay ngắn cân đối ngang bắp tay',
    ],
    seamFinish: 'Bo cổ tròn dệt gân bền chắc & đường may hai kim sắc nét',
    pocketConstruction: 'Thân trước trơn tối giản không túi',
    detailHints: {
      pocket: 'Cận cảnh bo cổ tròn dệt gân',
      seam: 'Chi tiết đường may vai & tay áo',
      custom: 'Độ rủ phom suông thanh gọn',
    },
  },
  'MTSHIRT-MD2': {
    title: 'Áo Thun Nam Cổ Tròn Trụ 3 Cúc',
    summary:
      'Áo thun cổ tròn Henley tạo điểm nhấn tinh tế với trụ 3 cúc dài 13 cm trên nền thun Cotton-Modal mát nhẹ.',
    stretchFeelNote:
      'Sợi Cotton-Modal mềm mát, co giãn êm ái và nhanh chóng hồi phom sau khi mặc.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Bo cổ tròn · Trụ 3 cúc dài 13 cm',
      'Phom suông rộng rãi dễ vận động',
      'Tay ngắn thoáng mát',
    ],
    seamFinish: 'Cổ tròn dệt gân kết hợp trụ 3 cúc dài 13 cm',
    pocketConstruction: 'Trụ Henley 3 cúc 13 cm; thân áo trơn gọn gàng',
    detailHints: {
      pocket: 'Cận cảnh trụ 3 cúc dài 13 cm',
      seam: 'Chi tiết bo cổ & ống tay áo',
      custom: 'Phom suông thoải mái',
    },
  },
  'MTSHIRT-MD3': {
    title: 'Áo Thun Nam Trụ Cúc Có Túi Ngực',
    summary:
      'Áo thun nam ứng dụng kết hợp trụ cổ 3 cúc 13 cm và túi ngực đắp tiện dụng trên nền chất liệu co giãn 4 chiều.',
    stretchFeelNote:
      'Cotton-Modal co giãn 4 chiều thoáng khí, hạn chế nhăn nhàu suốt cả ngày.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Bo cổ tròn · Trụ 3 cúc dài 13 cm',
      '1 túi ngực đắp phía trước tiện lợi',
      'Phom suông · Tay ngắn',
    ],
    seamFinish: 'Bo cổ tròn, trụ 3 cúc 13 cm & thân suông chuẩn mực',
    pocketConstruction: '1 túi ngực đắp phía trước kết hợp cổ trụ 3 cúc',
    detailHints: {
      pocket: 'Trụ cổ 3 cúc & túi ngực đắp',
      seam: 'Đường diễu túi & tay áo cận cảnh',
      custom: 'Độ rủ phom suông cân đối',
    },
  },
  'MTSHIRT-CM26': {
    title: 'Áo Thun Nam Cổ Tròn 100% Cotton 26s',
    summary:
      'Áo thun cổ tròn 100% cotton chải kỹ 26s bền đẹp, cân bằng giữa độ đứng phom tự nhiên và khả năng thấm hút vượt trội.',
    stretchFeelNote:
      'Sợi 100% cotton chải kỹ 26s dệt đều mịn, thoáng mát và thân thiện tuyệt đối với làn da.',
    keyFeatures: [
      '100% Cotton · Chải kỹ 26s',
      'Bo cổ tròn dệt gân kinh điển',
      'Phom suông tiêu chuẩn',
      'Tay ngắn gọn gàng',
    ],
    seamFinish: 'Bo cổ tròn dệt gân & đường may phom suông chuẩn mực',
    pocketConstruction: 'Thân trước trơn tối giản không túi',
    detailHints: {
      pocket: 'Cận cảnh bo cổ tròn cotton 26s',
      seam: 'Đường may vai & hoàn thiện tay áo',
      custom: 'Phom suông đứng gọn gàng',
    },
  },
  'MVNECK-CM26': {
    title: 'Áo Thun Nam Cổ Tim 100% Cotton',
    summary:
      'Áo thun phom suông gọn gàng từ 100% cotton chải kỹ, hoàn thiện với đường cổ tim dệt gân sâu vừa vặn đầy nam tính.',
    stretchFeelNote:
      'Chất thun 100% cotton chải kỹ bền màu, bề mặt mịn và thấm hút mồ hôi hiệu quả.',
    keyFeatures: [
      '100% Cotton · Chải kỹ 26s',
      'Cổ tim dệt gân độ sâu vừa phải',
      'Phom suông vừa vặn',
      'Tay ngắn thanh gọn',
    ],
    seamFinish: 'Đường nối mũi cổ tim sắc nét & đường may suông phẳng',
    pocketConstruction: 'Thân trước trơn tối giản không túi',
    detailHints: {
      pocket: 'Cận cảnh đường viền cổ tim dệt gân',
      seam: 'Đường may vai & tay áo cận cảnh',
      custom: 'Độ rủ gấu áo phom suông',
    },
  },
  'MTSHIRT-CM36': {
    title: 'Áo Thun Nam Cổ Tròn Dày Dặn 220 GSM',
    summary:
      'Áo thun cotton co giãn định lượng dày 220 GSM giữ phom vững chãi, lý tưởng để mặc đơn lẻ hoặc phối lớp (layering).',
    stretchFeelNote:
      'Thun cotton-spandex 220 GSM đanh chắc, kết hợp cấu trúc đứng dáng với độ đàn hồi êm ái.',
    keyFeatures: [
      '95% Cotton, 5% Spandex · 220 GSM',
      'Bo cổ tròn bản dày giữ phom cao',
      'Phom suông chuẩn',
      'Tay ngắn cân đối',
    ],
    seamFinish: 'Bo cổ tròn dày dặn & đường viền gấu hai kim chắc chắn',
    pocketConstruction: 'Thân trước trơn tối giản không túi',
    detailHints: {
      pocket: 'Cận cảnh bo cổ tròn bản dày',
      seam: 'Độ dày mặt vải 220 GSM & tay áo',
      custom: 'Phom dáng đứng đĩnh đạc',
    },
  },
  'MTSHIRT-CM40': {
    title: 'Áo Thun Nam Cổ Tròn Siêu Nhẹ CM40',
    summary:
      'Áo thun 100% cotton sợi mảnh 40s siêu nhẹ, tối ưu độ thông thoáng và mang lại sự nhẹ tênh trong thời tiết nóng ẩm.',
    stretchFeelNote:
      'Thun jersey 100% cotton sợi 40s mỏng nhẹ, mềm mại và thoát ẩm cực nhanh.',
    keyFeatures: [
      '100% Cotton · Sợi mảnh 40s siêu nhẹ',
      'Bo cổ tròn dệt mảnh',
      'Phom suông rộng thoáng mát',
      'Tay ngắn nhẹ nhàng',
    ],
    seamFinish: 'Bo cổ dệt mảnh tinh tế & đường gấu nhẹ nhàng',
    pocketConstruction: 'Thân trước trơn tối giản không túi',
    detailHints: {
      pocket: 'Cận cảnh bo cổ tròn sợi mảnh',
      seam: 'Bề mặt cotton 40s mỏng nhẹ',
      custom: 'Phom suông thoáng rộng tự nhiên',
    },
  },
  'WVNECK-MD': {
    title: 'Áo Thun Nữ Cổ Tim Chiết Eo Modal',
    summary:
      'Áo thun cổ tim nữ tính được nhấn eo nhẹ trên nền Cotton-Modal co giãn mát lạnh, tôn dáng gọn gàng cho trang phục hằng ngày.',
    stretchFeelNote:
      'Chất thun Cotton-Modal mịn mượt không bám dính, thoáng nhẹ và mềm mại trên da.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Cổ tim thanh thoát tôn phần cổ',
      'Phom vừa chiết eo nhẹ nhàng',
      'Tay ngắn gọn gàng',
    ],
    seamFinish: 'Đường chiết eo tinh tế & viền cổ tim phẳng mịn',
    pocketConstruction: 'Thân trước liền mạch tối giản',
    detailHints: {
      pocket: 'Cận cảnh đường viền cổ tim',
      seam: 'Chi tiết chiết eo & tay áo ngắn',
      custom: 'Phom ôm nhẹ tôn vóc dáng',
    },
  },
  'WTSHIRT-MD1': {
    title: 'Áo Thun Nữ Dáng Ngắn Slim-Fit',
    summary:
      'Áo thun nữ dáng ngắn (crop) ôm gọn khỏe khoắn từ chất liệu Modal co giãn đàn hồi tốt, dễ phối cùng quần hoặc chân váy cạp cao.',
    stretchFeelNote:
      'Cotton-Modal mát mịn, chống nhăn và phục hồi phom dáng 4 chiều linh hoạt.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Bo cổ tròn giữ phom ổn định',
      'Dáng ngắn (crop) phom ôm thể thao',
      'Tay ngắn năng động',
    ],
    seamFinish: 'Gấu áo dáng ngắn diễu hai kim & bo cổ tròn ôm gọn',
    pocketConstruction: 'Mặt trước tối giản hiện đại',
    detailHints: {
      pocket: 'Cận cảnh bo cổ tròn ôm gọn',
      seam: 'Chi tiết gấu dáng ngắn & tay áo',
      custom: 'Đường nét slim-fit tôn dáng',
    },
  },
  'WTSHIRT-MD2': {
    title: 'Áo Thun Nữ Phối Viền Cổ Tay & Gấu',
    summary:
      'Áo thun phom suông Cotton-Modal tạo điểm nhấn thanh lịch nhờ đường viền bọc tương phản nơi cửa tay và gấu áo.',
    stretchFeelNote:
      'Chất thun Cotton-Modal mềm mát, co giãn mượt mà và giữ độ rủ thoáng nhẹ.',
    keyFeatures: [
      '94% Cotton Modal, 6% Spandex',
      'Bo cổ tròn · Phom suông gọn',
      'Tay ngắn viền bọc màu tương phản',
      'Gấu áo viền bọc đồng bộ tinh tế',
    ],
    seamFinish: 'Đường viền bọc tương phản dọc cửa tay và gấu áo',
    pocketConstruction: 'Thiết kế ringer cổ điển tối giản',
    detailHints: {
      pocket: 'Cổ tròn & đường viền bọc cửa tay',
      seam: 'Chi tiết viền bọc tương phản nơi gấu áo',
      custom: 'Phom suông thanh lịch dễ phối đồ',
    },
  },
  'WTSHIRT-CM261': {
    title: 'Áo Thun Nữ CM26 (Đang Chờ Mẫu)',
    summary:
      'Mã thiết kế dự kiến triển khai trên nền vải cotton chải kỹ CM26 Nữ; thông số chi tiết và bảng màu sẽ được cập nhật sau khi duyệt mẫu.',
    stretchFeelNote:
      'Thun 100% cotton chải kỹ 26s định lượng 180–185 GSM (đang chờ xác nhận mẫu thực tế).',
    keyFeatures: [
      '100% Cotton · CM26 Nữ (180–185 GSM)',
      'Trạng thái mẫu: Chờ xác nhận hoàn thiện',
      'Bảng màu chờ ký duyệt theo mẫu đối',
    ],
    seamFinish: 'Đang chờ duyệt thông số may mẫu',
    pocketConstruction: 'Đang chờ duyệt thông số mẫu',
    detailHints: {
      pocket: 'Chi tiết cổ áo (chờ mẫu)',
      seam: 'Đường may hoàn thiện (chờ mẫu)',
      custom: 'Độ rủ phom dáng (chờ mẫu)',
    },
  },
  'WTSHIRT-CM262': {
    title: 'Áo Thun Nữ Cổ Tròn Chiết Eo CM26',
    summary:
      'Áo thun cổ tròn 100% cotton thoáng khí với phần eo cắt chiết nhẹ nhàng, mang lại phom dáng gọn gàng và thanh lịch.',
    stretchFeelNote:
      '100% cotton chải kỹ đứng bề mặt vừa phải, thấm hút tốt và dịu nhẹ trên da.',
    keyFeatures: [
      '100% Cotton · Chải kỹ 26s',
      'Bo cổ tròn dệt gân cổ điển',
      'Phom vừa chiết eo nhẹ tôn dáng',
      'Tay ngắn thanh gọn',
    ],
    seamFinish: 'Đường chiết eo nhẹ & bo cổ tròn dệt mảnh',
    pocketConstruction: 'Thân trước trơn gọn gàng',
    detailHints: {
      pocket: 'Cận cảnh bo cổ tròn dệt gân',
      seam: 'Chi tiết đường may tay & sườn',
      custom: 'Phom dáng chiết eo thanh thoát',
    },
  },
  'WVNECK-CM26': {
    title: 'Áo Thun Nữ Cổ Tim Chiết Eo CM26',
    summary:
      'Áo thun cổ tim 100% cotton nhẹ thoáng với độ sâu cổ vừa phải và dáng chiết eo mềm mại cho trang phục thường nhật.',
    stretchFeelNote:
      '100% cotton nguyên chất thấm hút tự nhiên, giữ bề mặt phẳng mịn và tươi mới.',
    keyFeatures: [
      '100% Cotton · Chải kỹ 26s',
      'Cổ tim độ sâu tinh tế, kín đáo',
      'Phom vừa chiết eo nhẹ',
      'Tay ngắn thoải mái',
    ],
    seamFinish: 'Viền cổ tim nối góc chuẩn & đường chiết eo nhẹ',
    pocketConstruction: 'Thân trước phẳng tối giản',
    detailHints: {
      pocket: 'Chi tiết cổ tim & đường viền',
      seam: 'Đường chiết eo & tay ngắn',
      custom: 'Phom dáng nữ tính thường nhật',
    },
  },
  'WTSHIRT-CM402': {
    title: 'Áo Thun Nữ Dáng Rộng Oversized CM40',
    summary:
      'Áo thun phom rộng dáng dài từ chất liệu 100% cotton 40s siêu nhẹ, tạo dấu ấn hiện đại với bản cổ dệt cao sắc nét.',
    stretchFeelNote:
      'Vải jersey 100% cotton 40s mỏng nhẹ tênh, tối đa hóa độ thoáng khí mùa hè.',
    keyFeatures: [
      '100% Cotton · Sợi mảnh 40s siêu nhẹ',
      'Bo cổ tròn bản đứng hiện đại',
      'Phom suông dáng dài, rộng rãi (oversized)',
      'Tay ngắn vai rủ thoải mái',
    ],
    seamFinish: 'Bản cổ đứng sắc nét & độ rủ dáng dài oversized',
    pocketConstruction: 'Mặt trước trơn tối giản phom rộng',
    detailHints: {
      pocket: 'Cận cảnh bản cổ tròn đứng phom',
      seam: 'Chi tiết gấu áo rộng & cửa tay',
      custom: 'Độ rủ dáng dài oversized phóng khoáng',
    },
  },
  'WTSHIRT-L': {
    title: 'Áo Thun Nữ Tay Dài Chiết Eo CM30',
    summary:
      'Áo thun tay dài chuyển mùa trên nền thun compact mịn đanh, cắt phom vừa chiết eo để dễ dàng mặc đơn hoặc phối lớp.',
    stretchFeelNote:
      'Thun compact cotton-spandex sợi mảnh 40s co giãn 4 chiều đàn hồi cao và bề mặt óng mượt.',
    keyFeatures: [
      '94% Cotton, 6% Spandex (Dòng CM30)',
      'Bo cổ tròn thanh lịch',
      'Tay dài ôm nhẹ cổ tay',
      'Phom vừa chiết eo nhẹ nhàng',
    ],
    seamFinish: 'Đường chiết eo chuẩn mực & tay dài hoàn thiện tinh gọn',
    pocketConstruction: 'Mặt trước phẳng mịn dễ phối lớp',
    detailHints: {
      pocket: 'Chi tiết bo cổ & thân trước',
      seam: 'Đường may tay dài & cổ tay',
      custom: 'Phom chiết eo chuyển mùa',
    },
  },
  'WTSHIRT1-CM30': {
    title: 'Áo Thun Nữ Phom Suông Tiêu Chuẩn CM30',
    summary:
      'Áo thun cổ tròn phom suông chiều dài tiêu chuẩn ngang hông, cân đối hài hòa cho mọi vóc dáng và hoàn cảnh ứng dụng.',
    stretchFeelNote:
      'Chất thun compact bề mặt đanh mịn, êm tay và giữ phom ổn định dài lâu.',
    keyFeatures: [
      '94% Cotton, 6% Spandex (Dòng CM30)',
      'Bo cổ tròn giữ phom bền đẹp',
      'Phom suông, chiều dài tiêu chuẩn',
      'Tay ngắn gọn gàng',
    ],
    seamFinish: 'Bo cổ tròn & đường may phom suông tiêu chuẩn',
    pocketConstruction: 'Mặt trước trơn tối giản',
    detailHints: {
      pocket: 'Cận cảnh bo cổ tròn & bề mặt vải',
      seam: 'Chi tiết tay ngắn & gấu áo',
      custom: 'Độ rủ phom suông tiêu chuẩn',
    },
  },
  WTSHIRT2: {
    title: 'Áo Thun Nữ Dáng Ngắn Phom Thoáng CM30',
    summary:
      'Áo thun crop phom thoáng chấm cạp quần, được tinh chỉnh tỷ lệ gọn trẻ trung để phối nhịp nhàng với quần cạp cao hoặc chân váy.',
    stretchFeelNote:
      'Chất thun compact rủ tự nhiên với bề mặt mịn mượt và mềm mại trên da.',
    keyFeatures: [
      '94% Cotton, 6% Spandex (Dòng CM30)',
      'Bo cổ tròn dệt gân',
      'Dáng ngắn (crop) phom rộng thoáng nhẹ',
      'Tay ngắn cân đối',
    ],
    seamFinish: 'Gấu áo crop diễu hai kim thoáng nhẹ & bo cổ tròn',
    pocketConstruction: 'Thân áo dáng ngắn hiện đại tối giản',
    detailHints: {
      pocket: 'Cận cảnh bo cổ tròn dệt gân',
      seam: 'Chi tiết gấu áo dáng ngắn & tay áo',
      custom: 'Tỷ lệ dáng crop thoáng nhẹ',
    },
  },
  'WBSK001-A82': {
    title: 'Chân Váy Quần Chữ A Vạt Đắp A82',
    summary:
      'Chân váy quần dáng chữ A thiết kế vạt đắp bất đối xứng tinh tế, kết hợp vẻ nữ tính của chân váy cùng quần lót bảo hộ bên trong.',
    stretchFeelNote:
      'Vải tây 330 GSM đứng dáng giữ nếp vạt đắp bất đối xứng sắc nét.',
    keyFeatures: [
      '95% Rayon Polyester, 5% Spandex',
      'Váy quần chữ A vạt đắp bất đối xứng phía trước',
      'Khóa kéo ẩn phía sau lưng',
      'Gấu lơ-vê bản rộng & 2 túi hậu trang trí',
    ],
    seamFinish: 'Vạt đắp bất đối xứng kèm quần lót bảo hộ & khóa kéo sau',
    pocketConstruction: '2 túi viền hậu trang trí & gấu lơ-vê bản rộng',
    detailHints: {
      pocket: '2 túi hậu trang trí & khóa kéo sau',
      seam: 'Cận cảnh vạt đắp bất đối xứng mặt trước',
      custom: 'Chi tiết gấu lơ-vê bản rộng',
    },
  },
  'WBSK002-A82': {
    title: 'Chân Váy Quần Cạp Trễ Hiện Đại A82',
    summary:
      'Chân váy quần cạp trễ mang tinh thần đương đại với lớp phủ giả váy mặt trước, gấu lơ-vê bản rộng và khóa kéo ẩn bên sườn trái.',
    stretchFeelNote:
      'Vải tây 330 GSM mát mịn, co giãn nhẹ và duy trì cấu trúc sắc nét.',
    keyFeatures: [
      '95% Rayon Polyester, 5% Spandex',
      'Phom váy quần cạp trễ thời thượng',
      'Khóa kéo ẩn bên sườn trái',
      'Gấu lơ-vê bản rộng & 1 túi hậu phải trang trí',
    ],
    seamFinish: 'Cạp trễ hiện đại, khóa kéo ẩn sườn trái & gấu lơ-vê bản rộng',
    pocketConstruction: '1 túi hậu phải trang trí cùng lớp phủ giả váy trước',
    detailHints: {
      pocket: 'Cận cảnh 1 túi hậu bên phải',
      seam: 'Khóa kéo sườn trái & đường cạp trễ',
      custom: 'Chi tiết gấu lơ-vê bản rộng',
    },
  },
  WSP0001: {
    title: 'Chân Váy Xếp Ly Chữ A Cạp Cao',
    summary:
      'Chân váy xếp ly bản đều xòe nhẹ chữ A trên nền bản cạp cao ôm eo, tích hợp quần bảo hộ may liền đầy tự tin.',
    stretchFeelNote:
      'Vải tây Poly-Rayon-Spandex giữ nếp ly sắc sảo kết hợp độ co giãn linh hoạt.',
    keyFeatures: [
      '76% Polyester, 18% Rayon, 6% Spandex',
      'Xếp ly đều sắc nét kèm quần bảo hộ may liền',
      'Bản cạp cao ôm gọn vòng eo',
      'Dáng chữ A xòe nhẹ kèm khóa kéo sườn',
    ],
    seamFinish: 'Bản cạp cao tôn eo, nếp xếp ly sắc nét & quần bảo hộ bên trong',
    pocketConstruction: 'Khóa kéo ẩn bên sườn giữ liền mạch độ rủ nếp ly',
    detailHints: {
      pocket: 'Bản cạp cao & nếp xếp ly mặt trước',
      seam: 'Khóa kéo sườn & quần bảo hộ bên trong',
      custom: 'Độ bay của nếp ly chữ A khi chuyển động',
    },
  },
};

export function getLocalizedGarmentCopy(
  garment: GarmentItem,
  lang: Language
): GarmentViCopy {
  if (lang === 'en') {
    return {
      title: garment.title,
      summary: garment.summary,
      stretchFeelNote: garment.specs.stretchFeelNote,
      keyFeatures: garment.keyFeatures,
      seamFinish: garment.specs.seamFinish,
      pocketConstruction: garment.specs.pocketConstruction,
      detailHints: garment.detailHints ?? {
        pocket: 'Neckline / waist detail',
        seam: 'Construction & seam closeup',
        custom: 'Fit & drape study',
      },
    };
  }
  const vi = GARMENTS_VI[garment.sku];
  if (!vi) {
    return {
      title: garment.title,
      summary: garment.summary,
      stretchFeelNote: garment.specs.stretchFeelNote,
      keyFeatures: garment.keyFeatures,
      seamFinish: garment.specs.seamFinish,
      pocketConstruction: garment.specs.pocketConstruction,
      detailHints: garment.detailHints ?? {
        pocket: 'Chi tiết cổ / cạp',
        seam: 'Cận cảnh đường may',
        custom: 'Phom dáng tổng thể',
      },
    };
  }
  return vi;
}
