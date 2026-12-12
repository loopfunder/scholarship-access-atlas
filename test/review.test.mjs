import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifySubmission} from '../tools/desk-check/data-check.mjs';
const read=p=>JSON.parse(readFileSync(p));
const doc={amount:'Unknown',attested_original:true,checked_on:'2026-12-12',ein:'042296967',evidence_url:'https://scholarshipamerica.org/scholarship/dreamaward/',item_id:'s001',licence:'CC0-1.0',next_step:'Read sponsor requirements and check the current application window.',outcome:'direct',program:'Dream Award',requirements:'Students must meet the requirements of the current sponsor cycle.',service_area:'United States',timing:'Check sponsor dates for the new application period.'};
const passes=obj=>verifySubmission({itemId:'s001',text:JSON.stringify(obj)+'\n'}).accepted;
test('exactly 100 unique sponsors assigned to manual review, with no preaccepted claims',()=>{
 const rows=read('sponsors.json');assert.equal(rows.length,100);assert.equal(new Set(rows.map(x=>x.ein)).size,100);
 for(const r of rows){
 const task=read('desk/items/'+r.id+'.json');
 assert.ok(task.brief.includes(r.ein));assert.equal(task.check_kind,'creator');assert.equal(task.agree,1);assert.equal(task.slot_path,'data/'+r.id+'/data.json');
 }
});
test('sponsor, slot, evidence URL, status and original text are required',()=>{
 assert.ok(passes(doc));
 for(const change of [{ein:'000000000'},{item_id:'s002'},{checked_on:'2026-02-31'},{outcome:'eligible'},{attested_original:false},{evidence_url:'http://example.com'},{evidence_url:'https://localhost/'},{evidence_url:'https://127.0.0.1/'},{next_step:'Email student@example.com please.'},{requirements:'<script>alert(1)</script>'},{zextra:'private'}])assert.equal(passes({...doc,...change}),false,JSON.stringify(change));
});
test('the public build publishes the LoopFunder data catalog alongside reviews',()=>{
 const workflow=readFileSync('.github/workflows/main.yml','utf8');
 assert.match(workflow,/build-data-catalog\.mjs .*--out _site\/catalog\.json/);
 assert.match(read('tools/remix/project.json').harm_notice,/eligibility/);
});
test('spreadsheet exports treat a leading formula as text',async()=>{
 const {csvCell}=await import('../tools/remix/build-data-catalog.mjs');
 assert.equal(csvCell('  =1+1'),"'  =1+1");
 assert.equal(csvCell('  +3,000'),'"\'  +3,000"');
 assert.equal(csvCell(256),'256');
});
