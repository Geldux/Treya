// GST on an order. Works in paise so nothing is lost to rounding, and is used both by the
// server (the real total and the invoice) and the browser (to show the same numbers).
//
// tax settings: { enabled, pricesIncludeTax, defaultRate, shippingRate, state }
// lines: [{ slug, qty, price, gstRate }]  price in rupees, gstRate '' means the store default
// discount: rupees off, spread over the lines the code covers (discountSlugs, empty = all)

export const GST_RATES = ['0', '3', '5', '12', '18', '28', '40'];
export const RATE_OPTIONS = [['', 'Store default'], ...GST_RATES.map((r) => [r, `${r}%`])];

const num = (v, d) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 100 ? n : d; };
export const rateOf = (lineRate, tax) => (lineRate === '' || lineRate === undefined || lineRate === null ? num(tax?.defaultRate, 18) : num(lineRate, num(tax?.defaultRate, 18)));

// Splits a gross amount (paise) into taxable value and tax for one rate.
function split(grossPaise, rate, inclusive) {
  if (!rate) return { taxable: grossPaise, tax: 0 };
  if (inclusive) {
    const taxable = Math.round((grossPaise * 100) / (100 + rate));
    return { taxable, tax: grossPaise - taxable };
  }
  return { taxable: grossPaise, tax: Math.round((grossPaise * rate) / 100) };
}

export function orderTax({ lines, discount = 0, discountSlugs = [], shipping = 0, tax = {}, buyerState = '' }) {
  const enabled = Boolean(tax?.enabled);
  const inclusive = tax?.pricesIncludeTax !== false;
  const intra = Boolean(tax?.state) && tax.state === buyerState;
  const covered = (slug) => !discountSlugs?.length || discountSlugs.includes(slug);
  const base = lines.map((l) => l.price * l.qty * 100);
  const eligible = lines.reduce((s, l, i) => s + (covered(l.slug) ? base[i] : 0), 0);
  // Spread the discount over covered lines by value; the last covered line takes the remainder.
  let left = Math.round(discount * 100);
  const lastCovered = lines.map((l) => covered(l.slug)).lastIndexOf(true);
  const out = lines.map((l, i) => {
    let off = 0;
    if (left > 0 && covered(l.slug) && eligible > 0) {
      off = i === lastCovered ? left : Math.min(left, Math.round((Math.round(discount * 100) * base[i]) / eligible));
      left -= off;
    }
    const gross = base[i] - off;
    const rate = enabled ? rateOf(l.gstRate, tax) : 0;
    const s = split(gross, rate, inclusive);
    return { slug: l.slug, qty: l.qty, discount: off, rate, taxable: s.taxable, tax: s.tax, hsn: l.hsn || '' };
  });
  const shipRate = enabled ? num(tax?.shippingRate, 18) : 0;
  const ship = split(Math.round(shipping * 100), shipRate, inclusive);
  const taxTotal = out.reduce((s, l) => s + l.tax, 0) + ship.tax;
  const taxable = out.reduce((s, l) => s + l.taxable, 0) + ship.taxable;
  // What the customer pays, before rounding to whole rupees.
  const exact = inclusive ? (base.reduce((a, b) => a + b, 0) - Math.round(discount * 100) + Math.round(shipping * 100)) : taxable + taxTotal;
  const total = Math.round(exact / 100);
  const half = (p) => Math.floor(p / 2);
  return {
    enabled, inclusive, intra,
    lines: out,
    shipping: { rate: shipRate, taxable: ship.taxable, tax: ship.tax },
    taxable, taxTotal,
    cgst: enabled && intra ? half(taxTotal) : 0,
    sgst: enabled && intra ? taxTotal - half(taxTotal) : 0,
    igst: enabled && !intra ? taxTotal : 0,
    roundOff: total * 100 - exact,
    total,
  };
}

// Rupees in words, Indian style: "One Thousand Two Hundred Rupees and Fifty Paise Only".
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const two = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`);
const three = (n) => [n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred` : '', two(n % 100)].filter(Boolean).join(' ');
function words(n) {
  if (!n) return 'Zero';
  const parts = [];
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1e3); n %= 1e3;
  if (crore) parts.push(`${words(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (n) parts.push(three(n));
  return parts.join(' ');
}
export function amountInWords(paise) {
  const p = Math.max(0, Math.round(paise));
  const r = Math.floor(p / 100); const ps = p % 100;
  return `${words(r)} ${r === 1 ? 'Rupee' : 'Rupees'}${ps ? ` and ${two(ps)} Paise` : ''} Only`;
}

// Indian financial year label for a date, for example "26-27" for Dec 2026.
export function financialYear(date = new Date()) {
  const ist = new Date(new Date(date).getTime() + 330 * 60_000);
  const y = ist.getUTCFullYear(); const start = ist.getUTCMonth() >= 3 ? y : y - 1;
  return `${String(start % 100).padStart(2, '0')}-${String((start + 1) % 100).padStart(2, '0')}`;
}
