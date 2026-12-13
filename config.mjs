// Настройки практики и бренда: демонстрационные данные, без секретов.
export const config = {
  name: 'КонструкторЭксперт', logo: '✳', demo: true,
  salesTelegram: 'https://t.me/Razrabotka_AIbot',
  requestTelegram: 'https://t.me/kosmos26',
  usageEndpoint: '', // Existing HTTPS collector only, disable until verified.
  professionEventEndpoint: '', // Set only after the private reports service is deployed.
  coach: { name: 'Анна Ветрова', portrait: './assets/portrait.jpg', role: 'Коуч по личному развитию', description: 'Помогаю разобраться в целях и выбрать следующий шаг в работе и жизни.', contact: 'coach@example.test' },
  palette: { bg:'#F2F5F3', primary:'#365D4C', sage:'#DDEBE3', ink:'#253C32', sand:'#EEE8DC', telegram:'#147BA9' },
  services: [
    { id:'intro', title:'Ознакомительная встреча', desc:'Познакомимся и обсудим ваш запрос.', minutes:[30], prices:[0], formats:['Онлайн'], buffer:0 },
    { id:'solo', title:'Индивидуальная сессия', desc:'Разберём ситуацию и наметим следующий шаг.', minutes:[60], prices:[4500], formats:['Онлайн','Очно'], buffer:30 },
    { id:'strategy', title:'Стратегическая сессия', desc:'Соберём план действий на ближайшие месяцы.', minutes:[120,180], prices:[9000,12500], formats:['Онлайн','Очно'], buffer:0 }
  ],
  modules: [['balance','Колесо жизненного баланса','Взглянуть на разные сферы жизни'],['journal','Личный дневник','Сохранять мысли и наблюдения'],['mood','Трекер настроения','Замечать изменения настроения'],['goals','Цели и привычки','Выбирать небольшие шаги'],['tasks','Домашние задания','Возвращаться к договорённостям'],['library','Библиотека материалов','Хранить практики и рекомендации'],['audio','Аудиопрактики','Слушать упражнения в своём темпе']]
};
