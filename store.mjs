import {seed,day} from './data.mjs';
import {professions,specialistNames,professionPalette} from './professions.mjs';
const selectionKey='constructor-expert-profession';
let selected='coach';
const key=()=> 'constructor-expert-demo-v1:'+selected;
export function selectProfession(id){
  if(!Object.hasOwn(professions,id))return load();
  selected=id;
  try{localStorage.setItem(selectionKey,id);}catch{}
  return load();
}
const slotMinute = time => { const [h,m]=time.split(':').map(Number); return h*60+m; };
export const interval = row => {
  const start=slotMinute(row.time), travel=row.format==='Очно'?30:0;
  return [start-travel,start+row.minutes+(row.buffer||0)+travel];
};
const intersects = (a,b) => a[0]<b[1] && b[0]<a[1];
// Контракт деморепозитория. В рабочей версии эти операции выполняет API.
export function available(state, row, ignore='') {
  if (!row.date || !row.time || row.date<day() || !state.settings.weekdays.includes(new Date(row.date+'T12:00:00Z').getUTCDay())) return false;
  const [a,b]=interval(row);
  if (a<slotMinute(state.settings.start) || b>slotMinute(state.settings.end)) return false;
  return !state.bookings.some(x=>x.id!==ignore && x.date===row.date && x.status==='confirmed' && intersects([a,b],interval(x)))
    && !state.blocks.some(x=>x.date===row.date && intersects([a,b],[slotMinute(x.time),slotMinute(x.end)]));
}
export function load() {
  try {
    const id=localStorage.getItem(selectionKey);
    if(Object.hasOwn(professions,id))selected=id;
    const raw=localStorage.getItem(key());
    if(!raw)return seed(selected);
    const saved=JSON.parse(raw);
    if(!saved.settings.portraitPresets){
      if(saved.settings.name===specialistNames.coach)saved.settings.name=specialistNames[selected];
      saved.settings.portraitPresets=true;
      save(saved);
    }
    if(!saved.settings.palettePresets){
      if(['#365d4c','#426651'].includes(saved.settings.accent?.toLowerCase())){
        saved.settings.accent=professionPalette(selected).primary;
      }
      saved.settings.palettePresets=true;
      save(saved);
    }
    return saved;
  }catch{return seed(selected);}
}
export function save(state) {
  try { localStorage.setItem(key(),JSON.stringify(state)); return true; } catch { return false; }
}
export function reset() { const state=seed(selected); save(state); return state; }
export function book(state, row, id='') {
  if (!available(state,row,id)) return false;
  const old=state.bookings.find(x=>x.id===id);
  if(id && (!old || old.status!=='confirmed')) return false;
  const record={...row,id:id||crypto.randomUUID(),status:'confirmed'};
  if(old) Object.assign(old,record); else state.bookings.push(record);
  state.notices.unshift({text:(old?'Перенос записи: ':'Новая запись: ')+record.name,id:record.id});
  save(state);
  return record;
}