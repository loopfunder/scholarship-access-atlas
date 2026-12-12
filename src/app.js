import {watchActivity} from './activity.js';

const statuses = new Map([
  ['direct','Direct application'], ['referral','Referral'],
  ['closed','Past or closed'], ['unclear','Unconfirmed'], ['unrelated','Outside scope']
]);

export function join(sponsors, reviews) {
  const accepted = new Map(reviews.filter(r=>statuses.has(r.outcome)).map(r=>[r.item_id,r]));
  return sponsors.map(s=>{
    const r = accepted.get(s.id);
    return {...s,review:r && s.ein === r.ein ? r : null};
  });
}

function words(str) {
  return str.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/(\d)-(\d)/g,'$1$2').split(/[^a-z0-9]+/).filter(Boolean);
}

export function search(rows, {q='',state='',status='',sample=''}={}) {
  const terms=words(q);
  return rows.filter(s=>{
    const r=s.review;
    if(state && s.mailing_state!==state || sample && s.sample!==sample) return false;
    if(status==='reviewed' && !r || status==='pending' && r) return false;
    if(statuses.has(status) && r?.outcome!==status) return false;
    const text=words([s.id,s.ein,s.name,s.mailing_city,s.mailing_state,r?.program,r?.service_area,r?.requirements].join(' ')).join(' ');
    return terms.every(t=>text.includes(t));
  });
}

export function publicURL(value) {
  try {
    const u=new URL(value);
    if(u.protocol==='https:' && !u.username && !u.password &&
      /^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname) && !/\.(localhost|local|internal)$/.test(u.hostname))
      return u.href;
  } catch { /* Treat malformed source links as missing. */ }
  return null;
}

const el=id=>document.getElementById(id);
function node(tag,text,cls) {
  const n=document.createElement(tag);
  if(text!=null) n.textContent=text;
  if(cls) n.className=cls;
  return n;
}
function link(label,href,cls) {
  const a=node('a',label,cls);
  a.href=href;
  a.rel='noopener noreferrer';
  return a;
}

function renderRow(s) {
  const r=s.review;
  const card=node('details');
  const summary=node('summary');
  const org=node('span',s.name,'org');
  if(r) org.append(node('small',r.program));
  summary.append(node('span',s.id.toUpperCase(),'code'),org,
    node('span',s.mailing_city+', '+s.mailing_state,'city'),
    node('span',r?statuses.get(r.outcome):'Awaiting review',r?'tag complete':'tag'));
  const content=node('div',null,'fields');
  const pair=(label,value)=>{
    const item=node('div');
    item.append(node('strong',label),node('p',value||'Check with sponsor'));
    content.append(item);
  };
  if(r){
    pair('Service area',r.service_area);
    pair('Requirements',r.requirements);
    pair('Timing',r.timing);
    pair('Award',r.amount);
    pair('Next step',r.next_step);
    pair('Checked',r.checked_on);
  } else {
    pair('Research question','Can a student apply directly, or does a school or another organization need to refer them?');
    pair('What to submit','Find the sponsor’s own instructions and explain who can apply, where, when and how. Document closed rounds too.');
  }
  pair('IRS record','EIN '+s.ein+' · '+(s.sample==='priority'?'Priority':'Random')+' sample');
  const period=String(s.period);
  const amount=Number(s.assistance_usd);
  pair('Historical individual assistance',s.assistance_usd!=null && Number.isFinite(amount)?
    amount.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})+' reported for the period ending '+period.slice(0,4)+'-'+period.slice(4)+'. Current award amounts require separate evidence.':'Unknown');
  const links=node('div',null,'links');
  if(publicURL(r?.evidence_url))links.append(link('Review evidence',r.evidence_url));
  if(publicURL(s.profile_url))links.append(link('Nonprofit filing',s.profile_url));
  if(!r) links.append(link('Find '+s.id.toUpperCase()+' on LoopFunder',el('contribute').href,'cta'));
  content.append(links);
  card.append(summary,content);
  return card;
}

async function load(file){
  const res=await fetch('./'+file+'.json',{credentials:'omit'});
  if(!res.ok) throw new Error(file);
  const data=await res.json();
  if(!Array.isArray(data)) throw new Error(file);
  return data;
}

export function linkedSlot(query,rows){
  const id=new URLSearchParams(query).get('id');
  return rows.some(s=>s.id===id)?id:'';
}

async function start(){
  const rows=join(...await Promise.all([load('sponsors'),load('reviews')]));
  for(const code of [...new Set(rows.map(x=>x.mailing_state))].sort()) el('state').add(new Option(code,code));
  for(const [value,label] of statuses) el('status').add(new Option(label,value));
  const reviewed=rows.filter(x=>x.review).length;
  el('progress').textContent=reviewed+' of '+rows.length+' sponsors reviewed';
  el('meter').max=rows.length||1;
  el('meter').value=reviewed;
  el('invite').textContent=reviewed?'Every review includes a source and a date. Check for changes before applying.':'Be the first to contribute. Accepted reviews will appear here with a source and a date.';
  function update(){
    const subset=search(rows,Object.fromEntries(new FormData(el('filters'))));
    el('count').textContent=subset.length+' sponsor'+(subset.length===1?'':'s');
    el('records').replaceChildren(...subset.map(renderRow));
    if(!subset.length) el('records').append(node('p',el('status').value==='reviewed'&&!reviewed?
      'Reviews will appear here as the project owner accepts them. Choose All reviews to browse the research queue.':
      'No sponsors match these filters. Clear the filters to see the full list.','empty'));
  }
  el('controls').disabled=false;
  el('filters').addEventListener('input',update);
  el('filters').addEventListener('submit',e=>e.preventDefault());
  el('filters').addEventListener('reset',()=>setTimeout(update,0));
  const slot=linkedSlot(location.search,rows);
  if(slot) el('filters').elements.namedItem('q').value=slot;
  update();
  if(slot){
    el('records').firstElementChild.open=true;
    el('filters').scrollIntoView();
  }

  const liveStatus=el('live-status');
  const activity=watchActivity({
    onUpdate({live}){
      liveStatus.textContent=live.size?'Active tasks on LoopFunder':'No active tasks reported right now.';
      el('live-constructions').replaceChildren(...[...live.keys()].map(id=>node('li',id.toUpperCase())));
    },
    onOffline(){ liveStatus.textContent='Activity unavailable. Check LoopFunder for task availability.'; }
  });
  el('activity').addEventListener('toggle',e=>activity.setLive(e.target.open));
}
if(typeof document!=='undefined') start().catch(()=>{
  el('progress').textContent='Unable to load the research files.';
  el('count').textContent='Try reloading this page or use the downloads below.';
});
