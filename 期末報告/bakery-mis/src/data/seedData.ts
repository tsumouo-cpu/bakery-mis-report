import { RAW_MAIN_BOM_CSV, RAW_SUB_BOM_CSV } from './rawBomCsv';
import type {
  BomItem,
  InventoryLog,
  Material,
  MaterialBatch,
  MaterialCategory,
  Order,
  Product,
  ProductCategory,
  StoreSettings,
  SubBomItem,
} from '../types/bakery';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  '麵包類',
  '冷藏蛋糕與慕斯',
  '塔類與派類',
  '常溫點心與泡芙',
  '伴手禮與節慶禮盒',
];

export const INITIAL_STORE_SETTINGS: StoreSettings = {
  minLeadDays: 2,
  dailyStoreCap: 200,
  pickupSlots: ['11:00-13:00', '14:00-17:00', '17:00-19:30'],
};

const PRODUCT_METADATA: Record<
  string,
  {
    category: ProductCategory;
    price: number;
    spec: string;
    description: string;
    allergens: string[];
    dailyLimit: number;
    accentColor: string;
    emoji: string;
  }
> = {
  BK001: {
    category: '麵包類',
    price: 55,
    spec: '約 95g / 顆',
    description: '日本高筋麵粉揉入法國發酵奶油條，底部酥脆焦香、內裡柔軟帶海鹽微鹹。',
    allergens: ['麩質穀物', '奶製品'],
    dailyLimit: 30,
    accentColor: '#E9D8C3',
    emoji: '🥐',
  },
  BK002: {
    category: '麵包類',
    price: 85,
    spec: '約 350g / 條',
    description: '選用 T55 法國粉與鮮酵母低溫長時間發酵，外皮酥脆裂紋、麥香純粹。',
    allergens: ['麩質穀物'],
    dailyLimit: 20,
    accentColor: '#E4CFAF',
    emoji: '🥖',
  },
  BK003: {
    category: '麵包類',
    price: 160,
    spec: '12兩 / 條（約 450g）',
    description: '添加北海道鮮奶油與純龍眼蜂蜜，手撕即拉絲、連吐司邊都柔潤化口。',
    allergens: ['麩質穀物', '奶製品'],
    dailyLimit: 18,
    accentColor: '#F3E3CA',
    emoji: '🍞',
  },
  BK004: {
    category: '麵包類',
    price: 95,
    spec: '約 240g / 條',
    description: '酥脆法國長棍切開抹滿日本博多明太子奶油醬，炙烤後撒上細海苔絲。',
    allergens: ['麩質穀物', '奶製品', '魚類海鮮'],
    dailyLimit: 20,
    accentColor: '#ECC8BA',
    emoji: '🥖',
  },
  BK005: {
    category: '麵包類',
    price: 90,
    spec: '約 130g / 顆',
    description: '沖繩黑糖與錫蘭肉桂層層捲入鬆軟麵團，出爐淋上微酸奶油乳酪糖霜。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 24,
    accentColor: '#DFC5AC',
    emoji: '🌀',
  },
  BK006: {
    category: '麵包類',
    price: 48,
    spec: '約 110g / 顆',
    description: '每日產地直送翠綠青蔥拌入白胡椒與蛋液，經典台式鹹香柔軟滋味。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 30,
    accentColor: '#DAE4C9',
    emoji: '🧅',
  },
  BK007: {
    category: '冷藏蛋糕與慕斯',
    price: 680,
    spec: '6吋 / 顆（約 650g）',
    description: '高溫炙烤出焦糖外層，中心保有半熟濃郁起司流心感，冷藏冷凍皆宜。',
    allergens: ['奶製品', '蛋類', '麩質穀物'],
    dailyLimit: 12,
    accentColor: '#E8CFB0',
    emoji: '🧀',
  },
  BK008: {
    category: '冷藏蛋糕與慕斯',
    price: 720,
    spec: '6吋 / 顆（附盤叉蠟燭）',
    description: '輕盈濕潤戚風蛋糕體搭配純動物性鮮奶油，減糖配方清爽不膩口。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 10,
    accentColor: '#F5E8DE',
    emoji: '🎂',
  },
  BK009: {
    category: '冷藏蛋糕與慕斯',
    price: 420,
    spec: '長條 18cm / 條',
    description: '黃金比例海綿捲入滿滿生乳卡士達鮮奶油，宛如雲朵般輕柔化口。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 15,
    accentColor: '#F1E7D8',
    emoji: '🍰',
  },
  BK010: {
    category: '冷藏蛋糕與慕斯',
    price: 220,
    spec: '盒裝 220g / 盒（附湯匙）',
    description: '義大利馬斯卡彭起司搭配現萃義式濃縮與微醺咖啡酒浸泡手指餅乾。',
    allergens: ['麩質穀物', '奶製品', '蛋類', '含微量酒精'],
    dailyLimit: 20,
    accentColor: '#DAC3B2',
    emoji: '☕',
  },
  BK011: {
    category: '冷藏蛋糕與慕斯',
    price: 760,
    spec: '6吋 / 顆（約 600g）',
    description: '70% 比利時苦甜巧克力濃厚烘烤，口感紮實微濕潤、可可香氣深邃迷人。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 10,
    accentColor: '#CDB7AC',
    emoji: '🍫',
  },
  BK012: {
    category: '塔類與派類',
    price: 135,
    spec: '3吋 / 顆（單顆盒裝）',
    description: '屏東九如綠檸檬現榨凝乳內餡酸甜清冽，填入香酥手工塔皮。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 24,
    accentColor: '#F3E8B9',
    emoji: '🍋',
  },
  BK013: {
    category: '塔類與派類',
    price: 60,
    spec: '單顆約 75g',
    description: '自家手工摺疊冷凍千層起酥皮烘烤出層層酥脆，包覆滑順焦糖布蕾蛋奶餡。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 40,
    accentColor: '#F1D6A6',
    emoji: '🥧',
  },
  BK014: {
    category: '塔類與派類',
    price: 820,
    spec: '6吋 / 顆（附盤叉蠟燭）',
    description: '杏仁甜塔皮鋪滿新鮮現熬香草卡士達，堆疊當季草莓、藍莓與奇異果。',
    allergens: ['麩質穀物', '奶製品', '蛋類', '堅果類'],
    dailyLimit: 10,
    accentColor: '#F2D2CF',
    emoji: '🍓',
  },
  BK015: {
    category: '塔類與派類',
    price: 120,
    spec: '單片切片 / 盒裝',
    description: '嚴選富士蘋果丁以肉桂奶油焦糖慢煮入味，上下覆蓋金黃脆口派皮。',
    allergens: ['麩質穀物', '奶製品'],
    dailyLimit: 20,
    accentColor: '#ECC7B2',
    emoji: '🍎',
  },
  BK016: {
    category: '常溫點心與泡芙',
    price: 95,
    spec: '約 65g / 顆',
    description: '蜂蠟塗模高溫烘烤出焦脆外殼，內心濕潤Q彈散發大溪地香草與陳年蘭姆酒香。',
    allergens: ['麩質穀物', '奶製品', '蛋類', '含微量酒精'],
    dailyLimit: 30,
    accentColor: '#D6B79E',
    emoji: '🔔',
  },
  BK017: {
    category: '常溫點心與泡芙',
    price: 58,
    spec: '約 45g / 顆',
    description: '貝殼造型蛋糕融入蜂蜜與現刨黃檸檬皮屑，濕潤蓬鬆伴隨清新果香。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 36,
    accentColor: '#F3E0B8',
    emoji: '🐚',
  },
  BK018: {
    category: '常溫點心與泡芙',
    price: 68,
    spec: '約 45g / 顆',
    description: '法國焦化榛果奶油結合西班牙杏仁粉與蛋白，外緣微酥、焦糖堅果香濃郁。',
    allergens: ['麩質穀物', '奶製品', '蛋類', '堅果類'],
    dailyLimit: 36,
    accentColor: '#E7CFAF',
    emoji: '🧈',
  },
  BK019: {
    category: '常溫點心與泡芙',
    price: 65,
    spec: '約 85g / 顆',
    description: '經典英式午茶司康，冷奶油切拌成層次酥鬆口感，奶香醇厚不乾噎。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 30,
    accentColor: '#EAD7BE',
    emoji: '🫖',
  },
  BK020: {
    category: '常溫點心與泡芙',
    price: 75,
    spec: '單顆約 110g',
    description: '外殼酥香泡芙現擠滿黃金香草卡士達鮮奶油雙餡，接單現灌保持脆度。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 30,
    accentColor: '#F2E0BD',
    emoji: '🍮',
  },
  BK021: {
    category: '常溫點心與泡芙',
    price: 55,
    spec: '單片獨立包裝',
    description: '自製千層派皮裹上顆粒粗砂糖對折烘烤，口感輕盈酥脆如千層薄片。',
    allergens: ['麩質穀物', '奶製品'],
    dailyLimit: 40,
    accentColor: '#EED9BC',
    emoji: '🦋',
  },
  BK022: {
    category: '常溫點心與泡芙',
    price: 70,
    spec: '約 85g / 片',
    description: '黑糖美式軟餅乾夾入大量耐烤苦甜巧克力豆，表面點綴法國海鹽平衡甜度。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 35,
    accentColor: '#D9C2B0',
    emoji: '🍪',
  },
  BK023: {
    category: '伴手禮與節慶禮盒',
    price: 85,
    spec: '單顆吸塑密封裝',
    description: '層層酥香油酥皮包覆低糖綿密烏豆沙與米酒浸烤整顆飽滿紅土鹹蛋黃。',
    allergens: ['麩質穀物', '奶製品', '蛋類', '芝麻'],
    dailyLimit: 45,
    accentColor: '#EED0AA',
    emoji: '🥮',
  },
  BK024: {
    category: '伴手禮與節慶禮盒',
    price: 55,
    spec: '單顆鋁箔密封裝',
    description: '八卦山開英種土鳳梨慢火熬餡，纖維豐富微酸不膩，外皮奶香酥鬆。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 50,
    accentColor: '#F4DCA3',
    emoji: '🍍',
  },
  BK025: {
    category: '伴手禮與節慶禮盒',
    price: 380,
    spec: '長條禮盒 / 條（約 480g）',
    description: '紮實磅蛋糕淋上雪白脆口檸檬糖霜，酸甜清爽適合常溫伴手送禮。',
    allergens: ['麩質穀物', '奶製品', '蛋類'],
    dailyLimit: 20,
    accentColor: '#EFE4AE',
    emoji: '🎁',
  },
};

