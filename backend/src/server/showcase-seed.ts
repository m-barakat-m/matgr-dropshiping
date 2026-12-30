import { parseTheme, type ThemeConfig } from '../themes/config.ts';

export interface ShowcaseProduct {
  slug: string;
  name: { ar: string; en: string };
  description: { ar: string; en: string };
  basePrice: string;
  stock: number;
  images: string[];
}

export interface ShowcaseStore {
  name: string;
  subdomain: string;
  themeId: 'theme-1' | 'theme-2' | 'atelier' | 'volt' | 'bloom' | 'nexus' | 'lumina';
  theme: ThemeConfig;
  products: ShowcaseProduct[];
}

const COLORS = [
  'background', 'text', 'mutedText', 'primary', 'onPrimary', 'border', 'navbarBg', 'navbarText',
  'buttonBg', 'buttonText', 'cartBg', 'cartText', 'cardBg', 'productCardBg', 'tabsBg', 'footerBg', 'footerText',
] as const;

const palette = (values: string) =>
  Object.fromEntries(values.split(' ').map((hex, i) => [COLORS[i]!, `#${hex}`]));

const buildTheme = (params: {
  themeId: ShowcaseStore['themeId'];
  light: string;
  dark: string;
  fonts: { ar: string; en: string };
  corners: 'none' | 'soft' | 'round';
  navbar: 'classic' | 'centered' | 'pill';
  hero: 'center' | 'split' | 'editorial';
  heroTitle: { ar: string; en: string };
  heroText: { ar: string; en: string };
  sections: ('hero' | 'banner' | 'topProducts' | 'latestProducts' | 'slider' | 'drop' | 'banners')[];
  columns: 3 | 4;
  cardStyle: 'bordered' | 'elevated' | 'minimal';
  ratio: 'square' | 'portrait' | 'landscape';
  tickerItems: { ar: string; en: string }[];
  dropTitle: { ar: string; en: string };
  dropText: { ar: string; en: string };
  campaignKey: string;
  about: { ar: string; en: string };
}): ThemeConfig => parseTheme({
  version: 2,
  themeId: params.themeId,
  colors: { light: palette(params.light), dark: palette(params.dark) },
  fonts: params.fonts,
  sizes: { heading: 'md', description: 'md', button: 'md', productText: 'md' },
  corners: params.corners,
  sections: params.sections.map((type) => ({ type, enabled: true })),
  navbar: { style: params.navbar, sticky: true, showStoreName: false },
  hero: { style: params.hero, title: params.heroTitle, text: params.heroText },
  topProducts: {
    style: params.cardStyle, ratio: params.ratio, columns: params.columns, count: 12,
    elements: { showPrice: true, showBadge: true, showAddToCart: true, showDescription: true, showRating: true },
  },
  latestProducts: {
    style: params.cardStyle, ratio: params.ratio, columns: params.columns, count: 12,
    elements: { showPrice: true, showBadge: true, showAddToCart: true, showDescription: true, showRating: true },
  },
  banner: {
    title: { ar: 'عروض الموسم المختارة', en: 'Seasonal Curated Offers' },
    text: { ar: 'شحن سريع لكل المحافظات مع سياسة استرجاع واضحة.', en: 'Fast nationwide delivery with clear return policy.' },
    image: '',
  },
  ticker: {
    enabled: true,
    position: 'belowNavbar',
    speed: 'normal',
    items: params.tickerItems,
  },
  drop: {
    enabled: true,
    title: params.dropTitle,
    text: params.dropText,
    campaignKey: params.campaignKey,
    ctaLabel: { ar: 'تسوق العرض الآن', en: 'Shop Drop Now' },
    ctaUrl: '',
    endsAt: '2026-12-31T23:59:59Z',
    productIds: [],
  },
  banners: [
    {
      id: `${params.themeId}-b1`, size: 'lg',
      title: { ar: 'ضمان وجودة معتمدة', en: 'Verified Quality & Warranty' },
      text: { ar: 'فحص دقيق لكل منتج قبل الشحن.', en: 'Inspected before every dispatch.' },
      image: '', link: '', enabled: true,
    },
    {
      id: `${params.themeId}-b2`, size: 'sm',
      title: { ar: 'دفع عند الاستلام', en: 'Cash on Delivery' },
      text: { ar: 'خيارات دفع آمنة ومرنة.', en: 'Safe and flexible payment.' },
      image: '', link: '', enabled: true,
    },
  ],
  logo: '',
  footer: {
    about: params.about,
    address: { ar: 'القاهرة، مصر', en: 'Cairo, Egypt' },
    phone: '+201000000000',
    whatsapp: '+201000000000',
    email: 'support@matgr.test',
    facebook: '',
    instagram: '',
    tiktok: '',
    youtube: '',
    socials: [],
    showCopyright: true,
  },
});

