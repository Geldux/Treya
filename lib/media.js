// An image value is either the name of a built-in photo (for example 'hero-wellness',
// served from /images/hero-wellness.webp) or the full https address of an uploaded one.
export function img(v) {
  if (!v) return '';
  if (v.startsWith('https://') || v.startsWith('/')) return v;
  return `/images/${v}.webp`;
}

export const BUILTIN_IMAGES = [
  'hero-wellness', 'hero-wellness-mobile', 'products-group', 'ingredients-board', 'hair-coach',
  'product-scalp-oil', 'product-scalp-oil-detail', 'product-hair-serum', 'product-hair-serum-detail',
  'product-shampoo', 'product-shampoo-detail', 'product-conditioner', 'product-conditioner-detail',
  'product-herb-capsules', 'product-herb-capsules-detail', 'product-herb-powder', 'product-herb-powder-detail',
  'cause-nutrition', 'cause-scalp', 'cause-gut', 'cause-stress-sleep', 'cause-genetics', 'cause-metabolism',
  'ingredient-rosemary', 'ingredient-root-sticks', 'ingredient-bark', 'ingredient-vine-stem', 'ingredient-blossom',
  'ingredient-sprouts', 'ingredient-leaf-branch', 'ingredient-roots', 'ingredient-oil-capsules',
  'story-1-before', 'story-1-after', 'story-2-before', 'story-2-after', 'story-3-before', 'story-3-after',
  'stage-1', 'stage-2', 'stage-3', 'stage-4', 'stage-5', 'stage-6', 'stage-7',
  'treya-logo', 'treya-logo-mark', 'treya-logo-mark-dark', 'treya-logo-light', 'treya-logo-full',
];
