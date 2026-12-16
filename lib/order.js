// Orders by WhatsApp: until online payments are set up, the cart can open WhatsApp with
// the order already typed out, addressed to the shop's WhatsApp number. Nothing is paid
// or stored on the site; the shop confirms the order and payment in the chat.
export function whatsappOrderHref(settings, payments, lines, totals, coupon) {
  const wa = String(settings?.whatsapp || '').replace(/\D/g, '');
  if (!payments?.whatsappOrders || wa.length < 8 || !lines.length) return '';
  const rs = (n) => `₹ ${Number(n || 0).toLocaleString('en-IN')}`;
  const rows = lines.map((l) => `• ${l.qty} × ${l.product.short || l.product.name}${l.product.size ? ` (${l.product.size})` : ''}: ${rs(l.price * l.qty)}`);
  const text = [
    `Hi ${settings.brandName || 'there'}, I would like to order:`,
    ...rows,
    totals.discount > 0 && coupon?.code ? `Code ${coupon.code}: − ${rs(totals.discount)}` : null,
    `Total: ${rs(totals.total)}`,
    '',
    'Name:',
    'Delivery address with PIN code:',
  ].filter((x) => x !== null).join('\n');
  return `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
}