const TEST_PRODUCT_IMAGES = [
  '/products_imgs/img1.jpg',
  '/products_imgs/img2.jpg',
  '/products_imgs/img3.jpg',
  '/products_imgs/img4.jpg',
  '/products_imgs/img5.jpg',
];

const pickRandomImage = (idx: number) => {
  const r = Math.floor(Math.random() * TEST_PRODUCT_IMAGES.length);
  return TEST_PRODUCT_IMAGES[(r + idx) % TEST_PRODUCT_IMAGES.length]!;
};

const makeProducts = (prefix: string, list: [string, string, string, string, number][]): ShowcaseProduct[] =>
  list.map(([nameAr, nameEn, descAr, descEn, price], idx) => ({
    slug: `${prefix}-${idx + 1}`,
    name: { ar: nameAr, en: nameEn },
    description: { ar: descAr, en: descEn },
    basePrice: `${price}.00`,
    stock: 20 + (idx % 5) * 8,
    images: [pickRandomImage(idx)],
  }));

export const SHOWCASE_STORES: ShowcaseStore[] = [
  {
    name: 'Classic Hub | الكلاسيك',
    subdomain: 'classic-hub',
    themeId: 'theme-1',
    theme: buildTheme({
      themeId: 'theme-1',
      light: 'f7faff 0f1e3a 425475 1d4ed8 ffffff d6e2f5 ffffff 0f1e3a 1d4ed8 ffffff 163ba3 ffffff edf4ff ffffff e3ecfc 0b162b eaf0fb',
      dark: '0a1222 ecf3ff 9db2d4 60a5fa 0a1222 1f3152 0e182e ecf3ff 60a5fa 0a1222 93c5fd 0a1222 111e36 152440 182947 060b14 dce7fa',
      fonts: { ar: 'Cairo', en: 'Inter' }, corners: 'soft', navbar: 'classic', hero: 'split',
      heroTitle: { ar: 'كل احتياجاتك اليومية في مكان واحد', en: 'Everything You Need, Clean & Direct' },
      heroText: { ar: 'متجر نموذجي بقالب الكلاسيك يضم 12 منتجا متنوعا لاختبار الشبكة والأقسام.', en: 'Showcase store on Classic theme with 12 everyday products.' },
      sections: ['hero', 'topProducts', 'banner', 'latestProducts', 'drop', 'banners'],
      columns: 4, cardStyle: 'bordered', ratio: 'square',
      tickerItems: [{ ar: 'شحن سريع خلال 48 ساعة لكل المحافظات', en: 'Fast 48h shipping nationwide' }],
      dropTitle: { ar: 'باقة التوفير اليومية', en: 'Daily Essentials Bundle' },
      dropText: { ar: 'خصم خاص لفترة محدودة على المنتجات الأكثر طلبا.', en: 'Limited-time discount on top picks.' },
      campaignKey: 'classic-26',
      about: { ar: 'متجر الكلاسيك لاختبار القالب الأول.', en: 'Classic theme showcase store.' },
    }),
    products: makeProducts('classic', [
      ['حقيبة ظهر عملية', 'Everyday Backpack', 'خامة مقاومة للماء مع جيب لابتوب.', 'Water-resistant with laptop sleeve.', 690],
      ['زجاجة حرارية ستانلس', 'Thermal Flask', 'تحفظ البرودة 24 ساعة.', 'Keeps drinks cold for 24h.', 340],
      ['دفتر ملاحظات جلدي', 'Leather Notebook', 'ورق فاخر 180 صفحة.', 'Premium 180-page journal.', 210],
      ['مظلة جيب أوتوماتيك', 'Auto Pocket Umbrella', 'متينة وخفيفة الوزن.', 'Sturdy and compact.', 260],
      ['حافظة بطاقات جلدية', 'Slim Card Wallet', 'تتسع لست بطاقات ونقود.', 'Holds six cards cleanly.', 290],
      ['منظم مكتب خشبي', 'Desk Organizer', 'يرتب الأقلام والهاتف.', 'Keeps desk essentials tidy.', 420],
      ['ساعة مكتب رقمية', 'Digital Desk Clock', 'شاشة واضحة مع منبه مزدوج.', 'Clear LED display with dual alarm.', 390],
      ['حزام سفر مريح', 'Travel Neck Pillow', 'ميموري فوم قابل للطي.', 'Foldable memory foam pillow.', 270],
      ['كوب قهوة سيراميك', 'Ceramic Coffee Mug', 'تصميم مريح وسعة 350 مل.', '350ml matte finish mug.', 180],
      ['حامل مفاتيح مغناطيسي', 'Magnetic Key Holder', 'تثبيت سهل على الجدار.', 'Easy wall-mount organizer.', 195],
      ['حقيبة أدوات سفر', 'Travel Toiletry Bag', 'مقسمة ومنظمة للرحلات.', 'Multi-pocket travel pouch.', 360],
      ['نظارة شمسية كلاسيك', 'Classic Sunglasses', 'حماية UV400 كاملة.', 'Full UV400 lens protection.', 480],
    ]),
  },
  {
    name: 'Warm Craft | دفء اليدوي',
    subdomain: 'warm-craft',
    themeId: 'theme-2',
    theme: buildTheme({
      themeId: 'theme-2',
      light: 'fbf7f2 2b1e14 6b5240 8a4b26 ffffff e8dac8 faf5ee 2b1e14 703c1d ffffff 2b1e14 fbf7f2 f3ebe0 ffffff ecdfd0 241810 f4e9dc',
      dark: '16100b f7ede1 c9b39c df9c6b 16100b 38291d 1d150f f7ede1 df9c6b 16100b eab68e 16100b 211811 261c14 2b2017 0f0a07 ecdccb',
      fonts: { ar: 'IBM Plex Sans Arabic', en: 'Work Sans' }, corners: 'soft', navbar: 'classic', hero: 'split',
      heroTitle: { ar: 'حرفية دافئة تصنع روح البيت', en: 'Warm Craftsmanship for Every Home' },
      heroText: { ar: 'متجر نموذجي بقالب الدافئ يضم 12 منتجا يدويا ومنزليا.', en: 'Warm theme showcase store with 12 handmade goods.' },
      sections: ['hero', 'banner', 'latestProducts', 'topProducts', 'drop', 'banners'],
      columns: 4, cardStyle: 'elevated', ratio: 'square',
      tickerItems: [{ ar: 'كل قطعة مصنوعة بعناية وتغليف هدايا مجاني', en: 'Handcrafted pieces with free gift wrapping' }],
      dropTitle: { ar: 'مجموعة المطبخ الترابي', en: 'Terracotta Kitchen Drop' },
      dropText: { ar: 'طقم فخار طبيعي بكمية محدودة.', en: 'Limited batch natural pottery set.' },
      campaignKey: 'warm-craft-26',
      about: { ar: 'متجر دفء اليدوي لاختبار القالب الدافئ.', en: 'Warm theme showcase store.' },
    }),
    products: makeProducts('warm', [
      ['فازة فخار يدوية', 'Clay Vase', 'ملمس ترابي طبيعي دافئ.', 'Natural terracotta finish.', 450],
      ['صينية تقديم خشب زيتون', 'Olive Wood Tray', 'قطعة فريدة بتعريق طبيعي.', 'Unique natural wood grain.', 620],
      ['طقم فناجين سيراميك', 'Ceramic Cup Set', 'أربع قطع بألوان متناغمة.', 'Set of 4 earthy cups.', 540],
      ['سلة خوص مضفرة', 'Woven Storage Basket', 'لتنظيم البطانيات أو الكتب.', 'Great for throws or books.', 390],
      ['شمعة شمع صويا', 'Soy Wax Candle', 'رائحة فانيليا وخشب الصندل.', 'Vanilla and sandalwood scent.', 240],
      ['مفرش طاولة كتان', 'Linen Table Runner', 'كتان طبيعي ناعم ومغسول.', 'Soft stonewashed linen.', 480],
      ['وعاء سلطة خشبي', 'Wooden Salad Bowl', 'مناسب للتقديم اليومي.', 'Hand-turned serving bowl.', 410],
      ['غطاء وسادة منسوج', 'Textured Cushion Cover', 'تطريز يدوي بدرجات دافئة.', 'Woven warm neutral cover.', 310],
      ['ابريق شاي فخاري', 'Stoneware Teapot', 'يحافظ على حرارة المشروب.', 'Keeps tea warm longer.', 590],
      ['لوح تقطيع خشب بلوط', 'Oak Cutting Board', 'سماكة قوية وعمر طويل.', 'Thick durable oak board.', 370],
      ['حامل أعواد بخور', 'Incense Holder', 'حجر مصقول بتصميم هادئ.', 'Minimal polished stone.', 190],
      ['مجموعة ملاعق خيزران', 'Bamboo Utensil Set', 'ست قطع صديقة للبيئة.', '6-piece eco kitchen set.', 260],
    ]),
  },
  {
    name: 'Atelier Style | أتيليه ستايل',
    subdomain: 'atelier-style',
    themeId: 'atelier',
    theme: buildTheme({
      themeId: 'atelier',
      light: 'faf9f6 1c1915 5c554b 5e503f ffffff e5dfd5 faf9f6 1c1915 1c1915 faf9f6 443a2e faf9f6 f2ede6 ffffff e9e2d8 161310 f0ebe3',
      dark: '100e0c f5f1eb b8afa2 d6c2a8 100e0c 2e2923 151310 f5f1eb d6c2a8 100e0c e5d5bf 100e0c 1a1714 1f1b17 241f1a 0a0908 e8e1d7',
      fonts: { ar: 'El Messiri', en: 'Playfair Display' }, corners: 'soft', navbar: 'classic', hero: 'editorial',
      heroTitle: { ar: 'أناقة هادئة بخطوط تحريرية نقية', en: 'Quiet Editorial Elegance' },
      heroText: { ar: 'متجر أزياء بقالب أتيليه يضم 12 قطعة موسمية مختارة.', en: 'Fashion editorial store on Atelier with 12 seasonal pieces.' },
      sections: ['hero', 'latestProducts', 'banner', 'topProducts', 'drop', 'banners'],
      columns: 3, cardStyle: 'minimal', ratio: 'portrait',
      tickerItems: [{ ar: 'تشكيلة الشتاء الجديدة متاحة الآن بمقاسات كاملة', en: 'New Winter collection available in all sizes' }],
      dropTitle: { ar: 'إصدار المعطف الصوفي المحدود', en: 'Limited Wool Coat Drop' },
      dropText: { ar: 'خياطة دقيقة وخامة صوف طبيعي.', en: 'Tailored cut with natural wool blend.' },
      campaignKey: 'atelier-fw26',
      about: { ar: 'متجر أتيليه لاختبار قالب الأزياء التحريري.', en: 'Atelier theme showcase store.' },
    }),
    products: makeProducts('atelier', [
      ['معطف صوف طويل', 'Long Wool Coat', 'قصة كلاسيكية مبطنة.', 'Tailored lined silhouette.', 2450],
      ['قميص كتان أبيض', 'Ivory Linen Shirt', 'خامة خفيفة ومريحة.', 'Breathable pure linen.', 780],
      ['بنطال واسع عالي الخصر', 'Wide Leg Trousers', 'انسيابية أنيقة للعمل.', 'Relaxed tailored drape.', 920],
      ['بليزر رمادي مطفي', 'Charcoal Blazer', 'كتف منظم وأزرار مخفية.', 'Structured minimalist fit.', 1680],
      ['بلوفر كشمير ناعم', 'Soft Knit Sweater', 'دفء خفيف دون ثقل.', 'Lightweight warm knit.', 1150],
      ['وشاح صوف محايد', 'Neutral Wool Scarf', 'ملمس ناعم وأطراف نظيفة.', 'Brushed soft finish.', 490],
      ['حقيبة كتف جلدية', 'Leather Shoulder Bag', 'جلد طبيعي بلون أسود مطفي.', 'Matte full-grain leather.', 1590],
      ['حزام جلد رفيع', 'Slim Leather Belt', 'إبزيم معدني بسيط.', 'Brushed buckle finish.', 360],
      ['فستان ميدي سادة', 'Minimal Midi Dress', 'قصة بسيطة لإطلالة نهارية.', 'Clean everyday cut.', 1340],
      ['تيشيرت قطن ثقيل', 'Heavy Cotton Tee', 'قصة مستقيمة وجودة عالية.', 'Structured boxy fit.', 420],
      ['حذاء لوفر جلد', 'Leather Loafers', 'نعل مريح وخياطة متقنة.', 'Cushioned timeless loafer.', 1720],
      ['نظارة بإطار أسيتات', 'Acetate Frame Shades', 'تصميم تحريري خفيف.', 'Lightweight editorial frame.', 650],
    ]),
  },
  {
    name: 'Volt Gear | فولت جير',
    subdomain: 'volt-gear',
    themeId: 'volt',
    theme: buildTheme({
      themeId: 'volt',
      light: 'f4faf7 0b231b 3d5c50 046c4e ffffff cfe3d9 ffffff 0b231b 046c4e ffffff 0b231b f4faf7 e8f4ee ffffff dceddf 071913 e4f3eb',
      dark: '07120e ecfff6 8ebfb0 34d399 07120e 1c382e 0b1c16 ecfff6 34d399 07120e 6ee7b7 07120e 0f241c 132b22 163328 040c09 d6f5e6',
      fonts: { ar: 'Alexandria', en: 'DM Sans' }, corners: 'soft', navbar: 'pill', hero: 'split',
      heroTitle: { ar: 'أداء رياضي بأقصى سرعة وتباين', en: 'High-Contrast Performance Gear' },
      heroText: { ar: 'متجر رياضي بقالب فولت يضم 12 منتجا للتمارين والجري.', en: 'Sports & fitness store on Volt with 12 gear items.' },
      sections: ['banner', 'topProducts', 'hero', 'latestProducts', 'drop', 'banners'],
      columns: 4, cardStyle: 'bordered', ratio: 'square',
      tickerItems: [{ ar: 'توصيل سريع لمستلزمات الجيم والجري', en: 'Express delivery on all training gear' }],
      dropTitle: { ar: 'باقة الجري المسائي Pro', en: 'Night Run Pro Drop' },
      dropText: { ar: 'معدات عاكسة للضوء وخفيفة الوزن.', en: 'Reflective lightweight running kit.' },
      campaignKey: 'volt-run-26',
      about: { ar: 'متجر فولت لاختبار القالب الرياضي عالي التباين.', en: 'Volt theme showcase store.' },
    }),
    products: makeProducts('volt', [
      ['حذاء جري خفيف', 'Aero Run Shoes', 'نعل ماص للصدمات وتهوية عالية.', 'Responsive cushioned sole.', 1890],
      ['تيشيرت تمرين دراي فيت', 'DryFit Training Tee', 'امتصاص سريع للرطوبة.', 'Moisture-wicking jersey.', 420],
      ['شورت جري بجيوب', 'Running Shorts', 'بطانة داخلية وخامة مرنة.', 'Stretch fit with zip pocket.', 460],
      ['حقيبة جيم 35 لتر', 'Gym Duffle 35L', 'جيب منفصل للأحذية.', 'Separate shoe compartment.', 790],
      ['حبل قفز احترافي', 'Speed Jump Rope', 'مقبض ألومنيوم خفيف.', 'Alloy ball-bearing handles.', 280],
      ['سجادة يوغا مانعة للانزلاق', 'Grip Yoga Mat', 'سمك 6 مم لراحة المفاصل.', '6mm non-slip density.', 540],
      ['أربطة مقاومة 5 درجات', 'Resistance Bands Set', 'مناسبة لكل التمارين المنزلية.', '5-level workout bands.', 360],
      ['زجاجة بروتين شيكر', 'Protein Shaker 700ml', 'مانعة للتسرب مع مصفاة.', 'Leak-proof mixing bottle.', 185],
      ['سوار تتبع رياضي', 'Fitness Band Tracker', 'قياس نبض وخطوات دقيق.', 'Accurate heart & step tracking.', 1190],
      ['قفازات رفع أثقال', 'Lifting Gloves', 'دعم معصم وقبضة قوية.', 'Wrist wrap padded grip.', 310],
      ['كاب جري مسامي', 'Breathable Run Cap', 'وزن فائق الخفة للشمس.', 'Ultralight ventilated cap.', 240],
      ['جوارب ضاغطة للرياضة', 'Compression Socks', 'ثلاث أزواج لأداء طويل.', '3-pack arch support socks.', 290],
    ]),
  },
  {
    name: 'Bloom Care | بلوم كير',
    subdomain: 'bloom-care',
    themeId: 'bloom',
    theme: buildTheme({
      themeId: 'bloom',
      light: 'fff7fa 3b1526 73455a a61e5b ffffff f2d5e2 ffffff 3b1526 a61e5b ffffff 861648 ffffff fcecf2 ffffff f7dfe9 2e101e f9e4ec',
      dark: '1a0c13 fcecf2 d4a8bb f472b6 1a0c13 422131 24111b fcecf2 f472b6 1a0c13 f9a8d4 1a0c13 29141e 301723 361a28 12070d f0d3e0',
      fonts: { ar: 'Almarai', en: 'Nunito Sans' }, corners: 'round', navbar: 'pill', hero: 'center',
      heroTitle: { ar: 'روتين عناية لطيف لإشراقة يومية', en: 'Gentle Care for Daily Glow' },
      heroText: { ar: 'متجر جمال وعناية بقالب بلوم يضم 12 منتجا مختارا.', en: 'Beauty & skincare store on Bloom with 12 products.' },
      sections: ['hero', 'topProducts', 'latestProducts', 'banner', 'drop', 'banners'],
      columns: 4, cardStyle: 'elevated', ratio: 'square',
      tickerItems: [{ ar: 'منتجات أصلية 100% وعينة هدية مع كل طلب', en: '100% authentic skincare with free sample' }],
      dropTitle: { ar: 'مجموعة الإشراقة المسائية', en: 'Evening Glow Routine Drop' },
      dropText: { ar: 'سيروم وكريم مرطب بخصم خاص للحملة.', en: 'Serum and moisturizer duo at launch price.' },
      campaignKey: 'bloom-glow-26',
      about: { ar: 'متجر بلوم لاختبار قالب الجمال والعناية.', en: 'Bloom theme showcase store.' },
    }),
    products: makeProducts('bloom', [
      ['سيروم فيتامين سي', 'Vitamin C Serum', 'إشراقة وتوحيد لون البشرة.', 'Brightening antioxidant serum.', 540],
      ['غسول وجه لطيف', 'Gentle Gel Cleanser', 'تنظيف عميق دون جفاف.', 'Hydrating pH-balanced wash.', 320],
      ['كريم ترطيب بالهيالورونيك', 'Hyaluronic Cream', 'ترطيب يدوم طوال اليوم.', 'All-day moisture lock.', 480],
      ['واقي شمس شفاف SPF50', 'Invisible SPF50', 'لا يترك أثرا أبيض.', 'Zero white cast fluid.', 460],
      ['مرطب شفاه طبيعي', 'Botanical Lip Balm', 'زبدة شيا وزيت جوز الهند.', 'Shea and coconut blend.', 195],
      ['ماسك طين وردي', 'Pink Clay Mask', 'ينقي المسام بلطف.', 'Gentle purifying clay.', 370],
      ['تونر ماء الورد', 'Rose Water Toner', 'إنعاش وتهدئة فورية.', 'Soothing floral mist.', 280],
      ['زيت أرجان للشعر', 'Argan Hair Oil', 'لمعان ونعومة دون تكتل.', 'Smooth frizz-control oil.', 440],
      ['مقشر جسم بالسكر', 'Sugar Body Scrub', 'برائحة التوت البري.', 'Berry exfoliating polish.', 350],
      ['كريم يدين غني', 'Velvet Hand Cream', 'امتصاص سريع وملمس ناعم.', 'Fast-absorbing repair cream.', 210],
      ['رولر يشم للوجه', 'Jade Facial Roller', 'لتدليك وتهدئة البشرة.', 'Cooling massage tool.', 260],
      ['معطر جسم خفيف', 'Soft Body Mist', 'ثبات منعش لساعات طويلة.', 'Light lasting floral mist.', 390],
    ]),
  },
  {
    name: 'Nexus Tech | نيكسس تك',
    subdomain: 'nexus-tech',
    themeId: 'nexus',
    theme: buildTheme({
      themeId: 'nexus',
      light: 'f5f8fd 08142b 415475 0052cc ffffff d5e1f5 ffffff 08142b 0052cc ffffff 08142b f5f8fd eaf0fa ffffff e1eaf7 060f21 e3ecfa',
      dark: '060c18 eff4ff 9bb2d9 60a5fa 060c18 1c2c4a 0b1426 eff4ff 60a5fa 060c18 93c5fd 060c18 0e192e 12203b 162645 040810 dbe6fa',
      fonts: { ar: 'Alexandria', en: 'Inter' }, corners: 'soft', navbar: 'pill', hero: 'split',
      heroTitle: { ar: 'صوت نقي وإكسسوارات ذكية بدقة هندسية', en: 'Precision Electronics & Smart Gear' },
      heroText: { ar: 'متجر إلكترونيات بقالب نيكسس يضم 12 جهازا وإكسسوارا ذكيا.', en: 'Electronics showcase store on Nexus with 12 products.' },
      sections: ['hero', 'latestProducts', 'topProducts', 'banner', 'drop', 'banners'],
      columns: 4, cardStyle: 'bordered', ratio: 'square',
      tickerItems: [
        { ar: 'شحن خلال 24 ساعة لكل المحافظات', en: '24h dispatch nationwide' },
        { ar: 'ضمان فعلي سنتين على جميع الأجهزة', en: '2-year real warranty on all hardware' },
      ],
      dropTitle: { ar: 'باقة المكتب المتكامل بخصم 25%', en: 'Complete Desk Tech Bundle, 25% Off' },
      dropText: { ar: 'سماعة Pro ANC مع شاحن GaN 140W وكابل مضفر.', en: 'Pro ANC headset, 140W GaN charger & braided cable.' },
      campaignKey: 'winter-tech-26',
      about: { ar: 'وجهتك العالمية للإلكترونيات والإكسسوارات اليومية.', en: 'Global destination for precision tech accessories.' },
    }),
    products: makeProducts('nexus', [
      ['سماعة NEXUS Pro ANC', 'NEXUS Pro ANC Headset', 'عزل ضوضاء تكيفي 48dB وبطارية 60 ساعة.', 'Adaptive 48dB ANC and 60h battery.', 2850],
      ['شاحن GaN بقوة 140 واط', 'GaN 140W Charger', 'ثلاثة منافذ سريعة للابتوب والهاتف.', 'Triple-port fast laptop & phone charger.', 1490],
      ['قاعدة شحن مغناطيسية 3 في 1', '3-in-1 Magnetic Dock', 'ألومنيوم مصقول للمكتب.', 'Milled aluminum desk stand.', 1280],
      ['سماعة AirPods Halo', 'AirPods Halo Buds', 'عزل ذكي وحافظة لاسلكية.', 'Smart ANC with wireless case.', 1650],
      ['باور بانك 20,000mAh رقمي', 'PowerBank 20K Pro', 'شاشة واط رقمية وكابل مدمج.', 'Live wattage display & built-in cable.', 1390],
      ['ساعة Pulse Titan الذكية', 'Pulse Titan Watch', 'شاشة AMOLED وإطار تيتانيوم.', 'AMOLED display in titanium frame.', 3200],
      ['كفر Kevlar Slim Pro', 'Kevlar Slim Pro Case', 'ملمس كربوني نحيف مع حلقة مغناطيسية.', 'Ultra-thin aramid fiber case.', 540],
      ['حامل لابتوب CNC ألومنيوم', 'CNC Aluminum Stand', 'تهوية مثالية وزاوية رؤية مريحة.', 'Ergonomic cooling laptop stand.', 720],
      ['كابل Thunderbolt 4', 'Thunderbolt 4 Cable', 'سرعة 40Gbps وشحن حتى 240W.', '40Gbps transfer and 240W PD.', 460],
      ['موزع USB-C 8 في 1', '8-in-1 USB-C Hub', 'HDMI 4K وقارئ SD وشبكة جيجابت.', '4K HDMI, SD reader & Gigabit LAN.', 1180],
      ['مايكروفون Studio USB', 'Studio USB Mic', 'التقاط نقي للبث والاجتماعات.', 'Crystal-clear stream & call audio.', 1390],
      ['سوار Milanese تيتانيوم', 'Titanium Milanese Band', 'إغلاق مغناطيسي قوي ومريح.', 'Strong magnetic mesh watch band.', 640],
    ]),
  },
  {
    name: 'Lumina Home | لومينا هوم',
    subdomain: 'lumina-home',
    themeId: 'lumina',
    theme: buildTheme({
      themeId: 'lumina',
      light: 'fbf9f5 241b11 63523f 854d1e ffffff e6dccb fbf9f5 241b11 6e3f18 ffffff 241b11 fbf9f5 f2ece1 ffffff e9e0d1 1b140d f0e8db',
      dark: '120d08 f7efe3 c4b199 e3a857 120d08 332619 19120c f7efe3 e3a857 120d08 f0c47f 120d08 1e160f 241b12 291f14 0c0805 e8dccb',
      fonts: { ar: 'El Messiri', en: 'Playfair Display' }, corners: 'soft', navbar: 'centered', hero: 'editorial',
      heroTitle: { ar: 'إضاءة هادئة تعيد رسم ملامح مساحتك', en: 'Quiet Light That Reshapes Your Space' },
      heroText: { ar: 'متجر إضاءة معمارية وديكور بقالب لومينا يضم 12 قطعة مختارة.', en: 'Home decor & lighting store on Lumina with 12 pieces.' },
      sections: ['banner', 'hero', 'latestProducts', 'topProducts', 'drop', 'banners'],
      columns: 3, cardStyle: 'minimal', ratio: 'portrait',
      tickerItems: [
        { ar: 'تغليف آمن ومضمون لجميع قطع الزجاج والإضاءة', en: 'Insured protective packaging for glass fixtures' },
        { ar: 'شحن مجاني للطلبات فوق 2,500 ج.م', en: 'Free shipping on orders above 2,500 EGP' },
      ],
      dropTitle: { ar: 'طقم إضاءة غرفة المعيشة الكامل بخصم 20%', en: 'Living Room Lighting Set, 20% Off' },
      dropText: { ar: 'نجفة معلقة مع أباجورة طاولة وأبليك جداري.', en: 'Pendant, table lamp & matching wall sconce.' },
      campaignKey: 'warm-season-26',
      about: { ar: 'متجر متخصص في الإضاءة المعمارية وديكور المنزل الهادئ.', en: 'Architectural lighting and calm home decor.' },
    }),
    products: makeProducts('lumina', [
      ['نجفة Aura زجاج أوبال', 'Aura Opal Pendant', 'كرة زجاجية ناعمة بتفصيل نحاسي.', 'Soft opal glass with brass collar.', 2450],
      ['أباجورة Travertine Cone', 'Travertine Cone Lamp', 'حجر ترافرتين طبيعي مع مظلة كتان.', 'Natural travertine & linen shade.', 1890],
      ['أبليك Linear نحاس', 'Linear Brass Sconce', 'إضاءة مزدوجة للأعلى والأسفل.', 'Dual up-and-down warm beam.', 1120],
      ['فازة Terra سيراميك', 'Terra Ceramic Vase', 'ملمس رملي دافئ لزاوية المعيشة.', 'Matte sand ceramic vessel.', 680],
      ['لامبادير Arc مطفي', 'Matte Arc Floor Lamp', 'ذراع منحنية فوق الكنبة للقراءة.', 'Curved arc reading floor lamp.', 3450],
      ['مرآة Arch بإطار برونز', 'Bronze Arch Mirror', 'تعكس الضوء وتوسع المساحة.', 'Minimal arched bronze mirror.', 2150],
      ['مجموعة شمعدان رخام', 'Marble Holder Set', 'ثلاث قطع متدرجة للطاولة الجانبية.', 'Three tiered stone holders.', 890],
      ['ثريا Solis زجاج منفوخ', 'Solis Glass Chandelier', 'توزيع ضوئي ناعم بدون وهج.', 'Glare-free diffused pendant.', 3890],
      ['أباجورة Dome نحاس', 'Dome Brass Table Lamp', 'تحكم تدريجي بالسطوع بلمسة واحدة.', 'Touch-dimming solid brass lamp.', 1640],
      ['إضاءة مسار معمارية', 'Architectural Track Light', 'توجيه دقيق للوحات والجدران.', 'Adjustable gallery spotlight.', 1290],
      ['طبق ديكور ترافرتين', 'Travertine Catchall Tray', 'قطعة مركزية لطاولة القهوة.', 'Honed stone coffee table tray.', 740],
      ['مصباح شحن لاسلكي للمطاعم', 'Cordless Table Lamp', 'بطارية تدوم 18 ساعة بإضاءة دافئة.', '18h warm rechargeable accent lamp.', 960],
    ]),
  },
];
