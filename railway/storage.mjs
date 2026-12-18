import pg from 'pg';
import fs from 'node:fs/promises';
export const pool = new pg.Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:10000});
export function getDatabase(){return {pool};}
export function getStore(name){return {
 async get(key){const r=await pool.query('SELECT value FROM stmr_cache WHERE namespace=$1 AND key=$2',[name,key]);return r.rows[0]?.value ?? null;},
 async setJSON(key,value){await pool.query('INSERT INTO stmr_cache(namespace,key,value) VALUES($1,$2,$3) ON CONFLICT(namespace,key) DO UPDATE SET value=excluded.value,updated_at=now()',[name,key,JSON.stringify(value)]);}
};}
export async function initialize(){
 const c=await pool.connect();try{
 await c.query('BEGIN');await c.query("SELECT pg_advisory_xact_lock(7719281)");
 await c.query('CREATE TABLE IF NOT EXISTS stmr_migrations(name text primary key,applied_at timestamptz default now())');
 const name='20261217141645_create_paper_journal';
 if(!(await c.query('SELECT 1 FROM stmr_migrations WHERE name=$1',[name])).rowCount){
 const existing=await c.query("SELECT to_regclass('public.paper_trades') AS name");
 if(!existing.rows[0].name) await c.query(await fs.readFile(new URL('../netlify/database/migrations/'+name+'/migration.sql',import.meta.url),'utf8'));
 await c.query('INSERT INTO stmr_migrations(name) VALUES($1)',[name]);}
 await c.query('CREATE TABLE IF NOT EXISTS stmr_cache(namespace text NOT NULL,key text NOT NULL,value jsonb NOT NULL,updated_at timestamptz DEFAULT now(),PRIMARY KEY(namespace,key))');
 await c.query('COMMIT');
 }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}
