import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import { takeStock, StockUnavailable, returnStock } from '../lib/server/stock.mjs';
const url = process.env.TEST_DATABASE_URL;
test('Postgres row locks prevent overselling; cancellation restores stock', { skip: !url }, async () => {
  const pool = new pg.Pool({connectionString:url});
  const schema = 'treya_test_' + process.pid;
  const c = await pool.connect();
  try {
    await c.query(`create schema ${schema}; set search_path to ${schema}; create table products (slug text primary key, status text, data jsonb, version int default 0, updated_at timestamptz); create table orders (id text primary key, stock_taken boolean default false, stock_lines jsonb, inventory_review boolean default false);`);
    await c.query("insert into products values ('oil','live','{\"trackStock\":true,\"stock\":1}',0,now()); insert into orders(id) values ('one'),('two')");
    const place = async (id) => {
      const client = await pool.connect();
      try {
        await client.query(`begin; set local search_path to ${schema}`);
        await takeStock(client,{id,items:[{slug:'oil',qty:1}],test:false,stock_taken:false});
        await client.query('commit'); return id;
      } catch(e) {await client.query('rollback'); if(e instanceof StockUnavailable)return null;throw e;}
      finally{client.release();}
    };
    const winners=(await Promise.all([place('one'),place('two')])).filter(Boolean);
    assert.equal(winners.length,1);
    assert.equal((await c.query("select data->>'stock' as stock from products")).rows[0].stock,'0');
    await c.query('begin');
    await returnStock(c,{id:winners[0],items:[{slug:'oil',qty:1}],stock_taken:true});
    await c.query('commit');
    assert.equal((await c.query("select data->>'stock' as stock from products")).rows[0].stock,'1');
  } finally {
    await c.query('rollback').catch(()=>{});
    await c.query(`drop schema if exists ${schema} cascade`);
    c.release();await pool.end();
  }
});
