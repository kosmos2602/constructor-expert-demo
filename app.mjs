import {symbol} from './button-icons.mjs';
import {instance} from './instance.mjs';
import {glyph, welcome, directory, ribbon, links, switcher, chatPreview} from './showcase.mjs?v=photos2';
import {config} from './config.mjs?v=lead-request';
import {day} from './data.mjs';
import {load,save,reset,book,interval,selectProfession} from './store.mjs';
import {icon,esc,btn,heading} from './components.mjs';
import {clientView,coachView,clientList,detail} from './views.mjs?v=photos2';
import {profiles,professions,professionPalette,contactTitle,developmentMaterials} from './professions.mjs';
import {contrasted,telegramSurface} from './practice-colors.mjs';

const app=document.querySelector('#app');
let professionHintPending=true;
const toast=document.querySelector('#toast');
let state=load(),role='client',route={page:'home',value:''},trail=[],draft={},calendar={mode:'Неделя',date:day()},timer;
const sdk=()=>window.Telegram?.WebApp;
const inviteBot='https://t.me/aaexpert_bot';
const activeReferrals=new URLSearchParams(location.search).get('referrals')==='on';
const inviteShare='https://t.me/share/url?'+new URLSearchParams({
  url:inviteBot,text:'Смотри, бесплатное демо приложения для экспертов. Можно выбрать профессию и попробовать записаться.'
});
const inviteProgram=inviteBot+'?start=invite';
function referralPreview(){
  return heading('Пригласи друга','Покажи знакомому эксперту, как работает приложение')+
    (activeReferrals?
      '<section class="card section detail"><h2>Твоя реферальная ссылка</h2><p>Проверь доступность личной ссылки в боте. Начисления и выплаты не включены.</p>'+
      '<a class="btn wide" data-action="invite-program" href="'+esc(inviteProgram)+'" target="_blank" rel="noopener noreferrer">' +symbol('gift')+'Получить реферальную ссылку</a></section>':'')+
    '<section class="card section detail"><h2>Поделиться бесплатным демо</h2><p>Отправь другу обычную ссылку. Она открывает демо, но не засчитывает рекомендацию.</p>'+
    '<a class="btn '+(activeReferrals?'secondary ':'')+'wide" data-action="invite-share" href="'+esc(inviteShare)+'" target="_blank" rel="noopener noreferrer">' +symbol('send')+'Поделиться в Telegram</a></section>';
}
const isCoach=()=>role==='coach';
const validDemo=config.demo===true && instance.mode==='demo';
const salesTelegram=/^https:\/\/t\.me\/[A-Za-z][A-Za-z0-9_]{3,31}$/.test(config.salesTelegram)
  ?config.salesTelegram:'';
const directTelegram=/^https:\/\/t\.me\/[A-Za-z][A-Za-z0-9_]{3,31}$/.test(config.requestTelegram)
  ?config.requestTelegram:'';
