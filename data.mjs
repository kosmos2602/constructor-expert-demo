import {config} from './config.mjs';
import {professionFor,specialistNames,professionPalette} from './professions.mjs';
// Даты сдвигаются относительно первого запуска, чтобы демо было актуально.
export function day(offset = 0) {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + offset)).toISOString().slice(0,10);
}
export function seed(profession='coach') {
  const [specialization, individual, extended, material]=professionFor(profession);
  const isBeauty=profession==='beauty';
  const services=structuredClone(config.services);
  services[1].title=individual;
  services[2].title=extended;
  if(profession!=='coach'){
    services[1].desc='Обсудим ваш запрос и поработаем над ним на встрече.';
    services[2].desc='Выделим больше времени на подробную работу по вашему запросу.';
  }
  if(isBeauty){
    services[0]={id:'intro',title:'Коррекция и окрашивание бровей',desc:'Подберём форму и оттенок бровей.',minutes:[45],prices:[1500],formats:['Очно'],buffer:15};
    services[1]={id:'solo',title:individual,desc:'Маникюр и однотонное покрытие гель-лаком.',minutes:[90],prices:[2500],formats:['Очно'],buffer:15};
    services[2]={id:'strategy',title:extended,desc:'Ламинирование с окрашиванием ресниц.',minutes:[60],prices:[2200],formats:['Очно'],buffer:15};
  }
  const row = (id, client, name, date, time, service, status='confirmed') => ({
    id, client, name, date, time, service:service.id, title:service.title, minutes:service.minutes[0], price:service.prices[0], buffer:service.buffer, format:service.formats[0], status
  });
  return {
    profile:{name:'Мария', contact:'maria@example.test', zone:'Europe/Moscow', remind:true}, bookings:[
      row('m1','demo','Мария',day(1),'12:00',services[1]),
      row('m2','c2','Елена Соколова',day(),'11:00',services[0]),
      row('m3','c3','Дмитрий Орлов',day(2),'15:00',services[2]),
      row('m4','demo','Мария',day(-4),'13:00',services[0],'done')
    ],
    clients:[
      {id:'demo',name:'Мария',contact:'maria@example.test',request:'Уточнить цели на ближайший квартал',note:'На следующей встрече обсудить план из трёх шагов.'},
      {id:'c2',name:'Елена Соколова',contact:'elena@example.test',request:'Подготовиться к смене роли',note:'Начать с того, что важно в новой роли.'},
      {id:'c3',name:'Дмитрий Орлов',contact:'dmitry@example.test',request:'Расставить приоритеты',note:'Вернуться к списку задач.'}
    ],
    settings:{profession,specialization,portraitPresets:true,palettePresets:true,name:specialistNames[profession]||config.coach.name,description:isBeauty?'Я София, бьюти-мастер. Оформляю брови, делаю маникюр и ламинирование ресниц. Выберите услугу и свободное время прямо здесь.':profession==='coach'?config.coach.description:'Выберите услугу и удобное время.',contact:config.coach.contact,accent:professionPalette(profession).primary,theme:'auto',remind:true,digest:false,start:'09:00',end:'19:00',weekdays:[0,1,2,3,4,5,6]},
    services, blocks:[], notices:[],
    materials:[{id:'starter',title:material,body:isBeauty?'Сохраните пример формы бровей или цвета покрытия, который вам нравится. Если нужно снять старое покрытие, сообщите об этом мастеру заранее.':'Запишите один вопрос, который хотите обсудить. Вспомните недавнюю ситуацию, связанную с ним. Возьмите на встречу заметки, если вам удобно.'}]
  };
}
