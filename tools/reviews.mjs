import {readFileSync,writeFileSync} from 'node:fs';
import {verifySubmission} from './desk-check/data-check.mjs';
const entries = JSON.parse(readFileSync('data/index.json')).items.filter(x=>x.built);
const rows=entries.map(x=>{
  const text=readFileSync('data/'+x.id+'/data.json','utf8');
  const v=verifySubmission({itemId:x.id,text});
  if(!v.accepted)throw Error(x.id+' '+v.reason);
  return JSON.parse(text);
});
writeFileSync('reviews.json',JSON.stringify(rows,null,2)+'\n');