const leadTelegram=()=>salesTelegram?salesTelegram+'?start='+state.settings.profession:'';
function track(event){
  const endpoint=config.usageEndpoint;
  if(!validDemo||!endpoint?.startsWith('https://'))return;
  try{
    let visitor=localStorage.getItem('dc-visitor');
    if(!visitor){visitor=crypto.randomUUID();localStorage.setItem('dc-visitor',visitor);}
    const body=JSON.stringify({event,visitor,profession:state.settings.profession});
    fetch(endpoint,{method:'POST',body,credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
  }catch{/* Tracking must never prevent navigation. */}
}
function countProfession(profession) {
  track('profession');
  if(!Object.hasOwn(professions,profession)||!/^https:\/\//.test(config.professionEventEndpoint)) return;
  fetch(config.professionEventEndpoint,{method:'POST',body:profession,keepalive:true,credentials:'omit',
    referrerPolicy:'no-referrer'}).catch(()=>{});
}

const clientTabs=[['home','Главная','home'],['visits','Встречи','calendar'],['development','Развитие','leaf'],['profile','Профиль','user']];
const coachTabs=[['coach','Главная','home'],['calendar','Календарь','calendar'],['clients','Клиенты','people'],['more','Ещё','more']];
const bookingPages=new Set(['catalog','format','slot','intake','review','success']);
const clientPages=new Set([...clientTabs.map(t=>t[0]),...bookingPages,'privacy']);
const themeKeys=['auto','light','dark'];
function message(text){
  toast.textContent=text; clearTimeout(timer);
  timer=setTimeout(()=>toast.textContent='',3800);
}
function persist(){if(!save(state)) message('Браузер не сохранил изменения. Оставьте вкладку открытой.');}
function applyTheme(){
  const root=document.documentElement, theme=state.settings.theme;
  root.dataset.profession=state.settings.profession;
  root.dataset.theme=theme==='auto'?(sdk()?.initData?sdk().colorScheme:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')):theme;
  Object.entries(config.palette).forEach(([key,value])=>root.style.setProperty('--'+key,root.dataset.theme==='dark'&&key!=='telegram'?'':value));
  const dark=root.dataset.theme==='dark';
  const colors=professionPalette(state.settings.profession,dark);
  if(!dark)colors.primary=contrasted(state.settings.accent,'#ffffff',colors.primary);
  Object.entries(colors).forEach(([key,value])=>root.style.setProperty('--'+key,value));
  telegramSurface(root,sdk(),theme==='auto');
}
// Images live only in this tab, outside the persisted demo state.
const previews=new Map();
function photos(){
  const id=state.settings.profession;
  if(!previews.has(id))previews.set(id,{});
  return previews.get(id);
}
function removePhoto(role){
  const current=photos();
  if(current[role])URL.revokeObjectURL(current[role]);
  delete current[role];
}
app.addEventListener('change',async event=>{
  const input=event.target;
  const file=input.files?.[0], role=input.dataset.photo;
  if(!validDemo||!file||!role)return;
  input.value='';
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024)
    return message('Выберите JPG, PNG или WebP до 15 МБ.');
  const url=URL.createObjectURL(file);
  const image=new Image();
  image.src=url;
  input.disabled=true;
  try{
    await image.decode();
    if(!input.isConnected){URL.revokeObjectURL(url);return;}
    removePhoto(role);
    photos()[role]=url;
    refreshPhotos();
  }catch{
    URL.revokeObjectURL(url);
    message('Не удалось открыть фото. Выберите другой файл.');
  }finally{input.disabled=false;}
});
function refreshPhotos(){
  // Preserve unsaved fields when changing a portrait.
  const values=[...app.querySelectorAll('form input,form textarea,form select')].map(e=>[e.value,e.checked]);
  render();
  app.querySelectorAll('form input,form textarea,form select').forEach((e,i)=>{
    if(values[i])[e.value,e.checked]=values[i];
  });
}
let bannerTimer;
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function stopBanner(){clearInterval(bannerTimer);}
function startBanner(){
  const banner=app.querySelector('.winter');
  const toggle=banner?.querySelector('[data-slide="pause"]');
  if(!toggle)return;
  const slides=[...banner.querySelectorAll('.banner-slide')];
  let index=0, touch;
  function show(step){
    slides[index].hidden=true;
    index=(index+step+slides.length)%slides.length;
    slides[index].hidden=false;
    banner.dataset.index=index;
  }
  function playback(){
    stopBanner();
    toggle.textContent=paused?'▶':'Ⅱ';
    toggle.setAttribute('aria-label',paused?'Включить смену баннеров':'Приостановить смену баннеров');
    if(!paused)bannerTimer=setInterval(()=>{if(!document.hidden)show(1);},7000);
  }
  function manual(step){
    paused=true;
    show(step);
    playback();
  }
  banner.addEventListener('click',e=>{
    const command=e.target.closest('button')?.dataset.slide;
    if(command==='pause'){paused=!paused;playback();}
    else if(command)manual(Number(command));
  });
  banner.addEventListener('touchstart',e=>{touch=e.touches[0];},{passive:true});
  banner.addEventListener('touchend',e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    const dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))manual(dx<0?1:-1);
    touch=null;
  },{passive:true});
  playback();
}
function render(scroll=false){
  stopBanner();
  const offset=scroll?0:app.querySelector("main")?.scrollTop||0;
  applyTheme();
  if(route.page==='welcome'||route.page==='directory'){
    app.innerHTML=route.page==='welcome'?welcome():directory();
    startBanner();
    if(scroll)window.scrollTo(0,0);
    const backButton=sdk()?.BackButton;
    if(trail.length)backButton?.show();else backButton?.hide();
    return;
  }
  const tabs=isCoach()?coachTabs:clientTabs;
  const {page,value}=route;
  const active=tabs.some(x=>x[0]===page)?page:[...trail].reverse().find(r=>tabs.some(t=>t[0]===r.page))?.page;
  const title=esc(state.settings.brand||professions[state.settings.profession][0]);

  let body;
  if(!validDemo)body=heading('Требуется серверный вход','Рабочая авторизация будет подключена на следующем этапе');
  else if(page==='chat-preview')body=chatPreview(state,directTelegram,salesTelegram);
  else if(page==='referral-preview')body=referralPreview();
  else if(page==='meeting')body=detail(state.bookings.find(x=>x.id===value),isCoach(),state);
  else if(page==='material'){
    const m=state.materials.find(x=>x.id===value)||developmentMaterials(state.settings.profession).find(x=>x.id===value);
    body=m?heading(m.title)+'<article class="card material-text">'+m.body.split(/\n\s*\n/).map(p=>'<p>'+esc(p)+'</p>').join('')+'</article>':heading('Материал недоступен');
  } else if(page==='contact')body=heading(contactTitle(state.settings.profession))+'<p class="card">Демонстрационный контакт: '+esc(state.settings.contact)+'</p>';
  else if(clientPages.has(page))body=clientView(page,{...state,photos:photos()},draft,value);
  else body=coachView(page,{...state,photos:photos()},value,calendar);
  app.innerHTML='<div class="shell"><header class="topbar"><div class="brand" style="min-width:0"><span class="logo" style="flex:none">'+(validDemo&&photos()[role]?'<img alt="" src="'+esc(photos()[role])+'">':glyph(profiles[state.settings.profession]))+'</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+title+'</span></div><div class="tools">'+
    btn(icon('sun'),'theme','icon-btn','','aria-label="Сменить тему"')+btn('Профессии','directory','mode')+
    '</div></header><main tabindex="-1">'+(validDemo?'<span class="badge">Демо · тестовые данные</span>':'')+
    (trail.length?'<div>'+btn(icon('back')+'Назад','back','back')+'</div>':'')+
    (['home','coach','more'].includes(page)?switcher(isCoach()):'')+
    ribbon()+body+
    (['home','coach'].includes(page)?links(state.settings.profession,professionHintPending,leadTelegram(),directTelegram):'')+'</main>'+
    (validDemo?'<nav class="nav" aria-label="Основная навигация">'+tabs.map(([id,label,symbol])=>btn(icon(symbol)+esc(label),'root','',id,active===id?'aria-current="page"':'')).join('')+'</nav>':'')+'</div>';
  const back=sdk()?.BackButton;
  if(back){if(trail.length)back.show();else back.hide();}
  startBanner();
  app.querySelector('main').scrollTop=offset;
  if(scroll){window.scrollTo(0,0);app.querySelector('main').focus({preventScroll:true});}
}
function go(page,value=''){trail.push(route);route={page,value};history.pushState({smartCoach:true},'');render(true);}
function root(page){if(page==='home'&&!isCoach())track('client_home');trail=[];route={page,value:''};draft={};render(true);}
function back(){if(document.querySelector('dialog[open]')){document.querySelector('dialog').close();return;}if(trail.length){route=trail.pop();render(true);}}
function chooseService(id,actor='client',client='demo'){
  const s=state.services.find(x=>x.id===id),c=state.clients.find(x=>x.id===client);
  if(!s||!c){message('Услуга или клиент недоступны.');return;}
  draft={actor, client,name:actor==='client'?state.profile.name:c.name,contact:actor==='client'?state.profile.contact:c.contact,
    service:id,title:s.title,minutes:s.minutes[0],price:s.prices[0],buffer:s.buffer,format:s.formats[0],variant:0,date:day(),time:''};
  go(s.formats.length===1&&s.minutes.length===1?'slot':'format');
}
function dialog(title,text,onConfirm){
  const el=document.createElement('dialog');
  el.innerHTML='<h2>'+esc(title)+'</h2><p>'+esc(text)+'</p><div class="actions"><button class="btn quiet" autofocus>Назад</button><button class="btn danger">Подтвердить</button></div>';
  const [cancel,yes]=el.querySelectorAll('button');
  cancel.onclick=()=>el.close();yes.onclick=()=>{el.close();onConfirm();};
  el.addEventListener('close',()=>el.remove(),{once:true});
  document.body.append(el);el.showModal();
}
function downloadCalendar(x){
  const start=new Date(x.date+'T'+x.time+':00+03:00');
  const iso=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,'');
  const end=new Date(start.getTime()+x.minutes*60000);
  const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SmartCoach//Demo//RU','BEGIN:VEVENT','UID:'+x.id+'@example.test','DTSTAMP:'+iso(new Date()),'DTSTART:'+iso(start),'DTEND:'+iso(end),'SUMMARY:SmartCoach demo','END:VEVENT','END:VCALENDAR',''].join('\r\n');
  const url=URL.createObjectURL(new Blob([content],{type:'text/calendar'}));
  const a=document.createElement('a');a.href=url;a.download='smartcoach-demo.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const moveDay=(date,n)=>new Date(Date.parse(date+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
