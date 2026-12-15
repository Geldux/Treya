import { offerLive } from '@/lib/pricing';
import { when, rupees } from './format';

export function offerState(o, now = Date.now()) {
  if (!o.active) return ['Off', ''];
  if (o.endsAt && new Date(o.endsAt).getTime() <= now) return ['Ended', ''];
  if (o.startsAt && new Date(o.startsAt).getTime() > now) return [`Starts ${when(o.startsAt)}`, 'warn'];
  return offerLive(o, now) ? ['Running now', 'ok'] : ['Off', ''];
}
export function offerSummary(o, products = []) {
  const amount = o.kind === 'percent' ? `${o.value}% off` : `${rupees(o.value)} off`;
  const names = o.productSlugs?.length ? o.productSlugs.map((s) => products.find((p) => p.slug === s)?.short || s).join(', ') : 'all products';
  const how = o.code ? `with code ${o.code}${o.minOrder ? ` on carts over ${rupees(o.minOrder)}` : ''}` : 'for everyone, shown in the price';
  return `${amount} ${names}, ${how}${o.endsAt ? `, until ${when(o.endsAt)}` : ''}.`;
}
