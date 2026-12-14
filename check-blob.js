const before = process.env.BLOB_READ_WRITE_TOKEN;
require('dotenv').config({ override: true });
const { put } = require('@vercel/blob');

const t = process.env.BLOB_READ_WRITE_TOKEN || '';
console.log('Starts correctly:', t.startsWith('vercel_blob_rw_'));
console.log('Store ID:', t.split('_')[3]);
console.log('Length:', t.length);
if (before && before !== t) console.log('WARNING: Windows has a different old token set');

put('test/check.txt', 'hello', { access: 'public', token: t, addRandomSuffix: true })
  .then((b) => console.log('TOKEN WORKS:', b.url))
  .catch((e) => console.log('TOKEN FAILED:', e.message));