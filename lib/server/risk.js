import { query } from './db';
import { logError } from '@/lib/server/log';

// First two digits of an Indian PIN code and the states that use them. Some prefixes are
// shared, so each lists every state it can belong to. Only a clear mismatch is flagged.
const PIN_STATES = [
  [['11'], ['Delhi']],
  [['12', '13'], ['Haryana', 'Punjab', 'Chandigarh']],
  [['14', '15', '16'], ['Punjab', 'Chandigarh', 'Haryana', 'Himachal Pradesh']],
  [['17'], ['Himachal Pradesh']],
  [['18', '19'], ['Jammu and Kashmir', 'Ladakh', 'Himachal Pradesh']],
  [['20', '21', '22', '23', '27', '28'], ['Uttar Pradesh', 'Uttarakhand']],
  [['24', '25', '26'], ['Uttar Pradesh', 'Uttarakhand']],
  [['30', '31', '32', '33', '34'], ['Rajasthan']],
  [['36', '37', '38', '39'], ['Gujarat', 'Dadra and Nagar Haveli and Daman and Diu']],
  [['40', '41', '42', '43', '44'], ['Maharashtra', 'Goa']],
  [['45', '46', '47', '48'], ['Madhya Pradesh', 'Chhattisgarh']],
  [['49'], ['Chhattisgarh', 'Madhya Pradesh']],
  [['50', '51', '52', '53'], ['Telangana', 'Andhra Pradesh', 'Puducherry']],
  [['56', '57', '58', '59'], ['Karnataka', 'Goa']],
  [['60', '61', '62', '63', '64'], ['Tamil Nadu', 'Puducherry']],
  [['67', '68', '69'], ['Kerala', 'Lakshadweep', 'Puducherry']],
  [['70', '71', '72', '73', '74'], ['West Bengal', 'Sikkim', 'Andaman and Nicobar Islands']],
  [['75', '76', '77'], ['Odisha']],
  [['78'], ['Assam', 'Meghalaya', 'Arunachal Pradesh', 'Nagaland']],
  [['79'], ['Arunachal Pradesh', 'Meghalaya', 'Manipur', 'Mizoram', 'Nagaland', 'Tripura', 'Assam']],
  [['80', '81', '82', '83', '84', '85'], ['Bihar', 'Jharkhand']],
];
const PIN_MAP = new Map(PIN_STATES.flatMap(([prefixes, states]) => prefixes.map((p) => [p, states])));

export function pinMatchesState(pincode, state) {
  const states = PIN_MAP.get(String(pincode).slice(0, 2));
  return !states || states.includes(state);
}

// Signs that a cash on delivery order may not be real or may be refused at the door,
// similar to the order risk notes Shopify shows. Nothing is blocked: the admin sees the
// reasons on the order and can call the buyer before shipping.
export async function codRisk(customer, ip, total) {
  const reasons = [];
  if (!pinMatchesState(customer.pincode, customer.state)) reasons.push(`PIN code ${customer.pincode} does not usually belong to ${customer.state}`);
  if (!/[a-z]{2,}/i.test(customer.name) || /(.)\1{3,}/i.test(customer.name)) reasons.push('Name looks incomplete');
  if (customer.address.replace(/\s+/g, ' ').length < 15) reasons.push('Very short address');
  try {
    const { rows } = await query(
      `select
         count(*) filter (where status = 'cod' and fulfilment = 'cancelled')::int as cancelled,
         count(*) filter (where status = 'cod' and fulfilment not in ('delivered', 'cancelled'))::int as open,
         count(*) filter (where status in ('paid', 'partially_refunded'))::int as good
       from orders where customer->>'phone' = $1 and test = false`, [customer.phone]);
    const h = rows[0] || {};
    if (h.cancelled > 0) reasons.push(`${h.cancelled === 1 ? 'An earlier cash order' : `${h.cancelled} earlier cash orders`} from this number ${h.cancelled === 1 ? 'was' : 'were'} cancelled`);
    if (h.open > 0) reasons.push(`This number has ${h.open === 1 ? 'another cash order' : `${h.open} other cash orders`} not delivered yet`);
    if (!h.good && !h.open && total >= 3000) reasons.push('Large first order from a new number');
    if (ip) {
      const r = await query("select count(*)::int as n from orders where ip = $1 and created_at > now() - interval '24 hours' and test = false", [ip]);
      if ((r.rows[0]?.n || 0) >= 3) reasons.push('Several orders from the same internet connection today');
    }
  } catch (e) {
    logError('risk check', e);
  }
  return reasons.slice(0, 6);
}
