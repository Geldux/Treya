// Stock operations use a caller-owned PostgreSQL transaction. Lock products in a stable
// order, validate every line before changing any, and never silently clamp stock to zero.
export class StockUnavailable extends Error {
  constructor() { super('STOCK_UNAVAILABLE'); }
}

const linesFor = (items) => {
  const lines = new Map();
  for (const l of items || []) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(l.slug) || !Number.isSafeInteger(l.qty) || l.qty <= 0) throw new StockUnavailable();
    lines.set(l.slug, (lines.get(l.slug) || 0) + l.qty);
  }
  return lines;
};

export async function takeStock(c, order) {
  if (order.test || order.stock_taken) return false;
  const lines = linesFor(order.items);
  if (!lines.size) throw new StockUnavailable();
  const { rows } = await c.query('select slug, status, data from products where slug = any($1) order by slug for update', [[...lines.keys()]]);
  if (rows.length !== lines.size || rows.some(({ slug, status, data }) => status !== 'live' || data.inStock === false || (data.trackStock && (!Number.isSafeInteger(data.stock) || data.stock < lines.get(slug))))) throw new StockUnavailable();
  let soldOut = false;
  const taken = [];
  for (const { slug, data } of rows) {
    if (!data.trackStock) continue;
    const qty = lines.get(slug);
    await c.query(`update products set data = jsonb_set(data, '{stock}', to_jsonb((data->>'stock')::int - $2::int)), version = version + 1, updated_at = now() where slug = $1`, [slug, qty]);
    taken.push({ slug, qty });
    if (data.stock === qty) soldOut = true;
  }
  await c.query('update orders set stock_taken = true, stock_lines = $2, inventory_review = false where id = $1', [order.id, JSON.stringify(taken)]);
  return soldOut;
}

export async function returnStock(c, order) {
  if (!order.stock_taken) return;
  const exact = Array.isArray(order.stock_lines);
  const lines = linesFor(exact ? order.stock_lines : order.items);
  // Lock in the same order as stock deduction. Legacy test orders that really took
  // stock can be restored by cancelling them in the admin; new test orders never take it.
  await c.query('select slug from products where slug = any($1) order by slug for update', [[...lines.keys()]]);
  for (const [slug, qty] of lines) await c.query(`update products set data = jsonb_set(data, '{stock}', to_jsonb(coalesce((data->>'stock')::int, 0) + $2::int)), version = version + 1, updated_at = now() where slug = $1 and ($3::boolean or coalesce((data->>'trackStock')::boolean, false))`, [slug, qty, exact]);
  await c.query('update orders set stock_taken = false, stock_lines = null where id = $1', [order.id]);
}