app.addEventListener('animationend',event=>{
  if(event.animationName==='profession-hint-wiggle'&&event.target.matches('button[data-action="directory"]')) {
    professionHintPending=false;
    event.target.classList.remove('profession-hint');
  }
});
app.addEventListener('click',event=>{
  const control=event.target.closest('[data-action]');
  if(!control||!validDemo)return;
  const {action,value}=control.dataset;
  const x=state.bookings.find(b=>b.id===value);
  if(action==='lead-contact')track('lead_click');
  if(action==='outbound')track(control.href===directTelegram?'direct':'demo_click');
  if(action==='invite-share')track('share');
  if(action==='invite-program')track('invite_request');
  if(action==='role'&&isCoach())track('preview');
  switch(action){
    case 'remove-photo':removePhoto(value);refreshPhotos();break;
    case 'open-current':root(isCoach()?'coach':'home');break;
    case 'directory':go('directory');break;
    case 'pick':{
      if(!Object.hasOwn(professions,value))return;
      const theme=state.settings.theme;
      state=selectProfession(value);
      state.settings.theme=theme;persist();countProfession(value);
      role='coach';calendar={mode:'Неделя',date:day()};root('coach');break;
    }
    case 'outbound':
      if(sdk()?.initData&&sdk().openTelegramLink){
        event.preventDefault();sdk().openTelegramLink(control.href);
      }
      break;
    case 'invite-program':
    case 'invite-share':
      if(sdk()?.initData&&typeof sdk().openTelegramLink==='function'){
        event.preventDefault();sdk().openTelegramLink(action==='invite-program'?inviteProgram:inviteShare);
      }
      break;
    case 'lead-contact':
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        try{
          const tg=sdk();
          if(tg?.initData && (!tg.isVersionAtLeast || tg.isVersionAtLeast('6.1')))
            tg.HapticFeedback?.impactOccurred?.('light');
        }catch{/* A missing native bridge must not prevent the link. */}
      }
      // Continue with the same Telegram link handler.

    case 'sales-contact':
      if(sdk()?.initData&&typeof sdk().openTelegramLink==='function'){
        event.preventDefault();sdk().openTelegramLink(action==='lead-contact'?leadTelegram():salesTelegram);
      }
      break;
    case 'theme':state.settings.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';persist();render();break;
    case 'role':role=isCoach()?'client':'coach';root(isCoach()?'coach':'home');break;
    case 'show-booking-in-calendar':
      if(x?.client==='demo'){
        role='coach';
        calendar={mode:'День',date:x.date};
        root('calendar');
      }
      break;
    case 'customize':professionHintPending=false;role='coach';root('customize');break;
    case 'root':root(value);break;
    case 'go':go(value);break;
    case 'back':back();break;
    case 'start':chooseService(value);break;
    case 'choose-format':draft.format=value;render();break;
    case 'variant':{
      const s=state.services.find(i=>i.id===draft.service),i=Number(value);
      Object.assign(draft,{variant:i,minutes:s.minutes[i],price:s.prices[i]});render();break;
    }
    case 'date':Object.assign(draft,{date:value,time:''});render();break;
    case 'time':draft.time=value;render();break;
    case 'after-slot':if(draft.time)go(draft.edit||draft.actor==='coach'?'review':'intake');break;
    case 'meeting':case 'material':case 'client':case 'service-edit':go(action,value);break;
    case 'contact':go('contact');break;
    case 'reschedule':
      if(x?.status==='confirmed'&&(isCoach()||x.client==='demo')){
        draft={...x,edit:x.id,actor:role,date:x.date<day()?day():x.date,time:'',contact:state.clients.find(c=>c.id===x.client)?.contact||''};go('slot');
      }break;
    case 'cancel':if(x?.status==='confirmed'&&(isCoach()||x.client==='demo'))dialog('Отменить тестовую встречу?','Время снова станет доступным.',()=>{
      x.status='cancelled';state.notices.unshift({text:'Отмена записи: '+x.name,id:x.id});persist();render();message('Встреча отменена.');
    });break;
    case 'ics':if(x?.client==='demo')downloadCalendar(x);break;
    case 'choose-calendar':calendar.mode=value;render();break;
    case 'calendar-day':calendar.date=value;if(calendar.mode==='Неделя')calendar.mode='День';render();break;
    case 'today':calendar.date=day();render();break;
    case 'move-calendar':{
      const n=Number(value);
      if(calendar.mode==='Месяц'){
        const dt=new Date(calendar.date+'T12:00:00Z');calendar.date=new Date(Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()+n,1)).toISOString().slice(0,10);
      }else calendar.date=moveDay(calendar.date,calendar.mode==='Неделя'?n*7:n);
      render();break;
    }
    case 'unblock':dialog('Снять блокировку?','Интервал снова доступен при отсутствии других встреч.',()=>{state.blocks=state.blocks.filter(b=>b.id!==value);persist();render();});break;
    case 'reset':dialog('Сбросить демоданные?','Все тестовые изменения в этом браузере будут удалены.',()=>{removePhoto('client');removePhoto('coach');state=reset();calendar={mode:'Неделя',date:day()};root(isCoach()?'coach':'home');message('Демоданные восстановлены.');});break;
  }
});
app.addEventListener('input',event=>{
  if(event.target.id==='clientSearch')document.querySelector('#clientList').innerHTML=clientList(state,event.target.value);
});
const minute=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
app.addEventListener('submit',event=>{
  const kind=event.target.dataset.form;
  if(!kind||!validDemo)return;
  event.preventDefault();
  const f=new FormData(event.target),get=k=>String(f.get(k)??'').trim(),on=k=>f.has(k);
  switch(kind){
    case 'intake':
      if(!get('name'))return message('Укажите тестовое имя.');
      Object.assign(draft,{name:get('name'),contact:get('contact')});go('review');return;
    case 'confirm':{
      if(!on('agree'))return message('Подтвердите локальное сохранение тестовых данных.');
      const {edit,actor,variant,id,...record}=draft;
      const booked=book(state,record,edit);
      if(!booked){draft.time='';go('slot');return message('Время занято. Выберите другой слот.');}
      // Контакты хранятся один раз, в операционной карточке.
      if(record.client==='demo'){
        state.profile.name=record.name;state.profile.contact=record.contact;
        Object.assign(state.clients.find(c=>c.id==='demo'),{name:record.name,contact:record.contact});
      }
      delete booked.contact;persist();
      if(edit||actor==='coach'){root(isCoach()?'calendar':'visits');go('meeting',booked.id);message(edit?'Встреча перенесена.':'Встреча добавлена.');}
      else{root('visits');go('success',booked.id);}
      return;
    }
    case 'profile':
      if(!get('name'))return message('Укажите тестовое имя.');
      Object.assign(state.profile,{name:get('name'),contact:get('contact'),zone:get('zone'),remind:on('remind')});
      Object.assign(state.clients.find(c=>c.id==='demo'),{name:get('name'),contact:get('contact')});break;
    case 'manual':chooseService(get('service'),'coach',get('client'));return;
    case 'block':{
      const date=get('date'),time=get('time'),end=get('end');
      if(date<day()||end<=time)return message('Проверьте дату и время окончания.');
      if(state.bookings.some(b=>{const [a,z]=interval(b);return b.date===date&&b.status==='confirmed'&&a<minute(end)&&minute(time)<z;}))return message('В интервале есть подтверждённая встреча.');
      if(state.blocks.some(b=>b.date===date&&b.time<end&&time<b.end))return message('Интервал пересекается с блокировкой.');
      state.blocks.push({id:crypto.randomUUID(),date,time,end});persist();calendar.date=date;root('calendar');message('Время заблокировано.');return;
    }
    case 'note':state.clients.find(c=>c.id===route.value).note=get('note');break;
    case 'service':{
      const nums=k=>get(k).split(',').map(x=>x.trim()||'NaN').map(Number);
      const minutes=nums('minutes'),prices=nums('prices'),buffer=Number(get('buffer'));
      if(!get('title')||!get('desc')||minutes.length!==prices.length||minutes.some(i=>!Number.isInteger(i)||i<15||i>360)||prices.some(i=>!Number.isInteger(i)||i<0||i>1000000)||!Number.isInteger(buffer)||buffer<0||buffer>180)return message('Проверьте длительность, цены и резерв.');
      const old=state.services.find(i=>i.id===route.value);
      const item={id:old?.id||crypto.randomUUID(),title:get('title'),desc:get('desc'),minutes,prices,buffer,formats:on('offline')&&old?.id!=='intro'?['Онлайн','Очно']:['Онлайн']};
      if(old?.id==='intro'&&(minutes.length!==1||minutes[0]!==30))return message('Ознакомительная встреча занимает 30 минут.');
      if(old)Object.assign(old,item);else state.services.push(item);
      persist();back();message('Услуга сохранена.');return;
    }
    case 'schedule':{
      const weekdays=Array.from({length:7},(_,i)=>i).filter(i=>on('weekday'+i));
      if(get('end')<=get('start')||!weekdays.length)return message('Укажите рабочие дни и корректные часы.');
      Object.assign(state.settings,{start:get('start'),end:get('end'),weekdays});break;
    }
    case 'material':
      if(!get('title')||!get('body'))return message('Заполните название и текст.');
      state.materials.push({id:crypto.randomUUID(),title:get('title'),body:get('body')});break;
    case 'notifications':Object.assign(state.settings,{remind:on('remind'),digest:on('digest')});break;
    case 'profession': {
      const profession=get('profession');
      if(!Object.hasOwn(professions,profession))return;
      state=selectProfession(profession);
      countProfession(profession);
      calendar={mode:'Неделя',date:day()};
      role='coach';
      root('coach');return;
    }
    case 'settings':
      if(!get('name')||!get('description')||!get('contact'))return message('Заполните все поля.');
      Object.assign(state.settings,{name:get('name').slice(0,80),description:get('description').slice(0,500),
        contact:get('contact').slice(0,120),brand:get('brand').slice(0,24),specialization:get('specialization').slice(0,50)});break;
    case 'appearance':if(themeKeys.includes(get('theme')))Object.assign(state.settings,{accent:get('accent'),theme:get('theme')});break;
    default:return;
  }
  persist();render();message('Изменения сохранены.');
});
window.addEventListener('popstate',back);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
function telegram(){
  const t=sdk();
  if(!t||telegram.done)return;
  telegram.done=true;
  // initDataUnsafe подходит только для приветствия и никогда не выдаёт права.
  const telegramUser=t.initData?t.initDataUnsafe?.user:null;
  if(telegramUser) document.documentElement.dataset.telegramContext='available';
  t.ready();if(t.initData)t.expand();
  t.onEvent('themeChanged',applyTheme);
  t.onEvent('viewportChanged',applyTheme);
  t.BackButton?.onClick(back);render();
}
const incoming=new URLSearchParams(location.search).get('profession')||sdk()?.initDataUnsafe?.start_param;
if(Object.hasOwn(professions,incoming))state=selectProfession(incoming);
role='coach';
route={page:Object.hasOwn(professions,incoming)?'coach':'welcome'};
track('visit');render();telegram();window.addEventListener('load',telegram); document.querySelector('script[src*=telegram-web-app]')?.addEventListener('load',telegram);

