const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icon=n=>'<i data-lucide="'+n+'"></i>', paint=()=>icons()
const btn=(a,t,c='')=>'<button '+(a==='add'?'aria-label="Adicionar" ':a==='close'?'aria-label="Fechar" ':'')+' class="'+c+'" data-a="'+a+'">'+t+'</button>'
const pad=n=>String(n).padStart(2,'0'), date=(d=new Date)=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()), now=()=>date()+'T'+new Date().toTimeString().slice(0,5)
let rows=[],page=0,month=false,day=date(),busy=false
const today=()=>rows.filter(r=>r.at.startsWith(day)), water=r=>r.kind==='water', meal=r=>r.kind==='meal'
const sum=(list,k)=>list.reduce((s,r)=>s+(+r[k]||0),0)
const prefs=()=>rows.find(r=>r.kind==='prefs')||{id:'prefs',kind:'prefs',at:'',goal:''}
function sheet(title,html,save){
 modal.innerHTML='<form><header><h2>'+title+'</h2>'+btn('close',icon('x'),'plain')+'</header>'+html+(save?'<button type="submit" class="primary">Salvar</button>':'')+'</form>'
 modal.querySelectorAll('[data-a]').forEach(b=>b.type='button')
 modal.querySelector('form').onsubmit=e=>{e.preventDefault();run(()=>save(Object.fromEntries(new FormData(e.target))))}
 if(!modal.open)modal.showModal();modal.scrollTop=0
 paint()
}
const number=(k,label,v='',required=true)=>'<label>'+label+'<input type="number" min="1" max="999999" inputmode="numeric" name="'+k+'" value="'+esc(v)+'" '+(required?'required':'')+'></label>'
function drink(r={}){
 sheet(r.id?'Editar água':'Adicionar água',number('ml','Quantidade em ml',r.ml)+(r.id?btn('del:'+r.id,'Apagar registro','danger'):''),v=>put({kind:'water',at:now(),...r,ml:+v.ml}))
}
function mascot(){
 return '<div class="art" aria-hidden="true"><img src="mascote.svg" alt=""></div>'
}
function hydration(){
 const list=today().filter(water), total=sum(list,'ml'), goal=prefs().goal, pct=goal?Math.round(total/goal*100):0
 return '<section class="sea water">'+mascot()+'<header><b>'+icon('droplet')+' Água de hoje</b>'+btn('goal',icon('target')+(goal?'Meta '+goal+' ml':'Definir meta'))+'</header><div class="amount">'+total.toLocaleString('pt-BR')+' <small>ml</small></div><div class="track"><div style="width:'+Math.min(pct,100)+'%"></div></div>'+(goal?Math.min(pct,100)+'% da meta · '+(total>=goal?'Meta atingida':(goal-total)+' ml restantes'):'Meta opcional')+'</section><h2>Adicionar água</h2><div class="quick">'+[200,300,500].map(n=>btn('water:'+n,icon('glass-water')+'+'+n+' ml')).join('')+btn('drink',icon('sliders-horizontal')+'Outro')+'</div><h2>Histórico de hoje</h2>'+historyList(list)
}
function historyList(list){
 return list.map(r=>btn('edit:'+r.id,icon(water(r)?'droplet':r.fast?'hamburger':'utensils')+'<span>'+esc(water(r)?r.ml+' ml':r.name)+'<small>'+r.at.slice(11,16)+esc(water(r)?'':' · '+r.type+(r.place?' · '+r.place:''))+'</small></span>'+icon('chevron-right'),'row')).join('')||'<aside>'+icon('plus')+'<span>Sem registros até agora</span></aside>'
}
function food(r={}){
 sheet(r.id?'Editar refeição':'Nova refeição','<label>O que você comeu?<input name="name" required pattern=".*[^ ].*" value="'+esc(r.name)+'"></label><label>Refeição<select name="type">'+['Café da manhã','Almoço','Lanche','Jantar','Ceia','Outra'].map(t=>'<option '+(r.type===t?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label>Data e hora<input required type="datetime-local" name="at" max="'+now()+'" value="'+esc(r.at||now())+'"></label><label class="check"><input type="checkbox" name="fast" '+(r.fast?'checked':'')+'> Fast food</label><div id="extra"><label>Lugar<input name="place" value="'+esc(r.place)+'"></label><label>Item<input name="item" value="'+esc(r.item)+'"></label><label>Valor em R$<input inputmode="decimal" name="cost" pattern="[0-9]+([,.][0-9]{1,2})?" value="'+esc(r.cost)+'"></label></div><label>Observação<textarea name="note">'+esc(r.note)+'</textarea></label><label>Foto opcional<input type="file" accept="image/*" name="file"></label>'+(r.photo?'<img id="preview" alt="Foto da refeição"><label class="check"><input type="checkbox" name="remove"> Remover foto</label>':'')+'<label class="check"><input type="checkbox" name="fav" '+(r.fav?'checked':'')+'> Favorita</label>'+(r.id?btn('del:'+r.id,'Apagar registro','danger'):''),async ({file,remove,...v})=>{
 if(!v.fast)deleteFields(v)
 else if(v.cost)v.cost=v.cost.replace(',','.')
 const photo=file.size?await upload(file):remove?'':r.photo
 await put({...v,id:r.id,kind:'meal',photo})
 if(r.photo&&photo!==r.photo)await erase(r.photo)
 })
 const fast=$('[name=fast]')
 ;(fast.onchange=()=>{$('#extra').hidden=!fast.checked})()
 if(r.photo)showPhoto(r.photo).catch(()=>alert('Foto indisponível'))
}
function deleteFields(v){delete v.place;delete v.item;delete v.cost}
function meals(){
 const fav=rows.filter(r=>r.fav)
 return btn('food',icon('plus')+' Registrar refeição','primary')+(fav.length?'<h2>Repetir favorito</h2>'+fav.map(r=>btn('repeat:'+r.id,icon('star')+esc(r.name)+' +','row')).join(''):'')+'<h2>Hoje</h2>'+historyList(today().filter(meal))+'<h2>Anteriores</h2>'+rows.filter(r=>meal(r)&&!r.at.startsWith(day)).map(r=>'<small>'+r.at.slice(0,10).split('-').reverse().join('/')+'</small>'+historyList([r])).join('')
}
function period(m){
 const d=new Date(day+'T12:00')
 if(m)d.setDate(1)
 else d.setDate(d.getDate()-(d.getDay()+6)%7)
 const days=[]
 while(date(d)<=day){days.push(date(d));d.setDate(d.getDate()+1)}
 return days.map(key=>rows.filter(r=>r.at.startsWith(key)))
}
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
function stats(m){
 const days=period(m), list=days.flat().filter(r=>r.fast), places=new Map
 for(const r of list)if(r.place?.trim()){
 const p=r.place.trim().toLocaleLowerCase()
 places.set(p,(places.get(p)||0)+1)
 }
 const limit=prefs().limit
 return '<section class="stat"><h2>'+icon(m?'chart-column':'hamburger')+(m?'Este mês':'Esta semana')+'</h2><h3>'+list.length+(list.length===1?' visita':' visitas')+' · '+money(sum(list,'cost'))+'</h3><p>'+days.filter(d=>d.some(meal)&&!d.some(r=>r.fast)).length+' dias registrados sem fast food</p>'+Array.from(places).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([p,n])=>'<p>'+esc(p)+' · '+n+'×</p>').join('')+(!m&&limit?'<small>Limite semanal de '+limit+(list.length>=limit?' atingido':'')+'</small>':'')+'</section>'
}
function dashboard(){
 const t=today(),days=period(month)
 function chart(name,fn){
 const values=days.map(fn),max=Math.max(1,...values)
 return '<section class="chart"><h2>'+icon(name==='Refeições'?'utensils':name==='Fast food'?'hamburger':'droplet')+name+'</h2><small>Total '+sum(values.map(x=>({x})),'x')+' · até hoje</small><div class="bars">'+values.map((v,i)=>'<div><small>'+v+'</small><em style="height:'+85*v/max+'px"></em><small>'+ (month?i+1:['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i])+'</small></div>').join('')+'</div></section>'
 }
 return '<section class="sea"><b>Hoje</b><h2>'+sum(t,'ml')+' ml · '+t.filter(meal).length+(t.filter(meal).length===1?' refeição':' refeições')+'</h2>'+t.filter(r=>r.fast).length+' fast food · '+money(sum(t,'cost'))+'</section><div class="switch">'+btn('week','Semana',month?'':'active')+btn('month','Mês',month?'active':'')+'</div>'+chart('Água (ml)',d=>sum(d,'ml'))+chart('Refeições',d=>d.filter(meal).length)+chart('Fast food',d=>d.filter(r=>r.fast).length)
}
function draw(){
 day=date()
 $('h1').textContent=['Água','Alimentação','Fast food','Painel'][page]
 $('#date').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})
 document.body.classList.remove('login');document.body.dataset.page=page;main.innerHTML=[hydration,meals,()=>stats(false)+stats(true)+btn('limit','Ajustar limite semanal','row')+'<p>Contamos dias com refeições registradas e somamos apenas valores informados.</p>',dashboard][page]()
 $('nav').innerHTML=['Água','Refeições','','Fast food','Painel'].map((t,i)=>btn(t?'page:'+(i>2?i-1:i):'add',icon(['droplet','utensils','plus','hamburger','chart-column'][i])+t,t?(i===(page>=2?page+1:page)?'active':''):'add')).join('')
 paint()
}
async function run(fn){
 if(busy)return
 busy=true
 try{await fn()}catch(e){alert('Não foi possível concluir. '+e.message)}finally{busy=false}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]')
 if(!b)return
 const [a,id]=b.dataset.a.split(':'),r=rows.find(x=>x.id===id)
 run(async()=>{
 switch(a){
 case 'page':page=+id;draw();scrollTo(0,0);break
 case 'theme':localStorage.theme=document.body.dataset.theme=document.body.dataset.theme==='dark'?'light':'dark';break
 case 'close':modal.close();break
 case 'add':sheet('Adicionar',btn('drink',icon('droplet')+' Água','row')+btn('food',icon('utensils')+' Refeição','row'));break
 case 'goal':sheet('Meta diária',number('goal','Água em ml',prefs().goal,false),v=>put({...prefs(),...v}));break
 case 'limit':sheet('Limite semanal',number('limit','Visitas por semana (vazio desativa)',prefs().limit,false),v=>put({...prefs(),...v}));break
 case 'water':await put({kind:'water',ml:+id,at:now()});break
 case 'drink':drink();break
 case 'food':food();break
 case 'repeat':await put({...r,id:null,at:now(),fav:false,photo:null});break
 case 'edit':water(r)?drink(r):food(r);break
 case 'del':if(confirm('Apagar este registro?')){await put(r,true);if(r.photo)await erase(r.photo)}break
 case 'week':case 'month':month=a==='month';draw();break
 case 'logout':await check(db.auth.signOut({scope:'local'}));location.reload()
 }
 })
})
document.body.dataset.theme=localStorage.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')
const local=location.protocol==='file:', table='gota_diario'
let db,bucket,user
async function check(request){const {data,error}=await request;if(error)throw error;return data}
async function put(r,del=false){
 r.id ||=crypto.randomUUID()
 const next=rows.filter(x=>x.id!==r.id)
 if(!del)next.unshift(r)
 if(local)localStorage.gota=JSON.stringify(next)
 else await check(del?db.from(table).delete().eq('id',r.id).select().single():db.from(table).upsert({id:r.id,owner:user,entry:r}).select().single())
 rows=next
 modal.close()
 render()
}
function render(){rows.sort((a,b)=>b.at.localeCompare(a.at));draw()}
async function upload(file){
 const pic=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(pic.width,pic.height))
 canvas.width=pic.width*scale;canvas.height=pic.height*scale
 canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height)
 pic.close()
 if(local)return canvas.toDataURL('image/jpeg',.75)
 const path=user+'/'+crypto.randomUUID()+'.jpg'
 await check(bucket.upload(path,await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.8))))
 return path
}
async function erase(path){if(!local)await check(bucket.remove([path]))}
async function showPhoto(path){
 const img=$('#preview')
 img.src=local?path:URL.createObjectURL(await check(bucket.download(path)))
 if(!local)img.onload=()=>URL.revokeObjectURL(img.src)
}
async function start(){
 if(local){rows=JSON.parse(localStorage.gota||'[]');$('#mode').textContent='Prévia local · dados neste navegador';render();return}
 if(!window.config?.key){main.textContent='Aguardando configuração do Supabase.';return}
 db=client(config.url,config.key)
 bucket=db.storage.from('gota-fotos')
 async function login(){
 user=(await check(db.auth.getUser())).user.id
 let data=[]
 for(let i=0;;i+=500){
 const batch=await check(db.from(table).select('entry').order('id').range(i,i+499))
 data.push(...batch.map(x=>x.entry))
 if(batch.length<500)break
 }
 rows=data
 $('#logout').hidden=false
 render()
 }
 if((await check(db.auth.getSession())).session)return login()
 document.body.classList.add('login');$('h1').innerHTML='<img src="gota.svg" alt="">Gota';main.innerHTML='<form><h2>Seu diário de água e refeições</h2><label>E-mail<input type="email" required name="email" autocomplete="username"></label><label>Senha<input type="password" required name="password" autocomplete="current-password"></label><button class="primary">Entrar</button></form>'
 $('form').onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));run(async()=>{await check(db.auth.signInWithPassword(v));await login()})}
}
paint()
run(start)
setInterval(()=>{if(day!==date()&&$('nav').children.length)draw()},30000)


