import type { LanguageCode, LocalizedText } from '../types/menu';
import { DRINK_TRANSLATIONS } from './translationsDrinks';
import { FOOD_TRANSLATIONS, type LangTupleMap } from './translationsFoods';

const ALL_ITEM_TUPLES: Record<string, LangTupleMap> = {
  ...FOOD_TRANSLATIONS,
  ...DRINK_TRANSLATIONS,
};

export function lookupItemTranslation(
  itemId: string,
  language: LanguageCode
): LocalizedText | undefined {
  if (language === 'en') return undefined;
  const tuple = ALL_ITEM_TUPLES[itemId]?.[language];
  if (!tuple) return undefined;
  return {
    title: tuple[0],
    shortDesc: tuple[1],
    fullDesc: tuple[2],
  };
}

/**
 * Fallback translations for default categories (including burger template categories)
 * so cloud-synced categories translate automatically even without inline maps.
 */
export const CATEGORY_TRANSLATIONS_BY_ID: Record<
  string,
  Partial<Record<LanguageCode, string>>
> = {
  breakfast: { am: 'ቁርስ', om: 'Ciree', ti: 'ቁርሲ', ar: 'فطور', zh: '早餐' },
  burgers_sandwiches: {
    am: 'በርገር እና ሳንድዊች',
    om: 'Bargarii fi Saandwiichii',
    ti: 'በርገርን ሳንድዊችን',
    ar: 'برجر وساندويتشات',
    zh: '汉堡与三明治',
  },
  pizzas: { am: 'ፒዛ', om: 'Piizaa', ti: 'ፒዛ', ar: 'بيتزا', zh: '披萨' },
  juices: {
    am: 'ጁስ እና ቀዝቃዛ መጠጦች',
    om: 'Cuunfaa fi Qorraa',
    ti: 'ጁስን ዝሑል መስተን',
    ar: 'عصائر ومشروبات باردة',
    zh: '果汁与冷饮',
  },
  coffee_tea: {
    am: 'ቡና እና ሻይ',
    om: 'Buna fi Shaayii',
    ti: 'ቡንን ሻህን',
    ar: 'قهوة وشاي',
    zh: '咖啡与茶',
  },
  snacks: {
    am: 'መክሰስ',
    om: 'Nyaata Salphaa',
    ti: 'መክሰስ',
    ar: 'وجبات خفيفة',
    zh: '小吃甜点',
  },
  'signature-burgers': {
    am: 'ልዩ በርገሮች',
    om: 'Bargarii Addaa',
    ti: 'ፍሉያት በርገራት',
    ar: 'برجر خاص',
    zh: '招牌汉堡',
  },
  'chicken-burgers': {
    am: 'የዶሮ በርገሮች',
    om: 'Bargarii Lukkuu',
    ti: 'ናይ ደርሆ በርገራት',
    ar: 'برجر الدجاج',
    zh: '鸡肉汉堡',
  },
  'fries-sides': {
    am: 'ፍራይስ እና ተጨማሪዎች',
    om: 'Chipsii fi Dabalata',
    ti: 'ፍራይስን ተወሰኽትን',
    ar: 'بطاطس وإضافات',
    zh: '薯条与小食',
  },
  'cold-drinks': {
    am: 'ቀዝቃዛ መጠጦች',
    om: 'Dhugaatii Qorraa',
    ti: 'ዝሑል መስተታት',
    ar: 'مشروبات باردة',
    zh: '冷饮',
  },
  milkshakes: {
    am: 'ሚልክሼክ',
    om: 'Milkisheekii',
    ti: 'ሚልክሼክ',
    ar: 'ميلك شيك',
    zh: '奶昔',
  },
  starters: { am: 'መጀመሪያዎች', om: 'Jalqabaa', ti: 'መጀመርታ', ar: 'مقبلات', zh: '前菜' },
  mains: { am: 'ዋና ምግቦች', om: 'Nyaata Ijoo', ti: 'ዋና መግብታት', ar: 'الأطباق الرئيسية', zh: '主菜' },
  drinks: { am: 'መጠጦች', om: 'Dhugaatii', ti: 'መስተታት', ar: 'مشروبات', zh: '饮品' },
};
