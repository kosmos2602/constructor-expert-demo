import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,day} from '../data.mjs';
import {clientHome,clientView} from '../views.mjs';
import {professions,specialistNames} from '../professions.mjs';

for (const profession of Object.keys(professions)) {
  test(profession + ': role, services, selected price, and demo-only copy', () => {
    const s = seed(profession);
    const service = s.services[0];
    const d = {service:service.id,title:service.title,date:day(1),actor:'client',minutes:service.minutes[0],price:service.prices[0],format:service.formats[0],name:s.profile.name,contact:s.profile.contact};
    const home = clientHome(s);
    assert.ok(home.includes('<h1>'+specialistNames[profession]+'</h1>'));
    assert.ok(home.includes('Все услуги'));
    assert.equal(home.includes('Первая встреча бесплатно'), profession === 'coach');
    if (profession === 'coach') {
      assert.match(home,/data-action="start" data-value="intro"[^>]*>Первая встреча бесплатно/);
      assert.match(home,/30 мин(ут)? · Онлайн · Без оплаты/);
      s.services[0].prices[0] = 100;
      assert.doesNotMatch(clientHome(s), /Первая встреча бесплатно/);
      s.services[0].prices[0] = 0;
    }
    const catalog = clientView('catalog',s,{},'');
    assert.match(catalog,/Посмотреть свободное время/);
    const slot = clientView('slot',s,d,'');
    assert.ok(slot.includes(service.title));
    assert.match(slot, new RegExp(String(d.price).replace(/(\d)(?=(\d{3})+$)/g,'$1\\s')+' ₽'));
    assert.ok(slot.includes(d.format));
    const intake = clientView('intake',s,d,'');
    assert.match(intake,/Свои данные вводить не нужно/);
    const success = clientView('success',s,d,s.bookings[0].id);
    assert.ok(success.indexOf('В мои встречи') < success.indexOf('Посмотреть запись у специалиста'));
  });
}
