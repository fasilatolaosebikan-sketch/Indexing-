(() => {
'use strict';
const db = window.supabase.createClient(
  'https://trguwbxlrjbsjfkhsggf.supabase.co',
  'sb_publishable_xtGIiyp7z-rbZCrd5ObX8g_BUSCbFYM');
const $ = id => document.getElementById(id);
const msg = t => { $('approvalMessage').textContent = t; };

// Capture the return from Paystack, then clean the address bar.
const q = new URLSearchParams(location.search);
let returned = q.has('approval') ? q.get('reference') : null;
if(returned) history.replaceState(null,'',location.pathname);

async function call(body){
  const {data,error} = await db.functions.invoke('approval-pay',{body});
  if(!error) return data;
  const detail = await error.context?.json?.().catch(() => null);
  throw new Error(detail?.error || 'Request failed. Try again.');
}

async function refresh(session){
  msg(''); $('approvalBtn').disabled = false;
  $('approvalList').textContent = 'None yet.';
  if(!session) return;
  if(returned){
    try{ await call({reference:returned}); returned = null; }
    catch(e){ msg(e.message + ' If you were debited, do not pay again.'); }
  }
  const {data,error} = await db.from('approval_payments')
    .select('reference,matriculation_number,user_id,paid_at').order('paid_at',{ascending:false});
  if(error){ msg(error.message); return; }
  if(data.length) $('approvalList').textContent = data.map(p =>
    `${p.matriculation_number}: ₦5,000, ${p.reference}, ${new Date(p.paid_at).toLocaleString()}`).join('\n');
  const mine = data.find(p => p.user_id === session.user.id);
  if(mine){
    msg('Fee received (' + mine.reference + '). Awaiting administrator review.');
    $('approvalBtn').disabled = true;
  }
}
db.auth.onAuthStateChange((_e,session) => setTimeout(() => refresh(session), 0));

$('approvalBtn').onclick = async () => {
  const matric = $('matric').value.trim();
  if(!matric) return msg('Enter your matriculation number first.');
  $('approvalBtn').disabled = true;
  try{ location.href = (await call({matriculation_number:matric, origin:location.origin + location.pathname})).url; }
  catch(e){ msg(e.message); $('approvalBtn').disabled = false; }
};
})();
