const rgb=color=>/^#[0-9a-f]{6}$/i.test(color||'')?
  color.slice(1).match(/../g).map(v=>parseInt(v,16)/255):null;
function light(color){
  return rgb(color).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((total,v,i)=>total+v*[.2126,.7152,.0722][i],0);
}
export function contrasted(candidate,ink,fallback){
  if(!rgb(candidate))return fallback;
  const pair=[light(candidate),light(ink)].sort((a,b)=>b-a);
  return (pair[0]+.05)/(pair[1]+.05)>=4.5?candidate:fallback;
}

export function telegramSurface(root, app, automatic){
  const params=automatic&&app?.initData?app.themeParams:null;
  const bg=params?.secondary_bg_color;
  const paper=params?.bg_color;
  const dark=root.dataset.theme==='dark';
  const ink=dark?'#edf3ec':'#253c32';
  const muted=dark?'#b4c5ba':'#53665b';
  const usable=[bg,paper].every(color=>contrasted(color,ink,'')&&contrasted(color,muted,''));
  for(const [key,color] of Object.entries({bg,paper})){
    if(usable)root.style.setProperty('--telegram-'+key,color);
    else root.style.removeProperty('--telegram-'+key);
  }
  if(app?.initData&&app.viewportStableHeight)
    root.style.setProperty('--app-height',app.viewportStableHeight+'px');
}
