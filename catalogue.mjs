import cfg from './instance.mjs';
import profile from './profile.mjs';
import {esc,money} from './components.mjs';
const main=document.querySelector('main');
document.documentElement.style.setProperty('--primary',cfg.accent);
document.documentElement.style.setProperty('--bg',profile.colors[0][0]);
main.innerHTML='<header class="dc-head">'+esc(cfg.logo)+' · '+esc(profile.labels[0])+'</header>'+
 '<section class="chat"><img src="'+esc(cfg.photo)+'" alt=""><h1>'+esc(cfg.name)+'</h1></section>'+
 (cfg.modules.includes('services')?cfg.services.map(s=>'<article class="card">'+esc(s.name)+' · '+money(s.price)+'</article>').join(''):'')+
 (cfg.modules.includes('contact')?'<a class="btn wide" href="'+esc(cfg.contact)+'">Связаться в Telegram</a>':'');
