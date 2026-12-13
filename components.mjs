// Компоненты получают данные как аргументы, пользовательский текст экранируется.
const calendar='M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2z M8 3v4m8-4v4M3 10h18';
const paths={
  home:'M2 11l10-8 10 8M4 10v10h6v-6h4v6h6V10',
  calendar,
  week:calendar+' M10 13h4l-3 5',
  addDate:calendar+' M12 13v5m-2.5-2.5h5',
  coins:'M2 12a5 2.5 0 1 0 10 0a5 2.5 0 1 0-10 0v7a5 2.5 0 0 0 10 0v-7M2 15.5a5 2.5 0 0 0 10 0 M10 5a6 2.5 0 1 0 12 0a6 2.5 0 1 0-12 0v3M22 5v11q0 2-7 2M22 9q0 2-7 2m7 2q0 2-7 2',
  chart:'M3 3v18h18M8 16v-4m5 4V6m5 10V9',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  tag:'M3 3h10l9 9-10 10-9-9zM8 7a1 1 0 1 0 0 2 1 1 0 1 0 0-2',
  leaf:'M20 4C10 4 5 8 5 15c0 3 3 5 6 4 7-1 9-8 9-15z M4 21l9-9',user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M4 21v-2c0-3 4-5 8-5s8 2 8 5v2',people:'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M2 21v-2c0-3 3-5 7-5s7 2 7 5v2 M17 4a3 3 0 0 1 0 6m1 4c3 0 4 2 4 5v2',more:'M5 12h.01M12 12h.01M19 12h.01',arrow:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2',clock:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20z M12 6v6l4 2',check:'M4 12l5 5L20 6',chat:'M4 5h16v12H9l-5 4z',bell:'M5 17h14l-2-3V9a5 5 0 1 0-10 0v5z M10 21h4',grid:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z'};
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+(paths[name]||paths.leaf)+'"/></svg>';
export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const money=value=>new Intl.NumberFormat('ru-RU').format(value)+' ₽';
export const dateLabel=(date,opts={day:'numeric',month:'long'})=>new Intl.DateTimeFormat('ru-RU',{...opts,timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
export const btn=(label, action, cls='btn', val='', extra='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" data-value="'+esc(val)+'" '+extra+'>'+label+'</button>';
export const heading=(title,sub='')=>'<div class="intro"><h1>'+esc(title)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>';
export const row=(title,desc,action,value='',symbol='arrow')=>btn('<span class="mark">'+icon(symbol)+'</span><span class="text"><strong>'+esc(title)+'</strong>'+(desc?'<small>'+esc(desc)+'</small>':'')+'</span>'+icon('arrow'),action,'card row',value);
export const status={pending:'Ожидает подтверждения',declined:'Отклонена',confirmed:'Подтверждена',cancelled:'Отменена',done:'Проведена'};
export const when=x=>dateLabel(x.date)+' в '+x.time+' · '+x.format;
export const meeting=(x,action='meeting')=>btn('<span class="mark">'+icon('calendar')+'</span><span class="text"><strong>'+esc(x.title)+'</strong><small>'+when(x)+'</small></span>'+icon('arrow'),action,'card meeting',x.id);
export const section=(title,body)=>'<section class="section"><div class="section-head"><h2>'+esc(title)+'</h2></div>'+body+'</section>';
export const field=(label,name,value='',type='text')=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" required maxlength="120"></label>';
export const check=(label,name,on)=>'<label class="check"><input name="'+name+'" type="checkbox" '+(on?'checked':'')+'>'+esc(label)+'</label>';
export const form=(action,body,label='Сохранить')=>'<form class="fields card" data-form="'+action+'">'+body+'<button class="btn" type="submit">'+esc(label)+'</button></form>';

export function withHelp(fieldMarkup,label,description){
  return '<div class="with-help">'+fieldMarkup+
    '<div class="field-help"><details><summary aria-label="'+esc('Подсказка: '+label)+'">?</summary></details>'+
    '<p class="field-help-text">'+esc(description)+'</p></div></div>';
}
