// Shared by the /api pages: reads public product data from Supabase.
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(process.cwd(), f), 'utf8');

const config = read('supabase-config.js');
const URL_ = /SUPABASE_URL = '([^']+)'/.exec(config)[1];
const KEY = /SUPABASE_ANON_KEY = '([^']+)'/.exec(config)[1]; // the public key the website already uses

async function get(query) {
    const res = await fetch(`${URL_}/rest/v1/${query}`, { headers: { apikey: KEY }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Supabase ${res.status}`);
    return res.json();
}

const FIELDS = 'id,name,category,price,image,images,stock,available';

async function allProducts(filter = '') {
    const out = [];
    for (let from = 0; ; from += 1000) {
        const page = await get(`products?select=${FIELDS}${filter}&order=created_at.desc,id&offset=${from}&limit=1000`);
        out.push(...page);
        if (page.length < 1000) return out;
    }
}

module.exports = { read, get, allProducts, FIELDS };
