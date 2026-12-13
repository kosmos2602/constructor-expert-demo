import {symbol} from './button-icons.mjs';
import {config} from './config.mjs';
import {professions,contactTitle,developmentMaterials} from './professions.mjs';
import {day} from './data.mjs';
import {available} from './store.mjs';
import {icon,esc,money,dateLabel,btn,heading,row,status,when,meeting,section,field,check,form,withHelp} from './components.mjs';

const stack=items=>'<div class="stack">'+items.join('')+'</div>';
const empty=text=>'<p class="card">'+esc(text)+'</p>';
const list=(items,render,message)=>items.length?stack(items.map(render)):empty(message);
const tabs=(items,selected,action)=>'<div class="actions">'+items.map(item=>btn(esc(item),'choose-'+action,'btn quiet',item,'aria-pressed="'+(item===selected)+'"')).join('')+'</div>';
const future=x=>x.status==='confirmed' && x.date>=day();
const order=(a,b)=>(a.date+a.time).localeCompare(b.date+b.time);
const zoneNames={'Europe/Moscow':'Москва','Europe/Kaliningrad':'Калининград','Asia/Yekaterinburg':'Екатеринбург','Asia/Novosibirsk':'Новосибирск','UTC':'UTC'};
export function displayTime(date,time,zone='Europe/Moscow'){
  return new Intl.DateTimeFormat('ru-RU',{timeZone:zone,day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(new Date(date+'T'+time+':00+03:00'));
}
const displayPrice=s=>s.priceLabel??s.prices.map(money).join(' / ');
const bookingTimes=Array.from({length:48},(_,i)=>String(Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00'));
const bookingDates=()=>Array.from({length:14},(_,i)=>day(i));
const isUpcoming=(date,time,now)=>Date.parse(date+'T'+time+':00+03:00')>now;
function nearestTime(state,service,dates,now){
  for(const date of dates){
    for(const time of bookingTimes){
      if(!isUpcoming(date,time,now))continue;
      if(service.formats.some(format=>service.minutes.some(minutes=>
        available(state,{date,time,format,minutes,buffer:service.buffer})))){
        return 'Ближайшее время: '+displayTime(date,time,state.profile.zone);
      }
    }
  }
  return 'Нет свободного времени в ближайшие 14 дней';
}
function serviceCards(services,action,state){
  const dates=state?bookingDates():[];
  const now=Date.now();
  return stack(services.map(s=>{
    const summary=s.minutes.join(' / ')+' мин · '+displayPrice(s);
    return row(s.title,state?summary+'\n'+nearestTime(state,s,dates,now):summary,action,s.id,'clock');
  }));
}
function materialCard(material,profession){
  const cover=Object.hasOwn(professions,profession)&&profession!=='beauty'
    ? '<span class="material-cover material-cover-'+profession+'" aria-hidden="true"><img src="./assets/material-covers.png" alt=""></span>'
    : '<img src="./assets/forest.jpg" alt="">';
  return btn('<div><strong>'+esc(material.title)+'</strong><p>Читать материал</p></div>'+cover,
    'material','card material',material.id);
}

function photoPicker(s,role){
  const title=role==='coach'?'Фото специалиста':'Фото клиента';
  const src=s.photos?.[role];
  return '<section class="card photo-picker">'+
    (src?'<img alt="'+title+'" src="'+esc(src)+'">':icon('user'))+
    '<div><strong>'+title+'</strong><small>Только для примерки. Фото исчезнет при перезагрузке и не отправится на сервер.</small></div>'+
    '<label class="btn">'+(src?'Заменить фото':'Выбрать фото')+
    '<input type="file" data-photo="'+role+'" accept="image/jpeg,image/png,image/webp"></label>'+
    (src?btn('Убрать фото','remove-photo','btn quiet',role):'')+'</section>';
}
const portraitTiles = {
  expert: '0 0 627 627',
  psychologist: '627 0 627 627',
  lawyer: '0 627 627 627',
  trainer: '627 627 627 627',
};

export function clientHome(s){
  const next=s.bookings.filter(x=>x.client===(s.api?String(s.profile.id):'demo') && (s.api?x.status==='confirmed'&&Date.parse(x.start)>Date.now():future(x))).sort(order)[0];
  const profession=s.settings.profession;
  const isBeauty=!s.api&&profession==='beauty';
  const demoPortrait=!s.api&&s.photos?.coach
    ? '<div class="custom-portrait"><img src="'+esc(s.photos.coach)+'" alt="Фото специалиста"></div>'
    : isBeauty
    ? '<img src="./assets/beauty-portrait.jpg" alt="Портрет Софии Мироновой">'
    : !s.api&&Object.hasOwn(portraitTiles,profession)
    ? '<div class="expert-portrait"><svg role="img" aria-label="Портрет специалиста" viewBox="'+portraitTiles[profession]+'" preserveAspectRatio="xMidYMin slice"><image href="./assets/expert-portraits.png" width="1254" height="1254"/></svg></div>'
    : '';
  const intro=s.services.find(x=>x.id==='intro');
  const freeCoachIntro=!s.api&&profession==='coach'&&intro?.prices.length===1&&intro.prices[0]===0
    && !intro.priceLabel && intro.minutes.length===1&&intro.formats.length===1&&intro.formats[0]==='Онлайн';
  const mainAction=freeCoachIntro
    ? btn('Первая встреча бесплатно','start','btn hero-primary',intro.id)+
      '<p class="hero-meta">'+esc(intro.minutes[0])+' мин · Онлайн · Без оплаты</p>'+
      btn('Все услуги','go','btn hero-secondary','catalog')
    : btn(s.api?'Записаться на сессию':'Все услуги','go','btn hero-primary','catalog');
  const nameTag=s.api?'h2':'h1';
  const hero='<section class="hero"><div class="hero-copy"><p>'+esc(s.api?s.settings.specialization:s.settings.specialization||config.coach.role)+'</p><'+nameTag+'>'+esc(s.settings.name)+'</'+nameTag+'><p>'+esc(s.settings.description)+'</p>'+mainAction+'</div>'+
    (demoPortrait||(s.api&&!s.settings.photo?'<div class="portrait-fallback" aria-hidden="true"></div>':
      '<img class="portrait-fallback'+(!s.api&&profession==='coach'?' coach-portrait':'')+'" src="'+esc(s.api?s.settings.photo:config.coach.portrait)+'" alt="Портрет специалиста" referrerpolicy="no-referrer">'))+'</section>';
  const material=s.materials[0];
  return (s.api?heading('Здравствуйте, '+s.profile.name,'Кабинет клиента'):'')+'<div class="layout"><div>'+hero+section('Ваши встречи',next?meeting(next):empty('Ближайших встреч пока нет.'))+'</div><div>'+section(isBeauty?'Услуги':profession==='trainer'?'Тренировки':'Консультации',serviceCards(s.services,'start',s.api?undefined:s))+(material?section('Полезные материалы',materialCard(material,s.settings.profession)):'')+section(contactTitle(s.settings.profession),row('Открыть контакты',s.api?'Контакты из профиля':'Демонстрационный контакт','contact','','chat'))+'</div></div>';
}
export function clientView(page,s,d,payload){
  const selected=s.bookings.find(x=>x.id===payload);
  const svc=s.services.find(x=>x.id===d.service);
  switch(page){
    case 'catalog': return heading(s.settings.profession==='beauty'?'Услуги':s.settings.profession==='trainer'?'Тренировки':'Консультации',s.settings.profession==='beauty'?'Выберите услугу, чтобы посмотреть свободное время':'Выберите встречу, которая подходит вашему запросу')+stack(s.services.map(x=>'<article class="card detail"><h2>'+esc(x.title)+'</h2><p>'+esc(x.desc)+'</p><small class="service-format">'+esc(x.formats.join(' / '))+' · '+x.minutes.join(' / ')+' мин</small><strong class="service-price">'+esc(displayPrice(x))+'</strong>'+btn(x.formats.length===1&&x.minutes.length===1?'Посмотреть свободное время':'Выбрать формат и время','start','btn',x.id)+'</article>'));
    case 'format': return heading(svc.title,'Формат и длительность')+section('Формат',tabs(svc.formats,d.format,'format'))+section('Длительность','<div class="actions">'+svc.minutes.map((m,i)=>btn(m+' мин · '+esc(svc.priceLabel??money(svc.prices[i])),'variant','btn quiet',i,'aria-pressed="'+(d.variant===i)+'"')).join('')+'</div>')+btn('Выбрать дату','go','btn wide','slot');
    case 'slot': {
      const dates=bookingDates();
      const now=Date.now();
      const times=bookingTimes.filter(t=>isUpcoming(d.date,t,now)&&available(s,{...d,time:t},d.edit));
      const zone=d.actor==='coach'?'Europe/Moscow':s.profile.zone;
      return heading(d.edit?'Перенести встречу':'Дата и время','Время отображается в зоне «'+(zoneNames[zone]||zone)+'»')+
        '<div class="card slot-summary" aria-label="Выбранная услуга"><strong>'+esc(d.title)+'</strong><p>'+
        esc(d.minutes)+' мин · '+esc(d.format)+' · '+esc(money(d.price))+'</p></div>'+
        section('Выберите день','<div class="days">'+dates.map(dt=>btn(esc(dateLabel(dt,{weekday:'short',day:'numeric',month:'short'})),'date','btn quiet',dt,'aria-pressed="'+(d.date===dt)+'"')).join('')+'</div>')+
        section('Свободное время',times.length?'<div class="slots">'+times.map(t=>btn(esc(displayTime(d.date,t,zone).slice(-5)),'time','btn quiet',t,'aria-pressed="'+(d.time===t)+'"')).join('')+'</div>':empty('На эту дату свободных окон нет. Выберите другой день.'))+
        btn('Продолжить','after-slot','btn wide','',d.time?'':'disabled');
    }
    case 'intake': return heading('Данные для записи','Свои данные вводить не нужно. Можно оставить тестовые имя и почту.')+form('intake',field('Ваше имя','name',d.name)+field('Демонстрационный e-mail','contact',d.contact,'email'),'Проверить запись');
    case 'review': return heading(d.edit?'Проверка переноса':'Проверьте запись')+'<div class="card detail"><h2>'+esc(d.title)+'</h2><p>'+esc(displayTime(d.date,d.time,d.actor==='coach'?'Europe/Moscow':s.profile.zone))+' · '+esc(d.format)+'</p><p>'+d.minutes+' мин · '+money(d.price)+'</p><p>'+esc(d.name)+' · '+esc(d.contact)+'</p></div>'+
      form('confirm',check('Согласен сохранить тестовые данные в этом браузере','agree',false)+(d.edit?'<p>Старая запись сохранится, если новое время занято.</p>':'<p>Демонстрация. Реальная консультация и оплата не создаются.</p>'),d.edit?'Подтвердить перенос':'Подтвердить запись');
    case 'success': return heading('Запись подтверждена','Демонстрационная встреча добавлена в оба кабинета')+(selected?meeting(selected):'')+btn('В мои встречи','root','btn wide','visits')+(selected?btn('Посмотреть запись у специалиста','show-booking-in-calendar','btn secondary wide',selected.id):'');
    case 'visits': {
      const own=s.bookings.filter(x=>x.client==='demo');
      return heading('Мои встречи','Время в списке указано по Москве')+section('Предстоящие',list(own.filter(future).sort(order),x=>meeting(x),'Предстоящих встреч нет.'))+section('История',list(own.filter(x=>!future(x)).sort((a,b)=>order(b,a)),x=>row(x.title,when(x)+' · '+(status[x.status]||''),'meeting',x.id,'calendar'),'История пока пуста.'));
    }
    case 'development': return heading('Моё развитие')+
      '<div class="development-grid">'+developmentMaterials(s.settings.profession)
        .map(m=>materialCard(m,s.settings.profession)).join('')+'</div>'+
      (s.materials.some(m=>m.id!=='starter')?section('От специалиста',list(s.materials.filter(m=>m.id!=='starter'),m=>materialCard(m,s.settings.profession),'')):'');
    case 'profile': return heading('Профиль','Тестовые данные хранятся в этом браузере')+(s.api?'':photoPicker(s,'client'))+form('profile',field('Имя','name',s.profile.name)+field('Демонстрационный e-mail','contact',s.profile.contact,'email')+
      '<label>Часовой пояс<select name="zone">'+Object.entries(zoneNames).map(([i,n])=>'<option value="'+i+'" '+(s.profile.zone===i?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+check('Напоминания о встречах','remind',s.profile.remind))+
      section('Конфиденциальность',row('Ваши данные','Посмотреть, что сохраняется','go','privacy','user'));
    case 'privacy': return heading('Конфиденциальность')+empty('Данные используются только для демонстрации. Они сохраняются в localStorage этого браузера. Сброс очищает изменения и возвращает примеры; вводите только вымышленные данные.')+btn('Сбросить демоданные','reset','btn danger wide');
    default:return clientHome(s);
  }
}
const menu=[['services','Услуги и цены','tag'],['schedule','Рабочее расписание','calendar'],['materials','Полезные материалы','book'],['analytics','Аналитика','chart'],['notifications','Уведомления','bell'],['settings','Настройки','sliders'],['appearance','Оформление приложения','sun']];
const week=x=>x.date>=day()&&x.date<=day(6)&&x.status==='confirmed';
export const metrics=s=>'<div class="tiles">'+(s.api?[[s.metrics.today??0,'Встреч сегодня'],[s.metrics.next_7_days??0,'На 7 дней'],[s.metrics.clients??0,'Клиентов'],[money(s.metrics.planned_rub??0),'План на 7 дней']]:[[s.bookings.filter(x=>week(x)&&x.date===day()).length,'Встреч сегодня'],[s.bookings.filter(week).length,'На 7 дней'],[s.clients.length,'Клиентов'],[money(s.bookings.filter(week).reduce((n,x)=>n+x.price,0)),'План на 7 дней']]).map(([v,l],i)=>'<div class="metric">'+icon(['calendar','week','people','coins'][i])+'<b>'+v+'</b><small>'+l+'</small></div>').join('')+'</div>';
const monthOffset=(date,n)=>{const d=new Date(date+'T12:00:00Z');return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1)).toISOString().slice(0,10);};
const shift=(date,n)=>new Date(Date.parse(date+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
export function coachView(page,s,payload,calendar,priority=''){
  switch(page){
    case 'coach':return heading('Здравствуйте, '+s.settings.name.split(' ')[0],'Кабинет специалиста')+priority+metrics(s)+
      '<div class="layout"><div>'+section('Ближайшие встречи',list(s.bookings.filter(x=>s.api?x.status==='confirmed'&&Date.parse(x.start)>Date.now():future(x)).sort(order).slice(0,5),x=>meeting(x),'Предстоящих встреч нет.'))+'</div><div>'+section('Быстрые действия',stack([row('Добавить запись','Записать клиента вручную','go','manual','addDate'),row('Заблокировать время','Закрыть окно для записи','go','block','clock'),row('Уведомления',s.notices.length?'Последнее: '+s.notices[0].text:'Новых сообщений пока нет','go','notifications','bell')]))+'</div></div>';
    case 'calendar': {
      const {mode,date}=calendar; const period=mode==='День'?[date]:mode==='Неделя'?Array.from({length:7},(_,i)=>shift(date,i)):Array.from({length:Number(shift(monthOffset(date,1),-1).slice(-2))},(_,i)=>shift(monthOffset(date,0),i));
      const showing=s.bookings.filter(x=>mode==='Месяц'?x.date===date:period.includes(x.date)).sort(order);
      return heading('Календарь',s.api?'Расписание · '+s.profile.zone:'Расписание по Москве')+tabs(['День','Неделя','Месяц'],mode,'calendar')+'<div class="actions section">'+btn('‹','move-calendar','btn quiet',-1,'aria-label="Предыдущий период"')+btn('Сегодня','today','btn quiet')+btn('›','move-calendar','btn quiet',1,'aria-label="Следующий период"')+btn('Добавить','go','btn','manual')+btn('Блокировать','go','btn secondary','block')+'</div>'+
        section(mode==='Месяц'?dateLabel(date,{month:'long',year:'numeric'}):dateLabel(date),'<div class="'+(mode==='Месяц'?'month':'days')+'">'+period.map(d=>btn(esc(mode==='Месяц'?d.slice(-2):dateLabel(d,{day:'numeric',month:'short'})),'calendar-day','btn quiet',d,'aria-pressed="'+(d===date)+'"')).join('')+'</div>')+
        section('Встречи',list(showing,x=>row(x.name+' · '+x.title,when(x)+' · '+status[x.status],'meeting',x.id,'calendar'),'В этом периоде встреч нет.'))+
        section('Блокировки',list(s.blocks.filter(x=>mode==='Месяц'?x.date===date:period.includes(x.date)),x=>row(dateLabel(x.date)+' · '+x.time+'–'+x.end,'Снять блокировку','unblock',x.id,'clock'),'Нет блокировок.'));
    }
    case 'clients': return heading('Клиенты',s.api?'Клиенты практики':'Демонстрационная клиентская база')+'<label class="fields"><span>Поиск по имени</span><input id="clientSearch" type="search" placeholder="Имя клиента"></label><div id="clientList" class="section">'+clientList(s)+'</div>';
    case 'client':{
      const c=s.clients.find(x=>x.id===payload);
      const records=s.bookings.filter(x=>x.client===c.id).sort(order);
      return heading(c.name,'Карточка клиента · демо')+'<div class="card detail"><strong>Контакт</strong><p>'+esc(c.contact)+'</p><strong>Запрос</strong><p>'+esc(c.request||'Запрос не указан')+'</p></div>'+
        section('Заметка специалиста',form('note','<label>Только демонстрационный текст<textarea name="note" maxlength="300">'+esc(c.note)+'</textarea></label>'))+
        section('Предстоящие',list(records.filter(future),x=>meeting(x),'Нет предстоящих встреч.'))+section('История',list(records.filter(x=>!future(x)),x=>row(x.title,when(x)+' · '+status[x.status],'meeting',x.id,'calendar'),'История пуста.'));
    }
    case 'more':return heading('Ещё','Управление практикой')+stack(menu.map(([id,label,i])=>row(label,'','go',id,i)));
    case 'services':return heading('Услуги и цены','Цены и услуги демонстрационные')+serviceCards(s.services,'service-edit')+btn('Добавить услугу','service-edit','btn wide','');
    case 'service-edit':{
      const x=s.services.find(i=>i.id===payload);
      const f=x||{title:'',desc:'',minutes:[60],prices:[4500],buffer:0,formats:['Онлайн']};
      return heading(x?'Редактировать услугу':'Новая услуга')+form('service',field('Название','title',f.title)+field('Описание','desc',f.desc)+field('Длительность, мин (через запятую)','minutes',f.minutes.join(', '))+withHelp(field('Цены, ₽ (через запятую)','prices',f.prices.join(', ')),'Цены','Укажи по одной цене на каждый вариант длительности, в том же порядке. Например, 2500, 4000.')+withHelp(field('Резерв после, мин','buffer',f.buffer,'number'),'Резерв между встречами','Это пауза после встречи. Клиенты не смогут записаться на это время.')+check('Очный формат','offline',f.formats.includes('Очно')));
    }
    case 'schedule':return heading('Рабочее расписание','Часовой пояс расписания: Москва')+form('schedule',withHelp(field('Начало','start',s.settings.start,'time'),'Рабочие часы','Слоты для записи появляются внутри рабочих часов в отмеченные дни.')+field('Окончание','end',s.settings.end,'time')+['Вс','Пн','Вт','Ср','Чт','Пт','Сб'].map((label,i)=>check(label,'weekday'+i,s.settings.weekdays.includes(i))).join(''))+btn('Блокировка отдельной даты','go','btn secondary wide','block');
    case 'materials':return heading('Полезные материалы','Первый материал доступен на главной клиента')+list(s.materials,x=>materialCard(x,s.settings.profession),'Материалов пока нет.')+section('Добавить материал',form('material',field('Название','title')+'<label>Текст<textarea required name="body" maxlength="800"></textarea></label>','Добавить'));
    case 'analytics':return heading('Аналитика','Демонстрационные показатели')+metrics(s)+section('Состояния записей',empty('Подтверждено: '+s.bookings.filter(x=>x.status==='confirmed').length+' · Отменено: '+s.bookings.filter(x=>x.status==='cancelled').length+' · Проведено: '+s.bookings.filter(x=>x.status==='done').length));
    case 'notifications':return heading('Уведомления','Журнал показывает примеры, сообщения не отправляются')+form('notifications',check('Напоминания','remind',s.settings.remind)+check('Ежедневная сводка','digest',s.settings.digest))+
      section('События',list(s.notices,x=>row(x.text,'Демонстрационное событие','meeting',x.id,'bell'),'Новых событий пока нет. Создайте демонстрационную встречу.'));
    case 'customize':return heading('Настроить демо под себя','Изменения сохраняются в этом браузере. Для показа используйте вымышленные данные.')+
      form('profession',withHelp('<label>Профессия<select name="profession">'+Object.entries(professions)
        .map(([id,preset])=>'<option value="'+id+'"'+(id===s.settings.profession?' selected':'')+'>'+esc(preset[0])+'</option>')
        .join('')+'</select></label>','Выбор профессии','Профессия меняет услуги и оформление демо. Твои тестовые изменения сохраняются отдельно для каждой профессии.'),'Открыть демо профессии')+
      stack([
        row('Профиль и название','Имя, специализация, описание и контакт','go','settings','user'),
        row('Услуги и цены','Название, стоимость и длительность','go','services','tag'),
        row('Рабочие часы','Дни приёма, время и блокировки','go','schedule','calendar'),
        row('Внешний вид','Цвет и тема','go','appearance','sun'),
        row('Материалы','Добавить короткий текст для клиентов','go','materials','book')
      ])+btn(symbol('eye')+'Глазами клиента','role','btn wide')+
      btn('Сбросить демоданные','reset','btn danger wide');
    case 'settings':return heading('Настройки')+(s.api?'':photoPicker(s,'coach')+photoPicker(s,'client'))+form('settings',field('Имя специалиста','name',s.settings.name)+
      field('Название приложения','brand',s.settings.brand||config.name)+
      field('Специализация','specialization',s.settings.specialization||config.coach.role)+
      field('Описание','description',s.settings.description)+field('Контакт (демо)','contact',s.settings.contact))+
      section('Интеграции',row('Google Calendar','Подключение запланировано','go','integration','calendar'))+section('Демонстрация',btn('Сбросить демоданные','reset','btn danger'));
    case 'appearance':return heading('Оформление приложения')+form('appearance',field('Акцент светлой темы','accent',s.settings.accent,'color')+'<label>Тема<select name="theme">'+[['auto','Как в системе'],['light','Светлая'],['dark','Тёмная']].map(([i,l])=>'<option value="'+i+'" '+(s.settings.theme===i?'selected':'')+'>'+l+'</option>').join('')+'</select></label>');
    case 'integration':return heading('Google Calendar')+empty('В деморежиме расписание хранится локально. Подключение календаря появится после реализации серверной авторизации.');
    case 'manual':return heading('Добавить запись')+form('manual','<label>Клиент<select name="client">'+s.clients.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select></label><label>Услуга<select name="service">'+s.services.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.title)+'</option>').join('')+'</select></label>','Выбрать время');
    case 'block':return heading('Заблокировать время','Интервал станет недоступен для записи')+form('block',field('Дата','date',calendar.date,'date')+field('Начало','time','12:00','time')+field('Окончание','end','13:00','time'),'Заблокировать');
    default:return coachView('coach',s,payload,calendar);
  }
}
export const clientList=(s,q='')=>{
  const query=q.trim().toLowerCase();
  return list(s.clients.filter(c=>[c.name,...(s.api?[c.id,c.email,c.username,c.username?'@'+c.username:'']:[])]
    .some(value=>value?.toLowerCase().includes(query))),c=>row(c.name,c.contact,'client',c.id,'user'),'Совпадений нет.');
};
export function detail(x,isCoach,s){
  if(!x || (!isCoach && x.client!=='demo')) return heading('Встреча недоступна');
  return heading(x.title,status[x.status])+'<div class="card detail"><h3>'+esc(displayTime(x.date,x.time,isCoach?'Europe/Moscow':s.profile.zone))+' · '+esc(x.format)+'</h3><p>'+x.minutes+' мин · '+money(x.price)+'</p><p>'+esc(x.name)+'</p><p>'+esc(x.format==='Онлайн'?'Ссылка на встречу появится здесь в рабочей версии.':'Адрес (демо): переговорная, кабинет 2.')+'</p></div>'+
    (isCoach?section('Клиент',row(x.name,'Открыть карточку','client',x.client,'user')):'')+
    (future(x)?'<div class="actions section">'+btn('Перенести','reschedule','btn',x.id)+btn('Отменить встречу','cancel','btn danger',x.id)+(!isCoach?btn('Скачать в календарь','ics','btn secondary',x.id):'')+'</div>':!isCoach?btn('Записаться снова','start','btn wide',x.service):'');
}
