(() => {
const $=s=>document.querySelector(s), main=$('#screen'), modal=$('dialog'), sheet=$('dialog section'), tg=window.Telegram?.WebApp;
const escape=v=>String(v??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=n=>Number(n).toLocaleString('ru-RU')+' 💰';
const icons={
 profile:'M20 21a8 8 0 0 0-16 0 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 market:'M3 9h18v4H3z M5 13v8h14v-8M12 9v12M12 9C-2 8 9-4 12 9c3-13 14-1 0 0',
 games:'M8 6h8q4 0 5 6l1 6q-1 4-5 0l-2-2H9l-2 2q-4 4-5 0l1-6q1-6 5-6M6 11h4M8 9v4M16 12h.1M18 10h.1',
 plans:'M2 6l5 5 5-8 5 8 5-5-3 13H5zM6 16h12',
 giveaways:'M3 9h18v4H3zM5 13v8h14v-8M12 9v12M7 9l-2-4h4l3 4 3-4h4l-2 4',
 admin:'M12 2l9 4v5q0 7-9 11-9-4-9-11V6zM8 11l3 3 5-5',
 rocket:'M8 15l-1-5Q12 2 22 2q0 10-8 15l-5-1zM7 10H4l-2 4h5M14 17v3l-4 2v-5M6 18l-3 3M16 8h.1',
 mines:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 6V3h4M19 2l-1 2 3 1M8 13l2-3',
 number:'M10 3L6 21M18 3l-4 18M4 9h17M3 15h17'
};
const icon=k=>'<svg class="icon" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
const planBenefits={
 premium:['Приглашения и награды за рефералов'],
 plus:['Значок G и подпись подписчика','3 передачи NFT в сутки','Закрепление NFT и фон профиля'],
 pro:['Описание и темы профиля','Бесплатное улучшение подарков'],
 pro_plus:['Просмотр коллекции по Telegram ID'],
 pituh:['Доступ к возможностям Gram Pro Plus']
};
const planKey=id=>String(id??'').toLowerCase().replace(/^gram[_ -]*/,'').replace(/[- ]/g,'_');
const rank=id=>['base','premium','plus','pro','pro_plus','pituh'].indexOf(planKey(id));
const can=(capability,minimum)=>state.subscription.capabilities?.[capability]??(rank(state.subscription.id)>=rank(minimum));
const themes={midnight:'radial-gradient(ellipse at 50% 14%,#37455b,#141927 65%,#070a10 85%)',amethyst:'radial-gradient(ellipse at 50% 14%,#7251b4,#30194b 57%,#08040c 82%)',
 ocean:'radial-gradient(ellipse at 50% 14%,#157282,#102f4c 57%,#04080d 82%)',emerald:'radial-gradient(ellipse at 50% 14%,#388070,#103936 57%,#061110 82%)',
 sunset:'radial-gradient(ellipse at 50% 14%,#b55c47,#3d203a 57%,#0d0609 82%)'};
const themeNames={midnight:'Полночь',amethyst:'Аметист',ocean:'Глубина',emerald:'Изумруд',sunset:'Закат'};
let state,gifts=[],page='profile',cleanup,toastTimer,busy=false;
const gift=id=>gifts.find(g=>g.id===id);
function notify(msg){clearTimeout(toastTimer);const el=$('#notice');(modal.open?modal:document.body).append(el);el.textContent=msg;toastTimer=setTimeout(()=>el.textContent='',3000)}
modal.onclose=()=>document.body.append($('#notice'));
$('.close').onclick=()=>modal.close();
window.api=window.frameDemoApi;
function wallet(){$('#wallet').textContent=money(state.balance)}
window.refreshBalance=async()=>{state=await api('/api/state');wallet()};
const lightning='<svg class="bolt" viewBox="0 0 360 200" preserveAspectRatio="none"><g fill="none" stroke="#d7c2ff" stroke-width="1.4"><path d="M93 -5L109 17 96 19 124 48 102 40 133 81 115 76 154 126M287 -3L241 39 258 35 218 80 239 68 204 116"/><path stroke-width=".65" d="M112 36L76 53 84 54 50 93 60 86 15 151M244 56L300 76 284 78 338 114M77 54L44 51 23 64M272 66L296 107 284 100 311 148M111 52L94 99 99 96 90 125"/></g></svg>';
function art(g,o={}){
 const m=g.models.find(x=>x.name===(o.model?.name||o.model)),bg=o.background||'';
 let hue=0;for(const c of bg)hue=(hue*31+c.charCodeAt(0))%360;
 return '<div class="art '+(m?'nft '+(['Чёрный опал','Ледяная корона','Сверхновая'].includes(bg)?'ultra':''):'')+'" '+(bg?'style="--light:hsl('+hue+' 75% 64%);--dark:hsl('+((hue+34)%360)+' 64% 24%)"':'')+'><img loading="lazy" referrerpolicy="no-referrer" src="'+escape(m?.image||g.image)+'" alt="'+escape(g.name)+'"></div>';
}
function tile(g,o){if(!g)return '';return '<button class="gift" '+(o?'data-own="'+escape(o.key)+'"':'data-buy="'+escape(g.id)+'"')+'>'+art(g,o)+'<b>'+escape(g.name)+'</b>'+(o?'<small>'+escape(o.model?.name||o.model||'Обычный')+'</small>':'<span class="price">'+money(g.price)+'</span>')+'</button>'}
function profile(){
 const p=state.profile,name=p.first_name||p.username||'Игрок',s=state.subscription;
 const pinned=state.owned.find(o=>o.key===String(p.pin)), equipped=state.owned.find(o=>o.key===String(p.equip)), activePlan=state.plans.find(plan=>plan.id===s.id);
 let background=themes[p.theme]||'';
 if(p.background){let hue=0;for(const char of p.background)hue=(hue*31+char.charCodeAt(0))%360;background=`radial-gradient(ellipse at 50% 14%,hsl(${hue} 50% 35%),#130b22 67%,#000 88%)`;}
 main.innerHTML='<div class="hero"'+(background?' style="background:'+background+'"':'')+'>'+lightning+(p.photo_url?'<img class="avatar" referrerpolicy="no-referrer" alt="" src="'+escape(p.photo_url)+'">':'<div class="avatar">'+escape(Array.from(name)[0])+'</div>')+'<h1>'+escape(name)+(p.badge?' <span class="price" aria-label="Значок подписчика">'+escape(p.badge)+'</span>':'')+'</h1><span class="muted">'+(p.username?'@'+escape(p.username)+' · ':'')+''+escape(p.id)+'</span>'+(p.subscriber_caption?'<p class="muted">'+escape(p.subscriber_caption)+'</p>':'')+(p.bio?'<p style="white-space:pre-wrap;margin-top:8px">'+escape(p.bio)+'</p>':'')+(p.phone?'<p>'+escape(p.phone)+'</p>':'')+'<p style="margin-top:8px">Уровень '+escape(p.level??1)+' · '+money(state.balance)+'</p></div>'+
 '<div class="actions"><button data-go="market">'+icon('market')+'Подарки</button><button data-go="rocket">'+icon('rocket')+'Ракета</button><button data-go="mines">'+icon('mines')+'Мины</button></div>'+
 '<button class="row banner" disabled>'+icon('plans')+'<div>'+escape(activePlan?.name||'Base')+'<small>Управление подпиской</small></div>›</button>'+
 ((can('cosmetics','plus')||can('bio','pro')||state.numbers.length)?'<button class="row" data-profile-edit>Оформление профиля</button>':'')+
 (can('referral','premium')?'<button class="row" data-referral>Пригласить друга</button>':'')+
 (equipped&&gift(equipped.id)?'<div class="heading"><h2>Экипированный NFT</h2></div><div class="grid">'+tile(gift(equipped.id),equipped)+'</div>':'')+
 (pinned&&gift(pinned.id)?'<div class="heading"><h2>Закреплённый NFT</h2></div><div class="grid">'+tile(gift(pinned.id),pinned)+'</div>':'')+
 '<div class="heading"><h2>Коллекция · '+state.owned.length+'</h2><button class="link" data-go="market">На рынок →</button></div>'+
 (state.owned.length?'<div class="grid">'+state.owned.map(o=>tile(gift(o.id),o)).join('')+'</div>':'<div class="empty">Здесь появятся ваши подарки и NFT</div>')+
 '<div class="heading"><h2>Мои номера</h2></div>'+ (state.numbers.map(n=>'<div class="row">'+icon('number')+'<div>'+escape(n.number)+(p.phone===n.number?'<small>Показывается в профиле</small>':'')+'</div><button data-phone="'+escape(n.number)+'">'+(p.phone===n.number?'Скрыть':'Выбрать')+'</button></div>').join('')||'<div class="empty">Номера доступны в полной версии FRAME</div>')+
 (can('inventory_lookup','pro_plus')?'<button class="row" data-inventory>Коллекция по Telegram ID</button>':'')+
 (state.history.length?'<div class="heading"><h2>Последние игры</h2></div>'+state.history.map(h=>'<div class="row">'+icon(h.game==='Мины'?'mines':'rocket')+'<div>'+escape(h.game)+'<small>'+escape(h.description)+'</small></div></div>').join(''):'');
}
function market(){
 main.innerHTML='<h1>Рынок подарков</h1><p class="muted">'+gifts.length+' подарка · 15 звёзд = 5 000 💰</p><input type="search" placeholder="Поиск по названию"><div class="tabs"><button class="on">Все</button><button>С улучшением</button></div><div class="grid"></div>';
 let upgrade=false;
 function draw(){const q=$('main input').value.trim().toLowerCase();$('main .grid').innerHTML=gifts.filter(g=>!g.admin_only&&(!upgrade||g.models.length)&&g.name.toLowerCase().includes(q)).map(g=>tile(g)).join('')||'Ничего не найдено'}
 $('main input').oninput=draw;$('.tabs').onclick=e=>{if(!e.target.matches('button'))return;$('.tabs .on').classList.remove('on');e.target.classList.add('on');upgrade=e.target===e.currentTarget.lastChild;draw()};draw();
}
function open(html){sheet.innerHTML=html;if(!modal.open)modal.showModal()}
function fieldOptions(value,options,blank){
 return [['',blank],...options].map(([id,name])=>'<option value="'+escape(id)+'"'+(String(value??'')===id?' selected':'')+'>'+escape(name)+'</option>').join('');
}
function editProfile(){
 const p=state.profile,decorations=can('cosmetics','plus'),custom=can('bio','pro');
 const nft=state.owned.filter(o=>o.model).map(o=>[o.key,`${gift(o.id)?.name||'NFT'} · ${o.model?.name||o.model}`]);
 const backgrounds=[...new Set(state.owned.filter(o=>o.model&&o.background).map(o=>o.background))];
 open('<h2>Оформление профиля</h2><form id="edit-profile">'+
  (decorations?'<label>Экипированный NFT<select name="equip">'+fieldOptions(p.equip,nft,'Без NFT')+'</select></label><label>Закрепить NFT<select name="pin">'+fieldOptions(p.pin,nft,'Без закрепления')+'</select></label><label>Фон NFT<select name="background">'+fieldOptions(p.background,backgrounds.map(value=>[value,value]),'Без фона NFT')+'</select></label>':'')+
  (custom?'<label>Описание<input name="bio" maxlength="160" value="'+escape(p.bio)+'" autocomplete="off"></label><label>Тема<select name="theme">'+fieldOptions(p.theme,Object.entries(themeNames),'Стандартная')+'</select></label>':'')+
  (state.numbers.length?'<label>Номер<select name="phone">'+fieldOptions(p.phone,state.numbers.map(n=>[n.number,n.number]),'Скрыть номер')+'</select></label>':'')+
  '<button class="primary" type="submit">Сохранить</button></form>');
 $('#edit-profile').onsubmit=event=>{
  event.preventDefault();
  const update=Object.fromEntries([...new FormData(event.currentTarget)].map(([key,value])=>[key,value||null]));
  mutate('profile',update,'Профиль обновлён');
 };
}
function lookupInventory(){
 open('<h2>Коллекция по ID</h2><form id="lookup-inventory"><label>Telegram ID<input type="text" name="id" inputmode="numeric" pattern="[1-9][0-9]{0,15}" required></label><button class="primary" type="submit">Найти</button></form><div id="inventory-results" aria-live="polite"></div>');
 const form=$('#lookup-inventory'), output=$('#inventory-results');
 form.onsubmit=async event=>{
  event.preventDefault();
  const button=form.querySelector('button');button.disabled=true;
  output.textContent='Загрузка…';
  try{
   const id=new FormData(form).get('id'), result=await api('/api/inventory?id='+encodeURIComponent(id));
   output.innerHTML=(result.owned||[]).map(o=>{
    const g=gift(o.id);
    return g?'<div class="row">'+art(g,o)+'<div>'+escape(g.name)+'<small>'+escape(o.model?.name||o.model||'Обычный')+'</small></div></div>':'';
   }).join('')||'<div class="empty">В коллекции нет подарков</div>';
  }catch(error){output.textContent=error.message;}finally{button.disabled=false;}
 };
}
function detail(g,o){
 if(!g)return;
 const s=state.subscription,allow=s.transfer_limit==null||s.transferred_today<s.transfer_limit;
 open(art(g,o)+'<h2>'+escape(g.name)+'</h2><p class="muted">'+escape(o?.model?.name||o?.model||g.models.length+' моделей')+'</p>'+
 (o?.background?'<div class="row">Фон · '+escape(o.background)+(['Чёрный опал','Ледяная корона','Сверхновая'].includes(o.background)?' · Ультраредкий':'')+'</div>':'')+
 (!o?'<p>Осталось '+escape(state.stock[g.id]??100)+' шт.</p><button class="primary" id="buy">Купить за '+money(g.price)+'</button>':
 !o.model?(g.models.length?'<button class="primary" id="upgrade">'+(can('free_upgrade','pro')?'Улучшить бесплатно':'Улучшить за '+money(g.upgrade_price))+'</button>':'Без улучшения'):
 (can('cosmetics','plus')?'<button class="primary" data-pin="'+escape(o.key)+'">'+(state.profile.pin===o.key?'Открепить NFT':'Закрепить в профиле')+'</button>':'')+
 (allow?'<input id="recipient" inputmode="numeric" placeholder="Telegram ID получателя"><button class="primary" id="send">Передать NFT</button>':'<button class="primary" disabled>Лимиты передачи и подписки</button>')));
 if($('#buy'))$('#buy').onclick=()=>mutate('gifts/buy',{id:g.id},'Подарок в коллекции');
 if($('#upgrade'))$('#upgrade').onclick=()=>mutate('gifts/upgrade',{key:o.key},'NFT улучшен');
 if($('#send'))$('#send').onclick=()=>{const id=$('#recipient').value.trim();if(!/^[1-9]\d{0,15}$/.test(id))return notify('Проверьте ID');open('<h2>Передать '+escape(g.name)+'?</h2><p>ID '+id+' · Передача необратима</p><button class="primary" id="confirm">Подтвердить</button>');$('#confirm').onclick=()=>mutate('transfer',{id:Number(id),key:o.key},'NFT передан')};
}
async function mutate(path,body,msg){
 if(busy)return;busy=true;
 const upgrading=path==='gifts/upgrade';
 if(upgrading)sheet.classList.add('upgrading');
 try{
 const [next]=await Promise.all([api('/api/'+path,body),new Promise(r=>setTimeout(r,upgrading?1200:0))]);
 if(path==='admin/custom-gift')gifts=(await api('/api/catalog')).gifts;
 state=next;wallet();modal.close();go(path.startsWith('admin')?'admin':path.startsWith('subscriptions')?'plans':'profile');
 if(upgrading){const o=state.owned.find(o=>o.key===body.key);if(o){detail(gift(o.id),o);sheet.querySelector('.art').classList.add('reveal');tg?.HapticFeedback?.notificationOccurred('success')}}
 notify(msg);
 }catch(e){notify(e.message)}finally{busy=false;sheet.classList.remove('upgrading')}
}
function plans(){
 const s=state.subscription;
 main.innerHTML='<h1>Подписки Gram</h1><p class="muted">Действуют сутки · без автопродления</p>'+state.plans.filter(p=>p.price>0).map(p=>{
  const active=s.id===p.id,key=planKey(p.id),benefits=planBenefits[key]||[];
  const unavailable=p.available===false||p.already_purchased||p.purchased||key==='pituh'&&active;
  return '<div class="plan '+escape(key)+'"><h2>'+icon('plans')+' '+escape(p.name)+'</h2>'+
  (benefits.length?'<ul>'+benefits.map(benefit=>'<li>'+escape(benefit)+'</li>').join('')+'</ul>':'')+
  (active?'<b>Активна</b>'+(s.expires?'<small>До '+new Date(s.expires*1000).toLocaleString('ru-RU')+(s.transfer_limit?' · NFT передано '+s.transferred_today+' из '+s.transfer_limit:'')+'</small>':''):'')+
  '<button class="primary" data-plan="'+escape(p.id)+'"'+(unavailable?' disabled':'')+'>'+(unavailable?'Уже приобретена':(active?'Продлить · ':'')+money(p.price)+' / сутки')+'</button></div>';
 }).join('')+'<small>Лимит передач обновляется в 00:00 UTC.</small>';
}
async function admin(){
 if(!state.profile.admin)return;
 if(!state.profile.admin_unlocked){
  main.innerHTML='<h1>Админ-панель</h1><form id="admin-unlock"><label>Код доступа<input type="password" name="code" required autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="primary" type="submit">Открыть панель</button></form>';
  $('#admin-unlock').onsubmit=event=>{
   event.preventDefault();
   const form=event.currentTarget,code=new FormData(form).get('code');
   form.elements.code.value='';
   mutate('admin/unlock',{code},'Админ-панель открыта');
  };
  return;
 }
 main.innerHTML='<h1>Админ-панель</h1><div class="row" id="new-players"></div><div class="actions"><button id="custom-gift">Создать подарок</button><button id="create-draw">Новая раздача</button></div><h2>Игроки</h2><form id="player-search"><input placeholder="Имя или Telegram ID" type="search"></form><div id="users"></div>';
 $('#custom-gift').onclick=giftForm;
 $('#create-draw').onclick=drawForm;
 let seq=0;
 async function list(offset=0){
 const run=++seq;
 try{
 const r=await api('/api/admin/users?offset='+offset+'&q='+encodeURIComponent($('form input').value.trim()));
 if(page!=='admin'||seq!==run)return;
 $('#more')?.remove();
 if(!offset)$('#users').innerHTML='';
 $('#new-players').textContent='Новых игроков за 24 часа · '+r.new_players;
 $('#users').insertAdjacentHTML('beforeend',r.users.map(u=>'<div class="row"><div>'+escape(u.first_name||u.username||'Игрок')+'<small>'+escape(u.id)+' · '+money(u.balance)+'</small></div><button data-grant="'+escape(u.id)+'">Выдать</button></div>').join('')||'Нет результатов');
 if(r.next_offset!=null){$('#users').insertAdjacentHTML('beforeend','<button class="primary" id="more">Ещё</button>');$('#more').onclick=()=>list(r.next_offset)}
 }catch(e){notify(e.message)}
 }
 $('form').onsubmit=e=>{e.preventDefault();list()};let timer;$('form input').oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(page==='admin')list()},350)};list();
}
function giftForm(){
 open('<h2>Новый подарок</h2><form id="gift-form"><label>Получатель<input name="id" placeholder="Telegram ID" inputmode="numeric" pattern="[1-9][0-9]{0,15}" required></label><label>Название<input name="name" maxlength="70" required></label><label>Фото<input name="image" type="file" accept="image/jpeg,image/png,image/webp" required></label><button class="primary">Создать и выдать</button></form>');
 $('#gift-form').onsubmit=async event=>{
  event.preventDefault();
  const form=event.currentTarget, submit=form.querySelector('button');
  submit.disabled=true;
  try{
   const {id,name,image}=Object.fromEntries(new FormData(form));
   if(image.size>10_000_000)throw Error('Выберите фото до 10 МБ');
   const bitmap=await createImageBitmap(image), canvas=document.createElement('canvas');
   const scale=Math.min(1,650/Math.max(bitmap.width,bitmap.height));
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));
   canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   const context=canvas.getContext('2d');
   context.fillStyle='#17171b';
   context.fillRect(0,0,canvas.width,canvas.height);
   context.drawImage(bitmap,0,0,canvas.width,canvas.height);
   bitmap.close();
   await mutate('admin/custom-gift',{id,name,photo:canvas.toDataURL('image/jpeg',0.85).split(',')[1]},'Подарок создан и выдан');
  }catch(error){notify(error.message)}finally{submit.disabled=false}
 };
}
function drawForm(){
 open('<h2>Новая раздача</h2><form id="draw-form"><label>Общий приз 💰<input type="number" name="prize" min="1" max="1000000000" required></label><label>Победителей<input type="number" name="winners" min="1" max="100" required></label><label>До розыгрыша, минуты<input type="number" name="minutes" min="1" max="10080" required></label><button class="primary">Запустить</button></form>');
 $('#draw-form').onsubmit=event=>{
  event.preventDefault();
  const values=Object.fromEntries([...new FormData(event.currentTarget)].map(([key,value])=>[key,Number(value)]));
  mutate('admin/giveaway',values,'Раздача запущена');
 };
}
function giveaways(){
 main.innerHTML='<h1>Раздачи</h1><div id="draw-board"></div>';
 const target=$('#draw-board');
 let board, anchor, active=true, loading=false;
 function draw(){
  if(!board)return;
  const now=board.now+(performance.now()-anchor)/1000;
  target.innerHTML=board.draws.map(item=>{
   const seconds=Math.max(0,Math.ceil(item.closes-now));
   const status=item.settled?(item.reward?'Выигрыш '+money(item.reward):'Розыгрыш завершён'):
     seconds?Math.floor(seconds/60)+' мин '+seconds%60+' сек':'Подводим итоги';
   return '<article class="plan"><h2>'+money(item.prize)+'</h2><p>'+status+'</p><small>Победителей · '+item.winners+' / Участников · '+item.participants+'</small>'+
    (!item.settled&&seconds?'<button class="primary" data-join-draw="'+item.id+'" '+(item.joined?'disabled':'')+'>'+(item.joined?'Вы участвуете':'Участвовать')+'</button>':'')+'</article>';
  }).join('')||'<div class="empty">Раздач пока нет</div>';
 }
 async function refresh(){
  if(loading)return;
  loading=true;
  try{const result=await api('/api/giveaways');if(active){board=result;anchor=performance.now();draw()}}
  catch(error){if(active)notify(error.message)}finally{loading=false}
 }
 target.onclick=async event=>{
  const button=event.target.closest('[data-join-draw]');
  if(!button||button.disabled)return;
  button.disabled=true;
  try{await api('/api/giveaways/join',{id:Number(button.dataset.joinDraw)});await refresh()}
  catch(error){notify(error.message);button.disabled=false}
 };
 const tick=setInterval(draw,1000), poll=setInterval(refresh,5000);
 refresh();
 return ()=>{active=false;clearInterval(tick);clearInterval(poll)};
}
function go(to){
 cleanup?.();cleanup=null;
 if(modal.open)modal.close();
 page=to;window.scrollTo(0,0);
 const active=['rocket','mines'].includes(to)?'games':to;
 $('nav').innerHTML=Object.entries({profile:'Профиль',market:'Рынок',games:'Игры',...(state.profile.admin?{admin:'Админ'}:{})}).map(([k,v])=>'<button data-go="'+k+'" class="'+(active===k?'on':'')+'">'+icon(k)+v+'</button>').join('');
 if(active==='games'){
  main.innerHTML='<div id="game-view"></div>';
  const gameView=$('#game-view');
  cleanup=window.showGames(gameView,to==='mines'?'mines':'rocket');
  if(can('rocket_prediction','pituh')||state.profile.admin_unlocked){
   gameView.insertAdjacentHTML('afterend','<button class="row" data-prediction>Прогноз «Ракеты»</button>');
  }
 }
 else if(to==='giveaways')cleanup=giveaways();
 else ({profile,market,plans,admin})[to]();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 const d=b.dataset;
 if(d.go){go(d.go);if(['profile','plans'].includes(d.go))refreshBalance().then(()=>{if(page===d.go&&!busy&&!modal.open)go(d.go)}).catch(err=>notify(err.message))}
 if(d.buy)detail(gift(d.buy));
 if(d.own){const o=state.owned.find(x=>x.key===d.own);if(o)detail(gift(o.id),o)}
 if(d.plan){const p=state.plans.find(x=>x.id===d.plan);open('<h2>'+escape(p.name)+'</h2><p>Сутки · без автопродления</p><button class="primary" id="subscribe">Подтвердить · '+money(p.price)+'</button>');$('#subscribe').onclick=()=>mutate('subscriptions/buy',{plan:p.id},'Подписка активна')}
 if('profileEdit' in d)editProfile();
 if('phone' in d)mutate('profile',{phone:state.profile.phone===d.phone?null:d.phone},'Номер в профиле обновлён');
 if(d.pin)mutate('profile',{pin:state.profile.pin===d.pin?null:d.pin},'Профиль обновлён');
 if('inventory' in d)lookupInventory();
 if('referral' in d)open('<h2>Пригласить друга</h2><p>Отправьте /ref боту @frameAi_agent, чтобы получить ссылку.</p>');
 if('prediction' in d)api('/api/rocket/prediction').then(result=>{
  if(['games','rocket','mines'].includes(page))open('<h2>Прогноз «Ракеты»</h2><p>Раунд '+escape(result.round)+' · ×'+(Number(result.multiplier)/100).toFixed(2)+'</p>');
 }).catch(error=>notify(error.message));
 if(d.grant){
  const id=d.grant;
  open('<h2>Выдать приз</h2><p>ID '+escape(id)+'</p><form id="award"><label>Приз<select name="kind"><option value="gift_id">Подарок</option><option value="plan">Подписка</option><option value="number">Номер</option></select></label><div id="award-value"></div><button class="primary">Выдать</button></form>');
  const form=$('#award'), kind=form.elements.kind;
  function showAward(){
   const options=kind.value==='gift_id'?gifts.map(g=>[g.id,g.name]):state.plans.filter(p=>p.price).map(p=>[p.id,p.name]);
   $('#award-value').innerHTML=kind.value==='number'?'<input name="value" placeholder="+999 12 3456" required>':'<select name="value">'+options.map(([value,label])=>'<option value="'+escape(value)+'">'+escape(label)+'</option>').join('')+'</select>';
  }
  kind.onchange=showAward;
  showAward();
  form.onsubmit=event=>{
   event.preventDefault();
   mutate('admin/grant',{id,[kind.value]:form.elements.value.value},'Приз выдан');
  };
 }

});
async function init(){
 try{
 tg?.ready();tg?.expand();
 state=await api('/api/auth',{});
 gifts=(await api('/api/catalog')).gifts.sort((a,b)=>a.price-b.price||b.models.length-a.models.length);
 $('#mode').textContent=state.profile.preview?'Демо · один игрок':'';
 wallet();go('profile');
 }catch(e){main.innerHTML='<div class="empty">'+escape(e.message)+'<button class="primary" id="retry">Повторить</button></div>';$('#retry').onclick=()=>location.reload()}
}
init();
})();
