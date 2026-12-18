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
  gstRate: p.gstRate ?? '', cod: p.cod || '', ...(maxFor(p) < 20 ? { max: maxFor(p) } : {}),
});

// Most of one product a customer can put in one order: the product's own limit, the stock
// left (for products that count stock) and never more than 20.
export function maxFor(p) {
  let m = 20;
  if (Number(p.maxPerOrder) >= 1) m = Math.min(m, Math.floor(Number(p.maxPerOrder)));
  if (p.trackStock) m = Math.min(m, Math.max(0, Number(p.stock) || 0));
  return m;
}
// Cash on delivery for a product: its own choice, or the store setting.
export const productCod = (p, payments) => (p?.cod === 'yes' ? true : p?.cod === 'no' ? false : codEnabled(payments));
// Return window for a product in days, 0 for no returns, null when nothing is set.
export function returnDaysFor(p, payments) {
  if (p?.returns === 'none') return 0;
  if (p?.returns === 'days' && Number(p.returnDays) >= 1) return Number(p.returnDays);
  return Number(payments?.returnDays) >= 1 ? Number(payments.returnDays) : null;
}

// Delivery charge from the admin settings: a flat fee, free once the cart (after any code
// discount) reaches the free delivery amount. Both are whole rupees; 0 or empty means none.
export function shippingFor(amount, settings = {}) {
  const fee = Math.max(0, Math.round(Number(settings.shippingFee) || 0));
  const freeAbove = Math.max(0, Math.round(Number(settings.freeShippingAbove) || 0));
  if (!fee || amount <= 0) return 0;
  if (freeAbove && amount >= freeAbove) return 0;
  return fee;
}

// ---- cash on delivery and the online payment discount ----
export const prepaidPercent = (payments) => Math.max(0, Math.min(50, Math.floor(Number(payments?.prepaidDiscount) || 0)));
export const onlineOpen = (payments, paymentsReady) => Boolean(paymentsReady) && payments?.onlinePayments !== false;
export const codEnabled = (payments) => Boolean(payments?.cod);
export function codCheck(payments, total, products = []) {
  if (!codEnabled(payments) && !products.some((p) => p?.cod === 'yes')) return { ok: false, reason: 'Cash on delivery is not available.' };
  const no = products.filter((p) => !productCod(p, payments));
  if (no.length) return { ok: false, reason: `Cash on delivery is not available for ${no.map((p) => p.short || p.name).join(', ')}.` };
  if (Number(payments?.codMaxOrder) && total > Number(payments.codMaxOrder)) return { ok: false, reason: `Cash on delivery is available on orders up to ₹ ${Number(payments.codMaxOrder).toLocaleString('en-IN')}.` };
  return { ok: true, reason: '' };
}
export const checkoutOpen = (payments, paymentsReady, products = []) => onlineOpen(payments, paymentsReady) || codEnabled(payments) || products.some((p) => p?.cod === 'yes');
// Paying online can take a percent off each item. Returns the lines at the price paid.
export function withPrepaid(lines, payments, method) {
  const p = method === 'online' ? prepaidPercent(payments) : 0;
  if (!p) return lines;
  return lines.map((l) => ({ ...l, listPrice: l.price, price: Math.round((l.price * (100 - p)) / 100) }));
}
export const prepaidSaving = (lines) => lines.reduce((s, l) => s + ((l.listPrice ?? l.price) - l.price) * l.qty, 0);
