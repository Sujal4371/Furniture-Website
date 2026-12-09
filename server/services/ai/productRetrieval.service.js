import Product from '../../models/Product.js';

const CATEGORY_ALIASES = [
  { canonical: 'Sofas', patterns: ['sofa', 'sofas', 'couch', 'couches', 'sectional', 'loveseat', 'settee'] },
  { canonical: 'Beds', patterns: ['bed', 'beds', 'king bed', 'queen bed', 'single bed', 'bedframe'] },
  { canonical: 'Wardrobes', patterns: ['wardrobe', 'wardrobes', 'almari', 'almirah', 'closet', 'cupboard'] },
  { canonical: 'Dining Tables', patterns: ['dining table', 'dining tables', 'dining set', 'dining'] },
  { canonical: 'Chairs', patterns: ['chair', 'chairs', 'armchair', 'accent chair', 'recliner', 'dining chair', 'lounge chair'] },
  { canonical: 'Coffee Tables', patterns: ['coffee table', 'coffee tables', 'center table', 'centre table', 'tea table'] },
  { canonical: 'TV Units', patterns: ['tv unit', 'tv units', 'tv stand', 'media console', 'entertainment unit'] },
  { canonical: 'Study Tables', patterns: ['study table', 'study tables', 'desk', 'desks', 'work table', 'office table'] },
  { canonical: 'Storage Furniture', patterns: ['storage', 'cabinet', 'sideboard', 'credenza', 'bookshelf', 'shelf', 'shoe rack', 'chest of drawers'] },
  { canonical: 'Home Decor', patterns: ['decor', 'lamp', 'mirror', 'rug', 'planter', 'vase', 'wall art', 'cushion'] },
];

const MATERIAL_KEYWORDS = [
  'sheesham', 'teak', 'oak', 'walnut', 'wood', 'wooden', 'engineered wood',
  'velvet', 'linen', 'leather', 'leatherette', 'boucle', 'fabric',
  'marble', 'glass', 'metal', 'brass', 'steel', 'rattan', 'cane',
];

const STYLE_KEYWORDS = [
  'modern', 'minimalist', 'scandinavian', 'mid-century', 'mid century',
  'contemporary', 'rustic', 'industrial', 'bohemian', 'boho', 'traditional',
  'luxury', 'japandi', 'classic',
];

const COLOR_KEYWORDS = [
  'ivory', 'cream', 'beige', 'white', 'charcoal', 'black', 'brown', 'walnut',
  'espresso', 'dark brown', 'tan', 'camel', 'grey', 'gray', 'taupe', 'sage',
  'green', 'olive', 'emerald', 'navy', 'blue', 'terracotta', 'rust', 'gold', 'mustard',
];

const DARK_COLORS = ['charcoal', 'black', 'espresso', 'dark brown', 'walnut', 'navy', 'emerald', 'slate'];
const LIGHT_COLORS = ['ivory', 'cream', 'beige', 'white', 'sand', 'oak', 'taupe'];

/**
 * Extracts structured shopping intent from natural-language message + optional room analysis context.
 */
export function extractShoppingIntent(message = '', roomContext = null) {
  const lower = String(message).toLowerCase();

  // 1. Categories
  const categories = [];
  for (const entry of CATEGORY_ALIASES) {
    if (entry.patterns.some((p) => lower.includes(p))) {
      categories.push(entry.canonical);
    }
  }

  // 2. Budget extraction (supports ₹30,000, 35000, 30k, under 40,000, between 15k and 30k)
  let maxPrice = null;
  let minPrice = null;

  const parseAmount = (raw, hasK) => {
    const num = Number(String(raw).replace(/,/g, ''));
    if (Number.isNaN(num)) return null;
    return hasK ? num * 1000 : num;
  };

  const betweenMatch = lower.match(/between\s*[₹rs.\s]*([\d,]+)\s*(k)?\s*(?:and|to|-)\s*[₹rs.\s]*([\d,]+)\s*(k)?/i);
  if (betweenMatch) {
    minPrice = parseAmount(betweenMatch[1], Boolean(betweenMatch[2]));
    maxPrice = parseAmount(betweenMatch[3], Boolean(betweenMatch[4]));
  } else {
    const underMatch = lower.match(/(?:under|below|less than|max|within|budget(?:\s*of)?|upto|up to)\s*[₹rs.\s]*([\d,]+)\s*(k)?/i);
    if (underMatch) {
      maxPrice = parseAmount(underMatch[1], Boolean(underMatch[2]));
    }
    const overMatch = lower.match(/(?:above|over|more than|min|at least)\s*[₹rs.\s]*([\d,]+)\s*(k)?/i);
    if (overMatch) {
      minPrice = parseAmount(overMatch[1], Boolean(overMatch[2]));
    }
    if (!underMatch && !overMatch) {
      const currencyMatch = lower.match(/[₹]\s*([\d,]+)\s*(k)?/i);
      if (currencyMatch) {
        maxPrice = parseAmount(currencyMatch[1], Boolean(currencyMatch[2]));
      }
    }
  }

  // 3. Materials, styles, colors
  const materials = MATERIAL_KEYWORDS.filter((m) => lower.includes(m));
  const styles = STYLE_KEYWORDS.filter((s) => lower.includes(s));
  let colors = COLOR_KEYWORDS.filter((c) => lower.includes(c));

  if (lower.includes('dark') || lower.includes('darker')) {
    colors = [...new Set([...colors, ...DARK_COLORS])];
  } else if (lower.includes('light') || lower.includes('lighter') || lower.includes('bright')) {
    colors = [...new Set([...colors, ...LIGHT_COLORS])];
  }

  // 4. Room type & space cues
  const roomTypes = [];
  if (lower.includes('living room') || lower.includes('lounge') || lower.includes('hall')) {
    roomTypes.push('Living Room');
  }
  if (lower.includes('bedroom') || lower.includes('master room')) {
    roomTypes.push('Bedroom');
  }
  if (lower.includes('dining')) {
    roomTypes.push('Dining Room');
  }
  if (lower.includes('study') || lower.includes('home office') || lower.includes('work from home')) {
    roomTypes.push('Study');
  }

  const isSmallSpace =
    lower.includes('small') ||
    lower.includes('compact') ||
    lower.includes('studio') ||
    lower.includes('apartment');

  const isCompare = lower.includes('compare') || lower.includes('difference') || lower.includes('vs');

  // Apply Room Studio context if message is a follow-up ("similar", "darker", "for my room", etc.)
  if (roomContext) {
    if (categories.length === 0 && (lower.includes('similar') || lower.includes('that') || lower.includes('room'))) {
      if (roomContext.suggestedCategories?.length) {
        categories.push(...roomContext.suggestedCategories.slice(0, 2));
      }
    }
    if (!maxPrice && roomContext.budget > 0 && (lower.includes('room') || lower.includes('similar') || lower.includes('budget'))) {
      maxPrice = roomContext.budget;
    }
    if (styles.length === 0 && roomContext.interiorStyle && (lower.includes('room') || lower.includes('match') || lower.includes('similar'))) {
      styles.push(roomContext.interiorStyle.toLowerCase());
    }
    if (roomTypes.length === 0 && roomContext.roomType) {
      roomTypes.push(roomContext.roomType);
    }
  }

  return {
    categories: [...new Set(categories)],
    minPrice,
    maxPrice,
    materials: [...new Set(materials)],
    styles: [...new Set(styles)],
    colors: [...new Set(colors)],
    roomTypes: [...new Set(roomTypes)],
    isSmallSpace,
    isCompare,
  };
}

