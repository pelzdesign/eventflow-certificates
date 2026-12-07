import { demoConfigurationReady, getDemoSession, htmlResponse } from "../api/_shared.js";
import { nySiteOrganization, type NySiteEnv } from "../api/ny-site/_shared.js";

interface PagesContext { request: Request; env: NySiteEnv }

const PAGE = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Сертификаты — админка</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f4efe4;color:#1d211a;font:14px Arial,Helvetica,sans-serif}
header{background:#153329;color:#f4efe4}
.head{max-width:1180px;margin:0 auto;padding:18px 24px;display:flex;align-items:center;justify-content:space-between;gap:20px}
.brand{font:22px Georgia,serif;letter-spacing:.01em}.brand small{display:block;margin-top:4px;font:9px Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#c6a25c}
.logout{border:1px solid rgba(244,239,228,.3);background:transparent;color:#f4efe4;border-radius:999px;padding:9px 15px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}
main{max-width:1180px;margin:0 auto;padding:30px 24px 60px}
h1{font:400 36px Georgia,serif;margin:0 0 6px}h2{font:400 22px Georgia,serif;margin:0 0 16px}
.muted{color:#6d6a5f;font-size:12px}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:24px 0 30px}
.stat{padding:15px;background:#fffdf7;border:1px solid #d7cbb6}
.stat b{display:block;font:400 26px Georgia,serif}.stat span{display:block;margin-top:4px;color:#6d6a5f;font-size:10px;letter-spacing:.08em;text-transform:uppercase}
.panel{background:#fffdf7;border:1px solid #d7cbb6;padding:22px;margin-bottom:20px;overflow:auto}
table{width:100%;border-collapse:collapse;min-width:760px}
th{text-align:left;padding:0 10px 10px 0;color:#6d6a5f;font-size:9px;letter-spacing:.12em;text-transform:uppercase;border-bottom:1px solid #e3d8c3}
td{padding:12px 10px 12px 0;border-bottom:1px solid #eee4d3;vertical-align:top;font-size:12px}
td strong{display:block;font-size:13px;font-weight:600}
.badge{display:inline-block;padding:4px 8px;border-radius:999px;background:#ece4d4;color:#4a473f;font-size:9px;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.badge.awaiting{background:#fff0cf;color:#7a5721}.badge.issued,.badge.viewed,.badge.channel_clicked{background:#e8efe7;color:#38543d}.badge.activated{background:#dfe7ff;color:#283e7a}.badge.queued{background:#ece4d4}
button.action{border:0;background:#153329;color:#f4efe4;border-radius:4px;padding:8px 11px;font-size:10px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
button.action:disabled{opacity:.5;cursor:default}
a{color:#4f46e5}.link{display:inline-block;margin-top:5px;font-size:10px;word-break:break-all}
.note{margin:0 0 20px;padding:12px 14px;border:1px solid #d7cbb6;background:#f8f2e6;color:#6d6a5f;font-size:11px;line-height:1.5}
.empty{padding:26px;text-align:center;color:#6d6a5f}
@media(max-width:900px){.stats{grid-template-columns:repeat(3,1fr)}}
@media(max-width:560px){.head{align-items:flex-start}.stats{grid-template-columns:1fr 1fr}main{padding:22px 16px 40px}h1{font-size:30px}.panel{padding:16px}}
</style>
</head>
<body>
<header><div class="head"><div class="brand">ПельцДизайн <small>сертификаты · админка</small></div><button class="logout" id="logout" type="button">Выйти</button></div></header>
<main>
  <h1>Новогодние сертификаты</h1>
  <p class="muted">Заказы, выпуск, активация и очередь. Preview: оплата отмечается вручную.</p>
  <div class="stats" id="stats"></div>
  <p class="note">Оплата в этом Preview-режиме отмечается вручную кнопкой. В продакшене её заменит платёжный вебхук.</p>
  <section class="panel"><h2>Заказы</h2><div id="orders"><div class="empty">Загрузка…</div></div></section>
  <section class="panel"><h2>Проекты в очереди</h2><div id="projects"><div class="empty">Загрузка…</div></div></section>
  <section class="panel"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px"><h2 style="margin:0">Напоминания покупателю</h2><button class="action" id="run-reminders" type="button">Отправить готовые</button></div><div id="reminders"><div class="empty">Загрузка…</div></div></section>
  <section class="panel"><h2>Кейсы</h2><div id="cases"><div class="empty">Загрузка…</div></div></section>
</main>
<script>
const $=id=>document.getElementById(id);
const labels={awaiting_payment:'ждёт оплаты',paid:'оплачен',issued:'сертификат выпущен',cancelled:'отменён',refunded:'возврат',draft:'черновик',viewed:'просмотрен',channel_clicked:'выбран канал',activated:'активирован',expired:'истёк',replaced:'заменён',queued:'в очереди',brief:'бриф',in_progress:'в работе',delivered:'сдан',case_pending:'кейс на согласовании',case_published:'кейс опубликован',approved:'согласован',declined:'отклонён',published:'опубликован',pending_approval:'на согласовании',pending:'ожидает',sent:'отправлено',skipped:'пропущено',failed:'ошибка'};
const reminderLabels={buyer_day_3:'через 3 дня',buyer_day_10:'через 10 дней',buyer_day_30:'через 30 дней'};
const projects={visit:'Визитка',landing:'Лендинг',site:'Сайт',catalog:'Каталог + бот'};
function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function money(value){return new Intl.NumberFormat('ru-RU').format(Math.round(value/100))+' ₽'}
function date(value){return value?new Date(value).toLocaleDateString('ru-RU'):'—'}
function badge(status){return '<span class="badge '+esc(status)+'">'+esc(labels[status]||status)+'</span>'}
async function load(){
  try{
    const response=await fetch('/api/ny-site/admin/overview');
    if(response.status===401){location.assign('/login');return}
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Не удалось загрузить');
    renderStats(data.counts||{});
    renderOrders(data.orders||[]);
    renderProjects(data.projects||[]);
    renderReminders(data.reminders||[]);
    renderCases(data.cases||[]);
  }catch(error){
    $('orders').innerHTML='<div class="empty">'+esc(error.message)+'</div>';
    $('projects').innerHTML='';
  }
}
function renderStats(c){
  const items=[['Заказы',c.orders],['Ждут оплаты',c.awaitingPayment],['Выпущено',c.issued],['Активировано',c.activated],['Проекты',c.projects],['В очереди',c.queued],['Напоминания',c.remindersDue],['Кейсы',c.cases]];
  $('stats').innerHTML=items.map(([label,value])=>'<div class="stat"><b>'+Number(value||0)+'</b><span>'+esc(label)+'</span></div>').join('');
}
function renderOrders(rows){
  if(!rows.length){$('orders').innerHTML='<div class="empty">Заказов пока нет</div>';return}
  $('orders').innerHTML='<table><thead><tr><th>Дата</th><th>Покупатель</th><th>Получатель</th><th>Пакет</th><th>Сумма</th><th>Заказ</th><th>Сертификат</th><th></th></tr></thead><tbody>'+rows.map(order=>{
    const link=order.publicToken?location.origin+'/ny-site/gift/'+encodeURIComponent(order.publicToken):'';
    const pdf=order.publicToken?location.origin+'/api/ny-site/certificates/'+encodeURIComponent(order.publicToken)+'/pdf':'';
    return '<tr><td>'+date(order.createdAt)+'</td><td><strong>'+esc(order.buyerName)+'</strong>'+esc(order.buyerEmail)+'</td><td>'+esc(order.recipientName)+'</td><td>'+esc(projects[order.packageCode]||order.packageCode)+'<br><span class="muted">'+money(order.packageValueMinor)+'</span></td><td>'+money(order.amountMinor)+'</td><td>'+badge(order.status)+'</td><td>'+(order.certificateStatus?badge(order.certificateStatus):'—')+(order.certificateCode?'<br><span class="muted">'+esc(order.certificateCode)+'</span>':'')+(link?'<br><a class="link" href="'+esc(link)+'" target="_blank" rel="noopener">ссылка</a>':'')+(pdf?' · <a class="link" href="'+esc(pdf)+'" target="_blank" rel="noopener">PDF</a>':'')+'</td><td>'+(order.status==='awaiting_payment'?'<button class="action" data-pay="'+esc(order.id)+'">Оплата</button>':'')+((order.status==='paid'||order.status==='issued')&&order.certificateStatus!=='activated'?'<button class="action" data-refund="'+esc(order.id)+'">Возврат</button>':'')+'</td></tr>';
  }).join('')+'</tbody></table>';
  document.querySelectorAll('[data-pay]').forEach(button=>button.addEventListener('click',()=>markPaid(button.dataset.pay,button)));
  document.querySelectorAll('[data-refund]').forEach(button=>button.addEventListener('click',()=>refund(button.dataset.refund,button)));
}
function renderProjects(rows){
  if(!rows.length){$('projects').innerHTML='<div class="empty">Активированных проектов пока нет</div>';return}
  $('projects').innerHTML='<table><thead><tr><th>Сертификат</th><th>Получатель</th><th>Пакет</th><th>Тип</th><th>Материалы</th><th>Задача</th><th>Статус</th><th>Очередь</th><th>Окно</th><th></th></tr></thead><tbody>'+rows.map(project=>'<tr><td>'+esc(project.certificateCode)+'</td><td>'+esc(project.recipientName)+'</td><td>'+esc(projects[project.packageCode]||project.packageCode)+'</td><td>'+esc(project.projectType||'—')+'</td><td>'+esc(project.materialsStatus||'—')+'</td><td>'+esc(project.taskDescription||'—')+'</td><td>'+badge(project.status)+'</td><td>'+Number(project.queuePosition||0)+'</td><td>'+date(project.startWindowStart)+' — '+date(project.startWindowEnd)+'</td><td><button class="action" data-schedule="'+esc(project.id)+'">Планировать</button>'+(project.status==='delivered'?' <button class="action" data-case-project="'+esc(project.id)+'">Кейс</button>':'')+'</td></tr>').join('')+'</tbody></table>';
  document.querySelectorAll('[data-schedule]').forEach(button=>button.addEventListener('click',()=>schedule(button.dataset.schedule,button)));
  document.querySelectorAll('[data-case-project]').forEach(button=>button.addEventListener('click',()=>createCase(button.dataset.caseProject,button)));
}
}
function renderReminders(rows){
  if(!rows.length){$('reminders').innerHTML='<div class="empty">Напоминаний пока нет</div>';return}
  $('reminders').innerHTML='<table><thead><tr><th>Когда</th><th>Покупатель</th><th>Получатель</th><th>Тип</th><th>Статус</th><th>Сертификат</th></tr></thead><tbody>'+rows.map(reminder=>'<tr><td>'+date(reminder.scheduledAt)+'</td><td>'+esc(reminder.buyerName)+'<br><span class="muted">'+esc(reminder.buyerEmail)+'</span></td><td>'+esc(reminder.recipientName)+'</td><td>'+esc(reminderLabels[reminder.kind]||reminder.kind)+'</td><td>'+badge(reminder.status)+'</td><td>'+esc(reminder.certificateCode||'—')+'</td></tr>').join('')+'</tbody></table>';
}
function renderCases(rows){
  if(!rows.length){$('cases').innerHTML='<div class="empty">Кейсов пока нет. Создайте его из сданного проекта.</div>';return}
  $('cases').innerHTML='<table><thead><tr><th>Сертификат</th><th>Получатель</th><th>Тип</th><th>Статус</th><th>Заголовок</th><th></th></tr></thead><tbody>'+rows.map(item=>'<tr><td>'+esc(item.certificateCode)+'</td><td>'+esc(item.recipientName)+'</td><td>'+esc(item.type==='open'?'открытый':'анонимный')+'</td><td>'+badge(item.status)+'</td><td>'+esc(item.title||'—')+(item.publishedUrl?'<br><a class="link" href="'+esc(item.publishedUrl)+'" target="_blank" rel="noopener">открыть</a>':'')+'</td><td>'+(item.status==='draft'||item.status==='pending_approval'?'<button class="action" data-case-approve="'+esc(item.id)+'">Согласовать</button>':'')+(item.status==='approved'?'<button class="action" data-case-publish="'+esc(item.id)+'">Опубликовать</button>':'')+(item.status!=='published'&&item.status!=='declined'?' <button class="action" data-case-decline="'+esc(item.id)+'">Отклонить</button>':'')+'</td></tr>').join('')+'</tbody></table>';
  document.querySelectorAll('[data-case-approve]').forEach(button=>button.addEventListener('click',()=>updateCase(button.dataset.caseApprove,'approved',button)));
  document.querySelectorAll('[data-case-publish]').forEach(button=>button.addEventListener('click',()=>updateCase(button.dataset.casePublish,'published',button)));
  document.querySelectorAll('[data-case-decline]').forEach(button=>button.addEventListener('click',()=>updateCase(button.dataset.caseDecline,'declined',button)));
}
async function createCase(projectId,button){
  const title=prompt('Заголовок кейса'); if(title===null)return;
  const summary=prompt('Короткое описание'); if(summary===null)return;
  const type=prompt('Тип: open или anonymous','open'); if(type===null)return;
  const url=prompt('Ссылка на кейс, если уже есть',''); if(url===null)return;
  button.disabled=true;
  try{
    const response=await fetch('/api/ny-site/admin/cases',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({projectId,type:type==='anonymous'?'anonymous':'open',title:title||'Кейс',summary:summary||'',publishedUrl:url||undefined})});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error==='CASE_CONSENT_REQUIRED'?'Нет согласия на кейс или тип не совпадает.':'Не удалось создать кейс');
    await load();
  }catch(error){alert(error.message);button.disabled=false}
}
async function updateCase(id,status,button){
  let url;
  if(status==='published'){url=prompt('Ссылка на опубликованный кейс'); if(url===null)return;}
  button.disabled=true;
  try{
    const response=await fetch('/api/ny-site/admin/cases/'+encodeURIComponent(id),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({status,publishedUrl:url||undefined})});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Не удалось изменить кейс');
    await load();
  }catch(error){alert(error.message);button.disabled=false}
}
async function runReminders(){
  const button=$('run-reminders');
  button.disabled=true;
  try{
    const response=await fetch('/api/ny-site/admin/reminders/run',{method:'POST'});
    const data=await response.json();
    if(response.status===401){location.assign('/login');return}
    if(!response.ok)throw new Error(data.error==='EMAIL_NOT_CONFIGURED'?'Почтовый сервис не настроен: добавьте RESEND_API_KEY и NY_SITE_FROM_EMAIL.':'Не удалось отправить напоминания');
    alert('Отправлено: '+data.sent+', ошибок: '+data.failed);
    await load();
  }catch(error){alert(error.message)}finally{button.disabled=false}
}
async function markPaid(id,button){
  if(!confirm('Отметить оплату и выпустить сертификат?'))return;
  button.disabled=true;
  try{
    const response=await fetch('/api/ny-site/orders/'+encodeURIComponent(id)+'/mark-paid',{method:'POST'});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Не удалось отметить оплату');
    await load();
  }catch(error){alert(error.message);button.disabled=false}
}
async function refund(id,button){
  const reason=prompt('Причина возврата');
  if(reason===null)return;
  if(!reason.trim()){alert('Укажите причину');return}
  if(!confirm('Отметить возврат и отменить сертификат?'))return;
  button.disabled=true;
  try{
    const response=await fetch('/api/ny-site/admin/orders/'+encodeURIComponent(id)+'/refund',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reason:reason.trim()})});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error==='REFUND_NOT_ALLOWED'?'Возврат недоступен: сертификат уже активирован или заказ не оплачен.':'Не удалось оформить возврат');
    await load();
  }catch(error){alert(error.message);button.disabled=false}
}
async function schedule(id,button){
  const start=prompt('Начало окна, ГГГГ-ММ-ДД','2027-01-12');
  if(start===null)return;
  const end=prompt('Конец окна, ГГГГ-ММ-ДД','2027-01-31');
  if(end===null)return;
  const queue=prompt('Позиция в очереди','1');
  if(queue===null)return;
  const status=prompt('Статус: queued, brief, in_progress, delivered','brief');
  if(status===null)return;
  const startDate=start?new Date(start+'T00:00:00Z'):null;
  const endDate=end?new Date(end+'T23:59:59Z'):null;
  if((startDate&&Number.isNaN(startDate.getTime()))||(endDate&&Number.isNaN(endDate.getTime()))){alert('Неверная дата');return}
  const startIso=startDate?startDate.toISOString():null;
  const endIso=endDate?endDate.toISOString():null;
  button.disabled=true;
  try{
    const response=await fetch('/api/ny-site/admin/projects/'+encodeURIComponent(id)+'/schedule',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:status||undefined,queuePosition:queue?Number(queue):undefined,startWindowStart:startIso,startWindowEnd:endIso})});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Не удалось назначить окно');
    await load();
  }catch(error){alert(error.message);button.disabled=false}
}
$('run-reminders').addEventListener('click',runReminders);
$('logout').addEventListener('click',async()=>{await fetch('/api/auth/logout',{method:'POST'});location.assign('/login')});
load();
</script>
</body>
</html>`;

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const session = await getDemoSession(context.request, context.env);
  if (!demoConfigurationReady(context.env) || !session || !nySiteOrganization(context.env)) {
    return Response.redirect(new URL("/login?next=/admin/ny-site", context.request.url).toString(), 302);
  }
  return htmlResponse(PAGE);
}
