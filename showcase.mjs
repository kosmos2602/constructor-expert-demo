import {symbol} from './button-icons.mjs';
import {profiles,professionPalette} from './professions.mjs';
import {btn,esc,icon} from './components.mjs';
import {instance} from './instance.mjs';
import {greetings} from './greeting.mjs';

const mark='<span class="orbit">✦</span> DIGITAL COSMOS';
const theme=()=>btn(icon('sun'),'theme','icon-btn','','aria-label="Сменить тему"');
const head='<header class="dc-head">'+mark+theme()+'</header>';
const snow=Array.from({length:20},(_,i)=>'<i style="left:'+((i*37)%99)+'%;--y:'+((i*23)%100)+'%;animation-delay:-'+i*1.23+'s"></i>').join('');
export function ribbon(){
  if(!instance.holiday || Date.now()>=Date.parse('2027-01-16T00:00:00+03:00'))return '';
  const slides=[
    ['2027 год начинается<br>с пространства для роста','Время новых возможностей,<br>осознанных решений и больших перемен']
  ];
  if(instance.mode==='demo'&&instance.modules.includes('marketing')){
    slides.push(['Твоё приложение<br>прямо в мессенджере','Без лишних установок.<br>Всегда под рукой у твоих клиентов.'],
      ['Новогоднее предложение','Скидка 90% на разработку<br>твоего приложения']);
  }
  return '<aside class="winter" aria-label="Новогодние баннеры"><div class="flakes" aria-hidden="true">'+snow+'</div>'+
    slides.map(([title,copy],i)=>'<div class="banner-slide"'+(i?' hidden':'')+'><strong>'+title+
      '</strong><span aria-hidden="true">✦</span><small>'+copy+'</small></div>').join('')+
    (slides.length>1?'<button type="button" data-slide="-1" aria-label="Предыдущий баннер">'+icon('back')+'</button>'+
      '<button type="button" data-slide="1" aria-label="Следующий баннер">'+icon('arrow')+'</button>'+
      '<button type="button" data-slide="pause" aria-label="Пауза"></button>':'')+'</aside>';
}
export const welcome=()=>'<main class="dc">'+head+'<section class="dc-intro"><small>Интерактивное демо</small><h1>Примерь цифрового помощника на свой бизнес.</h1><p>Выбери свою профессию, изучи возможности приложения, посмотри на него глазами своего клиента и узнай, как можно автоматизировать именно твою работу.</p>'+btn('Выбрать профессию '+icon('arrow'),'directory','btn wide pick-cta')+'</section>'+choices()+ribbon()+'</main>';
export const glyph=p=>'<svg width="26" height="26" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+p.glyph+'"/></svg>';
export function directory(){
  return '<main class="dc">'+head+btn(icon('back')+' Назад','back','back')+'<h1>Выбери профессию</h1>'+choices()+'</main>';
}
function choices(){
  return '<div class="choices">'+Object.entries(profiles).map(([id,p])=>{
    const c=professionPalette(id,document.documentElement.dataset.theme==='dark');
    return btn(glyph(p)+'<span>'+esc(p.labels[0])+'<small>'+esc(p.labels[1])+'</small></span>'+icon('arrow'),'pick','choice',id,'style="--tone:'+c.primary+';--wash:'+c.sage+'"');
  }).join('')+'</div>';
}
export const switcher=expert=>btn(expert?symbol('eye')+'Глазами клиента':icon('back')+' Вернуться в кабинет эксперта','role','btn secondary wide preview');
const link=(text,url,action='outbound',style='secondary')=>'<a class="btn wide '+style+'" data-action="'+action+'" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+text+'</a>';
const share=()=>btn(symbol('gift')+'Поделиться с другом','go','btn secondary wide','referral-preview');
const contact=url=>link(symbol('chat')+'Связаться с разработчиком',url);
export function links(id,hint,lead,direct){
  const marketing=instance.modules.includes('marketing');
  return '<section class="dc-links">'+btn(symbol('switch')+'Поменять профессию','directory','btn quiet wide'+(hint?' profession-hint':''))+
    btn(symbol('settings')+'Настроить демо под себя','customize','btn secondary wide')+
    (instance.modules.includes('chat')?link(symbol('robot')+'Посмотреть чат-бота','https://t.me/aaexpert_bot?start='+id)+btn(symbol('chat')+'Пример переписки','go','btn secondary wide','chat-preview'):'')+'</section>'+
    (marketing?'<section class="dc-offer"><h2>Готов автоматизировать свой бизнес?</h2><p>Создам персонального цифрового помощника для твоего бизнеса</p>'+
      (lead?link(symbol('rocket')+'Хочу такое приложение',lead,'lead-contact','dc-primary'):'')+
      (direct?contact(direct):'')+share()+'</section>':'');
}
export function chatPreview(state,direct,sales){
  const messages=greetings(Date.now(),instance.holiday);
  const service=state.services[1]?.title||state.services[0]?.title||'Встреча';
  const p=profiles[state.settings.profession];
  return '<h1>Пример переписки</h1><p>Локальный просмотр. Сообщения не отправляются.</p><div class="chat"><img src="./assets/konstantin.jpg" alt="Константин Емельяненко">'+
    [...messages,'Привет! Твой специалист сегодня — '+p.labels[0].toLowerCase()+'.','Запись подтверждена. '+service+', завтра в 12:00.','До начала «'+service+'» остался час.','Перенесли «'+service+'» на пятницу, 15:00.','Материал для тебя. '+p.labels[3],'Что важно обсудить на встрече «'+service+'»?','Как прошла встреча «'+service+'»?'].map(m=>'<article class="card"><small>Пример</small>'+esc(m)+'</article>').join('')+
    btn(symbol('rocket')+'Открыть приложение','open-current','btn wide')+
    (instance.modules.includes('marketing')?(direct?contact(direct):'')+share()+
      (sales?link(symbol('robot')+'Бот разработчика',sales,'sales-contact'):''):'')+'</div>';
}
