import {readFileSync} from 'node:fs';
const sponsors = new Map(JSON.parse(readFileSync(new URL('../../sponsors.json',import.meta.url))).map(s=>[s.id,s.ein]));
const fields='amount attested_original checked_on ein evidence_url item_id licence next_step outcome program requirements service_area timing'.split(' ');
export function validateReview(item, d) {
  if (!sponsors.has(item) || d.item_id!==item || sponsors.get(item)!==d.ein) return 'Use the assigned slot and nine-digit EIN';
  if (Object.keys(d).join(' ')!==fields.join(' ')) return 'Follow the exact field list in README.md';
  if (!['direct','referral','closed','unclear','unrelated'].includes(d.outcome)) return 'Unknown intake route';
  if (!/^\d{4}-\d\d-\d\d$/.test(d.checked_on) || isNaN(Date.parse(d.checked_on)) ||
      new Date(d.checked_on).toISOString().slice(0,10)!==d.checked_on || d.checked_on<'2026-12-12' ||
      d.checked_on>new Date().toISOString().slice(0,10)) return 'Invalid review date';
  for (const field of fields) {
    if (field==='attested_original') continue;
    const s=d[field];
    if (typeof s!=='string' || s.length>650 || !s.trim() || /[<>@\u0000-\u001f]/u.test(s)) return 'Invalid text in '+field;
    if (field!=='evidence_url' && /https?:|\b\d{3}-\d\d-\d{4}\b/i.test(s)) return 'Use evidence_url for links. Never include personal information';
  }
  if (d.requirements.trim().length<25 || d.next_step.trim().length<15) return 'Describe the rule and next action';
  try {
    const u=new URL(d.evidence_url);
    if(u.protocol!=='https:' || u.username || u.password || u.port ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) || /\.(?:local|localhost|internal|test|invalid)$/i.test(u.hostname)) throw Error();
  } catch {return 'Use a public HTTPS source';}
  return null;
}
