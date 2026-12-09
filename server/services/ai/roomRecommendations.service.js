import Product from '../../models/Product.js';

/**
 * Scores and ranks real MongoDB furniture products by combining Gemini room analysis
 * characteristics with explicit customer preferences (roomType, budget, style, colors, categories).
 */
export async function generateRoomRecommendations({
  roomType,
  budget = 0,
  preferredStyle = '',
  preferredColors = [],
  selectedCategories = [],
  analysisResult = {},
  limit = 9,
}) {
  const targetCategories =
    selectedCategories.length > 0
      ? selectedCategories
      : analysisResult.suggestedCategories || [];

  const query = { isAvailable: true, stock: { $gt: 0 } };
  if (budget > 0) {
    query.finalPrice = { $lte: Number(budget) };
  }

  let candidates = await Product.find(query).populate('category', 'name slug').lean();

  // If budget filter yields very few items, expand slightly by 15% and note it in explanation
  let budgetRelaxed = false;
  if (candidates.length === 0 && budget > 0) {
    budgetRelaxed = true;
    candidates = await Product.find({
      isAvailable: true,
      stock: { $gt: 0 },
      finalPrice: { $lte: Math.round(Number(budget) * 1.2) },
    })
      .populate('category', 'name slug')
      .lean();
  }

  const roomColors = (analysisResult.dominantColors || []).map((c) => c.name.toLowerCase());
  const prefColorList = preferredColors.map((c) => c.toLowerCase());
  const targetStyle = (preferredStyle || analysisResult.interiorStyle || '').toLowerCase();

  const scored = candidates.map((product) => {
    let score = 10;
    const reasons = [];

    // 1. Category match (highest weight)
    if (
      targetCategories.some(
        (cat) => cat.toLowerCase() === String(product.categoryName).toLowerCase()
      )
    ) {
      score += 40;
      reasons.push(`fits your selected ${product.categoryName} need`);
    }

    // 2. Room type match
    if (
      roomType &&
      (product.roomTypes || []).some((r) => r.toLowerCase() === roomType.toLowerCase())
    ) {
      score += 20;
      reasons.push(`designed for ${roomType} layouts`);
    }

    // 3. Style harmony
    if (
      targetStyle &&
      (String(product.style).toLowerCase().includes(targetStyle) ||
        targetStyle.includes(String(product.style).toLowerCase()))
    ) {
      score += 18;
      reasons.push(`matches your ${product.style} aesthetic`);
    }

    // 4. Color palette alignment
    const productColorNames = (product.colors || []).map((c) => c.name.toLowerCase());
    const matchedPrefColor = prefColorList.find((pc) =>
      productColorNames.some((pn) => pn.includes(pc) || pc.includes(pn))
    );
    const matchedRoomColor = roomColors.find((rc) =>
      productColorNames.some((pn) => pn.includes(rc.split(' ')[0]) || rc.includes(pn))
    );

    if (matchedPrefColor) {
      score += 15;
      reasons.push(`available in your preferred ${matchedPrefColor} tone`);
    } else if (matchedRoomColor) {
      score += 10;
      reasons.push(`complements your room's palette`);
    }

    // 5. Rating & budget fit
    score += (product.rating || 0) * 2;
    if (budget > 0 && product.finalPrice <= budget) {
      score += 8;
      if (budgetRelaxed) {
        reasons.push('within your budget');
      }
    } else if (budgetRelaxed) {
      reasons.push('slightly above target budget as a close alternative');
    }

    const reasonText =
      reasons.length > 0
        ? `Recommended because it ${reasons.slice(0, 3).join(', ')}.`
        : `Curated ${product.categoryName} in ${product.material} suited for ${roomType || 'your space'}.`;

    return {
      product,
      matchScore: Math.min(99, Math.round(score)),
      reason: reasonText,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore || b.product.rating - a.product.rating);

  return scored.slice(0, limit);
}
