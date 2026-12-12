import test from 'node:test';
import assert from 'node:assert/strict';
import * as atlas from '../src/app.js';

const sponsors=[
  {id:'s001',name:'One & Only',ein:'012300001',mailing_city:'San José',mailing_state:'CA',sample:'priority',period:'202406',assistance_usd:'80000'},
  {id:'s002',name:'Main Street',ein:'123456789',mailing_city:'Katy',mailing_state:'TX',sample:'random',period:'202312',assistance_usd:301}
];
const review={item_id:'s001',ein:'012300001',outcome:'closed',program:'Chess camp',service_area:'Boise, Idaho',evidence_url:'https://example.org/camp'};
test('missing and mismatched reviews keep the original sponsor available for research',()=>{
  assert.equal(typeof atlas.join,'function');
  const rows=atlas.join(sponsors,[{...review,ein:'999999999'},{...review,item_id:'s002'}]);
  assert.deepEqual(rows.map(r=>r.review),[null,null]);
  assert.equal(atlas.join(sponsors,[review])[0].review.program,'Chess camp');
});
test('matching uses leading zero EINs and normalizes accents and punctuation',()=>{
  assert.equal(typeof atlas.search,'function');
  const rows=atlas.join(sponsors,[]);
  assert.equal(atlas.search(rows,{q:'01-2300001'})[0].id,'s001');
  assert.equal(atlas.search(rows,{q:'san JOSE'})[0].id,'s001');
  assert.equal(atlas.search(rows,{q:'xyz'}).length,0);
});
test('filters separate review outcomes, sample cohorts and mailing geography from the service area',()=>{
  assert.equal(typeof atlas.search,'function');
  const rows=atlas.join(sponsors,[review]);
  assert.equal(atlas.search(rows,{q:'boise',status:'reviewed',state:'CA'})[0].id,'s001');
  assert.equal(atlas.search(rows,{state:'ID'}).length,0);
  assert.equal(atlas.search(rows,{status:'pending',sample:'random'})[0].id,'s002');
  assert.equal(atlas.search(rows,{status:'direct'}).length,0);
  assert.equal(atlas.search(rows,{status:'closed'})[0].id,'s001');
});
test('external evidence rejects script, insecure and credentialed URLs',()=>{
  assert.equal(typeof atlas.publicURL,'function');
  assert.equal(atlas.publicURL('https://example.org/path'),'https://example.org/path');
  for(const url of ['javascript:foo','http://example.org','https://x@site.org','https://localhost','https://127.0.0.1','//site.org',null]) assert.equal(atlas.publicURL(url),null);
});
test('links from accepted pieces identify only their own assigned sponsor',()=>{
  assert.equal(atlas.linkedSlot('?id=s002',sponsors),'s002');
  assert.equal(atlas.linkedSlot('?id=s999',sponsors),'');
});