/**
 * Queries MongoDB for verified furniture products matching extracted shopping intent.
 */
export async function retrieveProductsForAssistant(message, roomContext = null, limit = 8) {
  const intent = extractShoppingIntent(message, roomContext);
  const filter = { isAvailable: true, stock: { $gt: 0 } };

  if (intent.categories.length > 0) {
    filter.categoryName = { $in: intent.categories };
  }

  if (intent.minPrice !== null || intent.maxPrice !== null) {
    filter.finalPrice = {};
    if (intent.minPrice !== null) filter.finalPrice.$gte = intent.minPrice;
    if (intent.maxPrice !== null) filter.finalPrice.$lte = intent.maxPrice;
  }

  if (intent.roomTypes.length > 0) {
    filter.roomTypes = { $in: intent.roomTypes.map((r) => new RegExp(r, 'i')) };
  }

  const softConditions = [];
  if (intent.materials.length > 0) {
    const matRegex = new RegExp(intent.materials.join('|'), 'i');
    softConditions.push({ $or: [{ material: matRegex }, { materialsAvailable: matRegex }, { tags: matRegex }] });
  }
  if (intent.styles.length > 0) {
    const styleRegex = new RegExp(intent.styles.join('|'), 'i');
    softConditions.push({ $or: [{ style: styleRegex }, { tags: styleRegex }] });
  }
  if (intent.colors.length > 0) {
    const colorRegex = new RegExp(intent.colors.join('|'), 'i');
    softConditions.push({ 'colors.name': colorRegex });
  }
  if (intent.isSmallSpace) {
    softConditions.push({ $or: [{ tags: /compact|small|space-saving/i }, { shortDescription: /compact|small|apartment/i }] });
  }

  const strictFilter = softConditions.length > 0 ? { ...filter, $and: softConditions } : filter;

  let products = await Product.find(strictFilter)
    .sort({ isBestSeller: -1, rating: -1, finalPrice: 1 })
    .limit(limit)
    .lean();

  let matchQuality = 'exact';

  // Relax soft filters if strict match returned too few
  if (products.length < 2 && softConditions.length > 0) {
    products = await Product.find(filter)
      .sort({ rating: -1, finalPrice: 1 })
      .limit(limit)
      .lean();
    matchQuality = products.length > 0 ? 'relaxed_preferences' : 'none';
  }

  // Relax roomType if still empty
  if (products.length === 0 && filter.roomTypes) {
    const withoutRoom = { ...filter };
    delete withoutRoom.roomTypes;
    products = await Product.find(withoutRoom)
      .sort({ rating: -1, finalPrice: 1 })
      .limit(limit)
      .lean();
    matchQuality = products.length > 0 ? 'relaxed_room' : 'none';
  }

  // Fallback to closest budget/category matches or featured catalog if still empty
  if (products.length === 0) {
    const fallbackFilter = { isAvailable: true, stock: { $gt: 0 } };
    if (intent.categories.length > 0) {
      fallbackFilter.categoryName = { $in: intent.categories };
    }
    products = await Product.find(fallbackFilter)
      .sort({ finalPrice: 1, rating: -1 })
      .limit(limit)
      .lean();
    matchQuality = 'closest_alternatives';
  }

  return { intent, products, matchQuality };
}
