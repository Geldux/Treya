import test from 'node:test';
import assert from 'node:assert/strict';
import { takeStock, returnStock, StockUnavailable } from '../lib/server/stock.mjs';
import { mediaFile, localMedia } from '../lib/media-path.mjs';
import { trustedIp } from '../lib/server/client-ip.mjs';

const order = { id: 'o', items: [{slug:'shampoo',qty:2},{slug:'oil',qty:1}], test:false, stock_taken:false };
const product = (slug, stock) => ({slug,status:'live',data:{trackStock:true,stock}});
const client = (rows) => {
  const calls = [];
  return { calls, query: async (sql, args) => { calls.push({sql,args}); return {rows:sql.startsWith('select slug') ? rows : []}; } };
};
test('test and previously stocked orders never deduct again', async () => {
  const c = client([]);
  assert.equal(await takeStock(c,{...order,test:true}),false);
  assert.equal(await takeStock(c,{...order,stock_taken:true}),false);
  assert.equal(c.calls.length,0);
});
test('validates all stock before making any writes', async () => {
  const c = client([product('oil',3),product('shampoo',1)]);
  await assert.rejects(takeStock(c,order),StockUnavailable);
  assert.equal(c.calls.length,1);
  assert.match(c.calls[0].sql,/order by slug for update/);
});
test('takes correct quantities and flags sold out', async () => {
  const c = client([product('oil',1),product('shampoo',3)]);
  assert.equal(await takeStock(c,order),true);
  assert.deepEqual(c.calls[1].args,['oil',1]);
  assert.deepEqual(c.calls[2].args,['shampoo',2]);
  assert.match(c.calls[3].sql,/stock_taken = true/);
});
test('returns stock only when previously deducted', async () => {
  const c = client([]);
  await returnStock(c,order);
  assert.equal(c.calls.length,0);
  await returnStock(c,{...order,stock_taken:true});
  assert.match(c.calls.at(-1).sql,/stock_taken = false/);
});
test('malformed, missing, hidden and negative stock are rejected', async () => {
  for (const rows of [[],[product('oil',10),{...product('shampoo',10),status:'hidden'}],[product('oil',-1),product('shampoo',10)]]) {
    const c=client(rows);
    await assert.rejects(takeStock(c,order),StockUnavailable);
    assert.equal(c.calls.length,1);
  }
  await assert.rejects(takeStock(client([]),{...order,items:[{slug:'oil',qty:-3}]}),StockUnavailable);
});
test('media files allow only generated WebP names', () => {
  const name='a'.repeat(32)+'.webp';
  assert.equal(mediaFile(name),true);
  assert.equal(localMedia('/media/'+name),true);
  for (const s of ['../secret','%2e%2e/secret',name+'?x',name+'.svg','/etc/passwd','https://example.com/'+name]) {
    assert.equal(mediaFile(s),false);assert.equal(localMedia(s),false);
  }
});
test('IP handling fails closed without a configured trusted ingress', () => {
  const h = new Headers({'x-forwarded-for':'8.8.8.8, 203.0.113.12','x-real-ip':'192.0.2.4'});
  assert.equal(trustedIp(h,{}),'unknown');
  assert.equal(trustedIp(h,{TREYA_TRUSTED_IP_HEADER:'x-forwarded-for',TREYA_TRUSTED_PROXY_HOPS:'1'}),'203.0.113.12');
  assert.equal(trustedIp(h,{TREYA_TRUSTED_IP_HEADER:'x-real-ip'}),'192.0.2.4');
  assert.equal(trustedIp(h,{TREYA_TRUSTED_IP_HEADER:'x-forwarded-for'}),'unknown');
  assert.equal(trustedIp(new Headers({'x-real-ip':'bad'}),{TREYA_TRUSTED_IP_HEADER:'x-real-ip'}),'unknown');
});