function addDaysStr(baseDate: string, days: number): string {
  const d = new Date(`${baseDate}T00:00:00`);
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getConversionMeta(category: MaterialCategory, unit: string, name: string): { purchaseUnit: string; conversionRate: number } {
  if (category === '半成品') {
    return unit === '片'
      ? { purchaseUnit: '盤 (10片)', conversionRate: 10 }
      : { purchaseUnit: '批 (1000g)', conversionRate: 1000 };
  }
  if (category === '包材') {
    return { purchaseUnit: `箱 (100${unit})`, conversionRate: 100 };
  }
  if (unit === 'g') {
    if (name.includes('麵粉') || name.includes('法國粉') || name.includes('砂糖') || name.includes('糖粉')) {
      return { purchaseUnit: '袋 (1000g)', conversionRate: 1000 };
    }
    if (name.includes('奶油') || name.includes('起司') || name.includes('乳酪') || name.includes('巧克力')) {
      return { purchaseUnit: '條/盒 (500g)', conversionRate: 500 };
    }
    return { purchaseUnit: '包 (500g)', conversionRate: 500 };
  }
  if (unit === 'ml') {
    if (name.includes('鮮奶油') || name.includes('牛奶')) {
      return { purchaseUnit: '瓶 (1000ml)', conversionRate: 1000 };
    }
    return { purchaseUnit: '瓶 (500ml)', conversionRate: 500 };
  }
  if (unit === '顆') return { purchaseUnit: '盒 (20顆)', conversionRate: 20 };
  if (unit === '根') return { purchaseUnit: '包 (40根)', conversionRate: 40 };
  return { purchaseUnit: `組 (50${unit})`, conversionRate: 50 };
}

export function buildSeedDataset(referenceDateStr: string): {
  products: Product[];
  materials: Material[];
  bomItems: BomItem[];
  subBomItems: SubBomItem[];
  orders: Order[];
  inventoryLogs: InventoryLog[];
} {
  // 1. Parse Sub-BOM first to collect SB001~SB006 definitions
  const subLines = RAW_SUB_BOM_CSV.trim().split(/\r?\n/).slice(1);
  const mainLines = RAW_MAIN_BOM_CSV.trim().split(/\r?\n/).slice(1);

  const materialKeyToInfo = new Map<
    string,
    { id: string; code: string; name: string; category: MaterialCategory; unit: string }
  >();

  let ingSeq = 1;
  let pkgSeq = 1;

  // Pre-register SB001~SB006
  for (const line of subLines) {
    const cols = line.split(',');
    const subCode = cols[0].trim();
    const subName = cols[1].trim();
    const yieldUnit = cols[3].trim();
    const key = `半成品::${subName}`;
    if (!materialKeyToInfo.has(key)) {
      materialKeyToInfo.set(key, {
        id: subCode,
        code: subCode,
        name: subName,
        category: '半成品',
        unit: yieldUnit,
      });
    }
  }

  const ensureMaterial = (category: MaterialCategory, name: string, unit: string) => {
    const key = `${category}::${name}`;
    const existing = materialKeyToInfo.get(key);
    if (existing) return existing;
    const code =
      category === '食材'
        ? `MAT-I${String(ingSeq++).padStart(3, '0')}`
        : category === '包材'
        ? `MAT-P${String(pkgSeq++).padStart(3, '0')}`
        : `SB-${String(ingSeq++).padStart(3, '0')}`;
    const info = { id: code, code, name, category, unit };
    materialKeyToInfo.set(key, info);
    return info;
  };

  // Parse Sub-BOM rows
  const subBomItems: SubBomItem[] = subLines.map((line, idx) => {
    const [subCode, subName, stdYield, yieldUnit, matCat, matName, qtyStr, unit, note = ''] = line
      .split(',')
      .map((s) => s.trim());
    const cat = matCat as MaterialCategory;
    const matInfo = ensureMaterial(cat, matName, unit);
    return {
      id: `SUB-${String(idx + 1).padStart(3, '0')}`,
      subCode,
      subName,
      standardYield: parseFloat(stdYield),
      yieldUnit,
      materialCategory: cat,
      materialName: matName,
      materialId: matInfo.id,
      quantity: parseFloat(qtyStr),
      unit,
      note,
    };
  });

  // Parse Main BOM rows & Products
  const productMap = new Map<string, Product>();
  const bomItems: BomItem[] = mainLines.map((line, idx) => {
    const [productId, productName, matCat, matName, note = '', qtyStr, unit] = line
      .split(',')
      .map((s) => s.trim());
    const cat = matCat as MaterialCategory;
    const matInfo = ensureMaterial(cat, matName, unit);

    if (!productMap.has(productId)) {
      const meta = PRODUCT_METADATA[productId] ?? {
        category: '麵包類' as ProductCategory,
        price: 100,
        spec: '單份',
        description: '每日新鮮手作烘焙。',
        allergens: ['麩質穀物'],
        dailyLimit: 20,
        accentColor: '#EADBC8',
        emoji: '🥐',
      };
      productMap.set(productId, {
        id: productId,
        name: productName,
        category: meta.category,
        price: meta.price,
        spec: meta.spec,
        description: meta.description,
        allergens: meta.allergens,
        dailyLimit: meta.dailyLimit,
        leadDays: 2,
        isActive: true,
        accentColor: meta.accentColor,
        emoji: meta.emoji,
        imageUrl: `/images/${productId}.jpg`,
      });
    }

    return {
      id: `BOM-${String(idx + 1).padStart(3, '0')}`,
      productId,
      productName,
      materialCategory: cat,
      materialName: matName,
      materialId: matInfo.id,
      note,
      quantity: parseFloat(qtyStr),
      unit,
    };
  });

  // Special stock scenarios so dashboard alerts & FIFO sorting show rich, realistic states immediately
  const specialScenarios: Record<
    string,
    { safety: number; batches: Array<{ batchNo: string; qty: number; offsetDays: number | null }> }
  > = {
    '牛奶': {
      safety: 2000,
      batches: [
        { batchNo: 'LOT-MK-1220', qty: 1200, offsetDays: 3 }, // 3天內即期
        { batchNo: 'LOT-MK-1222', qty: 2400, offsetDays: 9 },
      ],
    },
    '動物性鮮奶油': {
      safety: 2000,
      batches: [
        { batchNo: 'LOT-CR-1219', qty: 900, offsetDays: 5 }, // 5天內即期
        { batchNo: 'LOT-CR-1222', qty: 2500, offsetDays: 14 },
      ],
    },
    '草莓': {
      safety: 500,
      batches: [{ batchNo: 'LOT-ST-1222', qty: 320, offsetDays: 2 }], // 即期 + 缺料
    },
    '青蔥': {
      safety: 300,
      batches: [{ batchNo: 'LOT-SC-1222', qty: 450, offsetDays: 4 }], // 即期
    },
    '奶油乳酪': {
      safety: 1500,
      batches: [{ batchNo: 'LOT-CC-1215', qty: 800, offsetDays: 18 }], // 低於安全庫存
    },
    '法國粉': {
      safety: 3000,
      batches: [{ batchNo: 'LOT-T55-1210', qty: 1800, offsetDays: 90 }], // 低於安全庫存
    },
    '低筋麵粉': {
      safety: 3000,
      batches: [
        { batchNo: 'LOT-LF-1120', qty: 2500, offsetDays: 45 },
        { batchNo: 'LOT-LF-1218', qty: 5000, offsetDays: 120 },
      ],
    },
    '高筋麵粉': {
      safety: 3000,
      batches: [
        { batchNo: 'LOT-HF-1125', qty: 2000, offsetDays: 50 },
        { batchNo: 'LOT-HF-1219', qty: 5000, offsetDays: 110 },
      ],
    },
    '無鹽奶油': {
      safety: 2000,
      batches: [
        { batchNo: 'LOT-BT-1201', qty: 1500, offsetDays: 25 },
        { batchNo: 'LOT-BT-1220', qty: 3500, offsetDays: 80 },
      ],
    },
    '冷凍千層起酥皮': {
      safety: 30,
      batches: [{ batchNo: 'SB006-1222', qty: 12, offsetDays: 6 }], // 低於安全庫存 & 6天到期
    },
    '塔皮麵團': {
      safety: 600,
      batches: [{ batchNo: 'SB001-1222', qty: 400, offsetDays: 4 }], // 低於安全庫存 & 4天到期
    },
    '卡士達醬': {
      safety: 800,
      batches: [{ batchNo: 'SB003-1223', qty: 1000, offsetDays: 3 }], // 3天到期
    },
    '防油袋': {
      safety: 100,
      batches: [{ batchNo: 'PKG-GB-1201', qty: 65, offsetDays: null }], // 低於安全庫存
    },
  };

  // Build Materials array (sorted: 食材 -> 半成品 -> 包材)
  const categoryOrder: Record<MaterialCategory, number> = { 食材: 1, 半成品: 2, 包材: 3 };
  const materials: Material[] = Array.from(materialKeyToInfo.values())
    .sort((a, b) => {
      const catDiff = categoryOrder[a.category] - categoryOrder[b.category];
      return catDiff !== 0 ? catDiff : a.code.localeCompare(b.code);
    })
    .map((info, i) => {
      const conv = getConversionMeta(info.category, info.unit, info.name);
      const custom = specialScenarios[info.name];

      let safetyStock = 500;
      let batches: MaterialBatch[];

      if (custom) {
        safetyStock = custom.safety;
        batches = custom.batches.map((b, bi) => ({
          id: `${info.id}-B${bi + 1}`,
          batchNo: b.batchNo,
          qty: b.qty,
          expiryDate: b.offsetDays === null ? null : addDaysStr(referenceDateStr, b.offsetDays),
          receivedAt: addDaysStr(referenceDateStr, -3),
        }));
      } else if (info.category === '半成品') {
        safetyStock = info.unit === '片' ? 20 : 800;
        batches = [
          {
            id: `${info.id}-B1`,
            batchNo: `${info.code}-1222`,
            qty: info.unit === '片' ? 20 : 1200,
            expiryDate: addDaysStr(referenceDateStr, 5),
            receivedAt: addDaysStr(referenceDateStr, -1),
          },
        ];
      } else if (info.category === '包材') {
        safetyStock = 60;
        batches = [
          {
            id: `${info.id}-B1`,
            batchNo: `PKG-${String(i + 1).padStart(3, '0')}-A`,
            qty: 180,
            expiryDate: null,
            receivedAt: addDaysStr(referenceDateStr, -15),
          },
        ];
      } else {
        // Default 食材
        if (info.unit === 'g' || info.unit === 'ml') {
          safetyStock = 600;
          batches = [
            {
              id: `${info.id}-B1`,
              batchNo: `LOT-${String(i + 1).padStart(3, '0')}-A`,
              qty: 1800 + (i % 5) * 300,
              expiryDate: addDaysStr(referenceDateStr, 25 + (i % 6) * 15),
              receivedAt: addDaysStr(referenceDateStr, -7),
            },
          ];
        } else {
          safetyStock = 30;
          batches = [
            {
              id: `${info.id}-B1`,
              batchNo: `LOT-${String(i + 1).padStart(3, '0')}-A`,
              qty: 80,
              expiryDate: addDaysStr(referenceDateStr, 20),
              receivedAt: addDaysStr(referenceDateStr, -5),
            },
          ];
        }
      }

      // Sort batches FIFO (earliest expiry first, null last)
      batches.sort((a, b) => {
        if (!a.expiryDate && !b.expiryDate) return 0;
        if (!a.expiryDate) return 1;
        if (!b.expiryDate) return -1;
        return a.expiryDate.localeCompare(b.expiryDate);
      });

      return {
        id: info.id,
        code: info.code,
        name: info.name,
        category: info.category,
        baseUnit: info.unit,
        purchaseUnit: conv.purchaseUnit,
        conversionRate: conv.conversionRate,
        safetyStock,
        batches,
      };
    });

  // Seed Orders centered around +2 days (聖誕檔期) and +3 days
  const pickupDatePlus2 = addDaysStr(referenceDateStr, 2); // 2026-12-25
  const pickupDatePlus3 = addDaysStr(referenceDateStr, 3); // 2026-12-26
  const pickupDateToday = referenceDateStr;

  const orders: Order[] = [
    {
      orderNo: 'ORD-20261225-001',
      createdAt: `${addDaysStr(referenceDateStr, -1)} 10:25`,
      pickupDate: pickupDatePlus2,
      pickupSlot: '11:00-13:00',
      deliveryMethod: '門市自取',
      customerName: '林詩涵',
      customerPhone: '0912-345-678',
      note: '6吋綜合水果塔請附「Merry Christmas」巧克力牌，蠟燭選問號款',
      items: [
        { productId: 'BK014', productName: '6吋 綜合水果塔', quantity: 2, unitPrice: 820 },
        { productId: 'BK013', productName: '葡式蛋塔', quantity: 12, unitPrice: 60 },
      ],
      totalAmount: 2360,
      status: '已確認',
    },
    {
      orderNo: 'ORD-20261225-002',
      createdAt: `${addDaysStr(referenceDateStr, -1)} 14:40`,
      pickupDate: pickupDatePlus2,
      pickupSlot: '14:00-17:00',
      deliveryMethod: '宅配',
      customerName: '陳柏宇',
      customerPhone: '0928-661-234',
      customerAddress: '台北市大安區仁愛路四段100號8樓',
      note: '公司下午茶，請分開裝袋並附免洗餐具',
      items: [
        { productId: 'BK001', productName: '原味鹽可頌', quantity: 10, unitPrice: 55 },
        { productId: 'BK020', productName: '香草卡士達泡芙', quantity: 8, unitPrice: 75 },
        { productId: 'BK021', productName: '蝴蝶酥', quantity: 12, unitPrice: 55 },
      ],
      totalAmount: 1810,
      status: '製作中',
    },
    {
      orderNo: 'ORD-20261225-003',
      createdAt: `${referenceDateStr} 09:15`,
      pickupDate: pickupDatePlus2,
      pickupSlot: '17:00-19:30',
      deliveryMethod: '門市自取',
      customerName: '張雅婷',
      customerPhone: '0955-802-119',
      note: '檸檬塔與蘋果派需帶出國送朋友',
      items: [
        { productId: 'BK012', productName: '檸檬塔 (3吋)', quantity: 6, unitPrice: 135 },
        { productId: 'BK015', productName: '經典蘋果派 (單片)', quantity: 4, unitPrice: 120 },
        { productId: 'BK007', productName: '6吋 巴斯克乳酪蛋糕', quantity: 1, unitPrice: 680 },
      ],
      totalAmount: 1970,
      status: '已確認',
    },
    {
      orderNo: 'ORD-20261225-004',
      createdAt: `${referenceDateStr} 11:05`,
      pickupDate: pickupDatePlus2,
      pickupSlot: '14:00-17:00',
      deliveryMethod: '門市自取',
      customerName: '吳志明',
      customerPhone: '0933-774-512',
      note: '匯款後五碼 88412，請確認款項',
      items: [
        { productId: 'BK023', productName: '烏豆沙蛋黃酥', quantity: 6, unitPrice: 85 },
        { productId: 'BK025', productName: '老奶奶檸檬磅蛋糕', quantity: 2, unitPrice: 380 },
      ],
      totalAmount: 1270,
      status: '待付款',
    },
    {
      orderNo: 'ORD-20261226-001',
      createdAt: `${referenceDateStr} 15:30`,
      pickupDate: pickupDatePlus3,
      pickupSlot: '11:00-13:00',
      deliveryMethod: '門市自取',
      customerName: '黃子軒',
      customerPhone: '0918-229-045',
      note: '生吐司請協助切 6 片厚片',
      items: [
        { productId: 'BK003', productName: '生吐司 (12兩)', quantity: 3, unitPrice: 160 },
        { productId: 'BK009', productName: '原味生乳捲', quantity: 2, unitPrice: 420 },
      ],
      totalAmount: 1320,
      status: '已確認',
    },
    {
      orderNo: 'ORD-20261223-001',
      createdAt: `${addDaysStr(referenceDateStr, -3)} 16:10`,
      pickupDate: pickupDateToday,
      pickupSlot: '14:00-17:00',
      deliveryMethod: '門市自取',
      customerName: '周依晨',
      customerPhone: '0972-118-930',
      note: '已電聯客戶可提前取貨',
      items: [
        { productId: 'BK008', productName: '6吋 原味戚風鮮奶油蛋糕', quantity: 1, unitPrice: 720 },
        { productId: 'BK016', productName: '經典可麗露', quantity: 4, unitPrice: 95 },
      ],
      totalAmount: 1100,
      status: '待取貨',
    },
  ];

  // Seed InventoryLogs
  const inventoryLogs: InventoryLog[] = [
    {
      id: 'LOG-001',
      timestamp: `${addDaysStr(referenceDateStr, -1)} 08:30`,
      type: '進貨入庫',
      materialId: 'MAT-I001',
      materialName: '高筋麵粉',
      materialCategory: '食材',
      batchNo: 'LOT-HF-1219',
      expiryDate: addDaysStr(referenceDateStr, 110),
      deltaQty: 5000,
      unit: 'g',
      beforeQty: 2000,
      afterQty: 7000,
      operatorRole: '店長',
      note: '日本凱薩琳高筋麵粉 5袋進貨驗收',
    },
    {
      id: 'LOG-002',
      timestamp: `${referenceDateStr} 07:45`,
      type: '半成品生產入庫',
      materialId: 'SB003',
      materialName: '卡士達醬',
      materialCategory: '半成品',
      batchNo: 'SB003-1223',
      expiryDate: addDaysStr(referenceDateStr, 3),
      deltaQty: 1000,
      unit: 'g',
      beforeQty: 0,
      afterQty: 1000,
      operatorRole: '烘焙師',
      note: '依 SB003 標準配方煮製 1 批並扣除牛奶/蛋黃等原料',
    },
    {
      id: 'LOG-003',
      timestamp: `${referenceDateStr} 11:20`,
      type: '損耗報廢',
      materialId: 'MAT-I041',
      materialName: '草莓',
      materialCategory: '食材',
      batchNo: 'LOT-ST-1222',
      expiryDate: addDaysStr(referenceDateStr, 2),
      deltaQty: -80,
      unit: 'g',
      beforeQty: 400,
      afterQty: 320,
      operatorRole: '烘焙師',
      note: '篩選果實碰傷報廢',
    },
  ];

  return {
    products: Array.from(productMap.values()),
    materials,
    bomItems,
    subBomItems,
    orders,
    inventoryLogs,
  };
}
