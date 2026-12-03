const test=require('node:test'),assert=require('node:assert/strict');
process.env.TWELVELABS_API_KEY='unit-test-placeholder';
const handler=require('../api/deullim-actions.js');
const origin='https://scenesound-check-20261201.smit-2026-bm-0290.chatgpt.site';
async function call(method,body,source=origin){let code,data;const headers={};await handler({method,body,headers:{origin:source,'x-forwarded-for':'192.0.2.1'}},{setHeader(k,v){headers[k]=v;},status(n){code=n;return this;},json(d){data=d;},end(){}});return {code,data,headers};}
test('only the authorized Deullim origin can use the bridge',async()=>{assert.equal((await call('GET',null,'https://unrelated.example')).code,403);const r=await call('GET');assert.equal(r.code,200);assert.equal(r.headers['Access-Control-Allow-Origin'],origin);assert.ok(r.data.token);assert.ok(!JSON.stringify(r).includes('unit-test-placeholder'));});
test('forged permits and oversized or invalid clips never reach provider',async()=>{assert.equal((await call('POST',{token:'forged',action:'analyse'})).code,403);const {data}=await call('GET');assert.equal((await call('POST',{token:data.token,action:'analyse',duration:61,video:'AAAA'})).code,400);assert.equal((await call('POST',{token:data.token,action:'search',query:'a'.repeat(100)})).code,400);});
