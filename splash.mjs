export function season(cfg,now=Date.now()){
  const start=cfg.start?Date.parse(cfg.start):-Infinity;
  return cfg.seasonal && now>=start && now<Date.parse(cfg.end)?'seasonal':'personal';
}

export async function launch(config,load){
  const host=document.getElementById('launch');
  const app=host.nextElementSibling;
  const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  const forced=local && new URLSearchParams(location.search).get('splash');
  const preview=forced==='new-year-2027'||forced==='personal';
  const cfg=config.splash;
  if(cfg){
    const variant=preview?(forced==='personal'?'personal':'seasonal'):season(cfg);
    const src=cfg[variant]||cfg.personal;
    const art=host.querySelector('img');
    host.dataset.motion=String(cfg.animation!==false);
    host.style.setProperty('--launch-bg',cfg.background||'#002e22');
    host.style.setProperty('--launch-gold',cfg.glow||'#ffcf75');
    host.querySelector('strong').textContent=config.logo;
    host.querySelector('p').textContent=cfg.caption||config.name;
    if(src){
      art.alt=cfg.alt||config.name;
      art.onload=()=>host.classList.add('painted');
      art.onerror=()=>{art.hidden=true;host.classList.remove('painted')};
      art.src=src;
    }
  }
  app.inert=true;
  const status=host.querySelector('[role=status]');
  const button=host.querySelector('button');
  const timer=setTimeout(()=>failed(),30000);
  let stopped=false;
  function failed(){
    stopped=true;
    clearTimeout(timer);
    host.classList.add('failure');
    status.textContent='Не удалось открыть приложение. Проверь подключение и попробуй ещё раз.';
    button.textContent='Попробовать снова';
    button.hidden=false;
    button.onclick=()=>location.reload();
  }
  function finish(){
    app.inert=false;
    host.setAttribute('aria-hidden','true');
    host.inert=true;
    host.classList.add('leaving');
    host.ontransitionend=event=>{if(event.target===host)host.remove()};
    setTimeout(()=>host.remove(),420);
  }
  try{
    await load();
    clearTimeout(timer);
    if(stopped)return;
    if(preview&&cfg){
      button.hidden=false;
      button.onclick=finish;
      status.textContent='Предпросмотр';
    }else finish();
  }catch{failed()}
}
