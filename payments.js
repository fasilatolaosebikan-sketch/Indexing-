(() => {
'use strict';
// Public key only. The charge is started by paystack-init using the SECRET key stored in Supabase.
const PAYSTACK_PUBLIC_KEY = 'pk_live_79cbf48f5cd8daff065207332f8f3be8e6ed64ca';
const EXAM_DATE = 'Sunday, 20 June 2027';

const db = window.supabase.createClient(
  'https://trguwbxlrjbsjfkhsggf.supabase.co',
  'sb_publishable_xtGIiyp7z-rbZCrd5ObX8g_BUSCbFYM');
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

$('candidatePanel').querySelector('.card:nth-child(2) .notice').outerHTML = `
  <button type="button" id="payBtn">Pay ₦360,000 with Paystack</button>
  <p class="muted">Enter your matriculation number above first. Never transfer money to personal accounts.</p>
  <p id="payMessage" class="muted" role="status"></p>
  <div id="ticket"></div>`;

const list = document.createElement('div');
list.className = 'record';
$('adminPanel').querySelector('.card:last-child .muted').replaceWith(list);

async function showTicket(p){
  const {data} = await db.rpc('verify_candidate',{p_matriculation_number:p.matriculation_number});
  const c = (Array.isArray(data) ? data[0] : data) || {};
  $('ticket').innerHTML = `<div class="record">
    <strong>INDEXING ticket</strong><br>
    Ticket number: IDX-${esc(p.reference.slice(-10).toUpperCase())}<br>
    Name: ${esc(c.full_name)}<br>
    Matriculation number: ${esc(p.matriculation_number)}<br>
    Institution: ${esc(c.institution)}<br>
    Department: ${esc(c.department)}<br>
    Exam date: <strong>${EXAM_DATE}</strong><br>
    Amount paid: ₦360,000<br>
    Payment reference: ${esc(p.reference)}<br>
    <small>Issued by INDEXING, an independent portal, as proof of payment. It is not an official examination admission slip.</small>
  </div>
  <div class="row"><button type="button" id="printBtn">Print or save ticket</button></div>`;
  $('printBtn').onclick = () => {
    const w = window.open('','_blank');
    if(!w) return;
    w.document.write('<meta charset="utf-8"><title>Ticket</title><body style="font-family:Arial;line-height:2">' + $('ticket').firstElementChild.innerHTML);
    w.document.close();
    w.print();
  };
}

async function refresh(session){
  $('payMessage').textContent = list.textContent = '';
  $('ticket').innerHTML = '';
  $('payBtn').disabled = false;
  if(!session) return;
  const {data,error} = await db.from('payments')
    .select('reference,matriculation_number,user_id,paid_at')
    .order('paid_at',{ascending:false});
  if(error){ $('payMessage').textContent = list.textContent = error.message; return; }
  list.style.whiteSpace = 'pre-line';
  list.textContent = data.map(p =>
    `${p.matriculation_number}: ₦360,000, ${p.reference}, ${new Date(p.paid_at).toLocaleString()}`
  ).join('\n') || 'No payments yet.';
  const mine = data.find(p => p.user_id === session.user.id);
  if(mine){
    $('payMessage').textContent = 'Payment confirmed.';
    $('payBtn').disabled = true;
    await showTicket(mine);
  }else if(new URLSearchParams(location.search).has('reference')){
    $('payMessage').textContent = 'Confirming your payment. Reload this page shortly. If you were debited, do not pay again.';
  }
}
db.auth.onAuthStateChange((_e,session) => setTimeout(() => refresh(session), 0));

$('payBtn').onclick = async () => {
  const matric = $('matric').value.trim();
  if(!matric){ $('payMessage').textContent = 'Enter your matriculation number first.'; return; }
  $('payBtn').disabled = true;
  const {data,error} = await db.functions.invoke('paystack-init',{body:{matriculation_number:matric}});
  if(data?.url){ location.href = data.url; return; }
  const detail = await error?.context?.json?.().catch(() => null);
  $('payMessage').textContent = detail?.error || 'Could not start payment. Try again.';
  $('payBtn').disabled = false;
};
})();
