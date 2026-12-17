// Offers. An offer without a code changes the shown price of the products it covers.
// An offer with a code gives a discount in the cart once the code is entered.
// All amounts are whole rupees.

export function offerLive(o, now = Date.now()) {
  if (!o || !o.active) return false;
  if (o.startsAt && new Date(o.startsAt).getTime() > now) return false;
  if (o.endsAt && new Date(o.endsAt).getTime() <= now) return false;
  return true;
}

const covers = (o, slug) => !o.productSlugs?.length || o.productSlugs.includes(slug);
const cut = (o, amount) => Math.min(amount, o.kind === 'percent' ? Math.round((amount * o.value) / 100) : o.value);

// Best automatic offer for one product. Returns { price, was, offer }.
export function priceFor(p, offers = [], now = Date.now()) {
  let best = null;
  for (const o of offers) {
    if (o.code || !offerLive(o, now) || !covers(o, p.slug)) continue;
    const d = cut(o, p.price);
    if (!best || d > best.d) best = { d, o };
  }
  const price = best ? Math.max(0, p.price - best.d) : p.price;
  const was = Math.max(p.mrp || 0, best ? p.price : 0);
  return { price, was: was > price ? was : 0, offer: best?.o || null };
}

export const percentOff = (price, was) => (was > price ? Math.round((1 - price / was) * 100) : 0);

// Cart totals with an optional coupon offer (already checked as valid by the server).
export function cartTotals(lines, coupon, now = Date.now()) {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  let discount = 0;
  let couponError = '';
  if (coupon) {
    if (!offerLive(coupon, now)) couponError = 'This code has ended.';
    else {
      const eligible = lines.filter((l) => covers(coupon, l.slug)).reduce((s, l) => s + l.price * l.qty, 0);
      if (!eligible) couponError = 'This code does not apply to the items in your cart.';
      else if (subtotal < (coupon.minOrder || 0)) couponError = `Add items worth ₹ ${(coupon.minOrder - subtotal).toLocaleString('en-IN')} more to use this code.`;
      else discount = cut(coupon, eligible);
    }
  }
  return { subtotal, discount, total: Math.max(0, subtotal - discount), couponError };
}

// Can this product be bought right now? Switched off, or counting stock and at zero, is no.
export const available = (p) => p.inStock !== false && !(p.trackStock && !(Number(p.stock) > 0));

// The few product details the shop cards, cart and menu need. Every page carries this
// list, so long texts (benefits, how to use, extra photos) stay on the product page.
export const cardProduct = (p) => ({
  slug: p.slug, name: p.name, short: p.short || '', size: p.size || '', price: p.price, mrp: p.mrp || null,
  inStock: available(p), badge: p.badge || '', images: (p.images || []).slice(0, 1),
  // The cart only needs a limit when fewer than 20 are left, so larger stock counts stay private.
  gstRate: p.gstRate ?? '', ...(p.trackStock && Number(p.stock) < 20 ? { max: Math.max(0, Number(p.stock) || 0) } : {}),
});

// Delivery charge from the admin settings: a flat fee, free once the cart (after any code
// discount) reaches the free delivery amount. Both are whole rupees; 0 or empty means none.
export function shippingFor(amount, settings = {}) {
  const fee = Math.max(0, Math.round(Number(settings.shippingFee) || 0));
  const freeAbove = Math.max(0, Math.round(Number(settings.freeShippingAbove) || 0));
  if (!fee || amount <= 0) return 0;
  if (freeAbove && amount >= freeAbove) return 0;
  return fee;
}
