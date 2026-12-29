const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icon=n=>'<i data-lucide="'+n+'"></i>', paint=()=>icons()
const btn=(a,t,c='')=>'<button '+(a==='add'?'aria-label="Adicionar" ':a==='close'?'aria-label="Fechar" ':'')+' class="'+c+'" data-a="'+a+'">'+t+'</button>'
const pad=n=>String(n).padStart(2,'0'), date=(d=new Date)=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()), now=()=>date()+'T'+new Date().toTimeString().slice(0,5)
let rows=[],page=0,month=false,day=date(),sel=date(),busy=false
const onDay=d=>rows.filter(r=>r.at.startsWith(d)), water=r=>r.kind==='water', meal=r=>r.kind==='meal'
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
const DRINKS=['Água','Café','Chá','Suco','Refrigerante','Leite','Isotônico'], liquid=r=>water(r)||r.kind==='drink'
function drink(r={}){
 sheet(r.id?'Editar bebida':'Adicionar bebida','<label>Bebida<select name="drink">'+DRINKS.map(d=>'<option '+((r.drink||'Água')===d?'selected':'')+'>'+d+'</option>').join('')+'</select></label>'+number('ml','Quantidade em ml',r.ml)+'<label>Data e hora<input required type="datetime-local" name="at" max="'+now()+'" value="'+esc(r.at||stamp())+'"></label>'+(r.id?btn('del:'+r.id,'Apagar registro','danger'):''),v=>put({...r,kind:v.drink==='Água'?'water':'drink',drink:v.drink,ml:+v.ml,at:v.at}))
}
function mascot(){
 return '<div class="art" aria-hidden="true"><img src="mascote.svg" alt=""></div>'
}
const cups=()=>{const v=String(prefs().cups||'').split(/\D+/).map(Number).filter(n=>n>0&&n<=5000).slice(0,3);return v.length===3?v:[200,300,500]}
const waterOn=d=>sum(onDay(d).filter(water),'ml')
let level=0
function weekStrip(){
 const end=sel>shift(day,-7)?day:sel, goal=+prefs().goal||2000
 return '<div class="week">'+[...Array(7)].map((_,i)=>{const d=shift(end,i-6),p=Math.min(100,Math.round(waterOn(d)/goal*100));return '<button data-a="go:'+d+'" class="'+(d===sel?'on':'')+(p>=100?' full':'')+'" aria-label="'+br(d)+', '+p+'% da meta"><small>'+'DSTQQSS'[new Date(d+'T12:00').getDay()]+'</small><span class="vial"><i style="height:'+p+'%"></i></span><small>'+d.slice(8)+'</small></button>'}).join('')+'</div>'
}
/* ---------- Gotinha: níveis, missões e guarda-roupa ---------- */
/* Tudo é calculado a partir dos registros: sincroniza sozinho e desfazer tira os pontos. */
const goalMl=()=>+prefs().goal||2000
const MISSIONS=[
 ['500 ml antes do meio-dia',d=>[sum(d.filter(r=>water(r)&&r.at.slice(11,13)<'12'),'ml'),500]],
 ['Beber água 4 vezes',d=>[d.filter(water).length,4]],
 ['Bater a meta de água',d=>[sum(d.filter(water),'ml'),goalMl()]],
 ['Registrar 3 refeições',d=>[d.filter(meal).length,3]],
 ['Registrar o café da manhã',d=>[d.filter(r=>r.type==='Café da manhã').length,1]],
 ['2 refeições sem fast food',d=>[d.some(r=>r.fast)?0:d.filter(meal).length,2]],
 ['1 litro sem tomar refrigerante',d=>[d.some(r=>r.drink==='Refrigerante')?0:sum(d.filter(water),'ml'),1000]]
]
const missionsOf=(d,list)=>{const n=Math.round(new Date(d+'T12:00')/864e5);return [0,2,4].map(i=>{const [name,fn]=MISSIONS[(n+i)%MISSIONS.length],[v,max]=fn(list);return {name,v:Math.min(v,max),max,done:v>=max}})}
function game(){
 const days=new Map
 for(const r of rows)if(r.at){const d=r.at.slice(0,10);if(!days.has(d))days.set(d,[]);days.get(d).push(r)}
 let xp=0
 for(const [d,list] of days){
  const ml=sum(list.filter(water),'ml'),meals=list.filter(meal)
  xp+=Math.floor(Math.min(ml,goalMl())/100)+Math.min(meals.length,4)*10+(ml>=goalMl()?30:0)+(meals.length>=2&&!list.some(r=>r.fast)?20:0)+missionsOf(d,list).filter(m=>m.done).length*25+Math.min(5,list.filter(r=>r.kind==='check').length)*5
 }
 const lv=Math.floor(Math.sqrt(xp/60))+1
 return {xp,lv,from:60*(lv-1)**2,to:60*lv**2,missions:missionsOf(day,days.get(day)||[])}
}
const WEAR=[['','Sem nada',1,''],
 ['bone','Boné',2,'<path fill="#f2553d" d="M70 90Q72 34 122 34Q170 36 176 88Q124 70 70 90Z"/><path fill="#c93a27" d="M164 80q44 0 60 20q-30-6-58 2Z"/><circle cx="122" cy="36" r="7" fill="#c93a27"/>'],
 ['oculos','Óculos escuros',3,'<g fill="#14213d"><rect x="72" y="131" width="46" height="28" rx="12"/><rect x="132" y="131" width="46" height="28" rx="12"/><path d="M116 140h18v6h-18Z"/></g><path stroke="#fff" stroke-width="4" d="M82 139l10-2M142 139l10-2"/>'],
 ['laco','Laço',4,'<g fill="#ff5c93"><path d="M86 70L48 48q-8 24 2 46Z"/><path d="M86 70l38-22q8 24-2 46Z"/><circle cx="86" cy="71" r="12" fill="#e23a74"/></g>'],
 ['coroa','Coroa',6,'<path fill="#ffc531" stroke="#c98a00" stroke-width="5" stroke-linejoin="round" d="M80 70L70 22l30 22 22-34 22 34 30-22-10 48Q122 54 80 70Z"/><circle cx="122" cy="48" r="7" fill="#f2553d"/>'],
 ['fones','Fones',8,'<path fill="none" stroke="#2b2d42" stroke-width="11" d="M50 152Q46 56 122 50Q198 56 196 152"/><g fill="#8b6cff"><rect x="34" y="132" width="30" height="52" rx="14"/><rect x="184" y="132" width="30" height="52" rx="14"/></g>'],
 ['cartola','Cartola',10,'<g fill="#1d1f33"><rect x="86" y="4" width="72" height="60" rx="6"/><rect x="62" y="56" width="120" height="14" rx="7"/></g><path fill="#f2553d" d="M86 42h72v12H86Z"/>']]
const SKINS=[['','Oceano',1],['menta','Menta',2],['uva','Uva',4],['sol','Pôr do sol',5],['noite','Galáxia',7]]
const gotinha=(wear=prefs().wear,cls='')=>'<svg class="gotinha '+cls+'" viewBox="0 0 256 256" aria-hidden="true"><image href="mascote.svg" width="256" height="256"/>'+(WEAR.find(w=>w[0]===(wear||''))||WEAR[0])[3]+'</svg>'
function speech(){
 const ml=waterOn(day),h=new Date().getHours(),goal=goalMl()
 if(ml>=goal)return 'Meta batida! Estou flutuando de felicidade.'
 if(!ml)return h<12?'Bom dia! Bora começar com um copo?':'Ei, ainda não bebemos nada hoje…'
 if(ml>=goal*.7)return 'Falta pouco: só '+(goal-ml)+' ml!'
 return h>=17?'O dia está acabando, me ajuda a encher?':'Boa! Continua assim.'
}
const bar=(v,max)=>'<div class="xp"><i style="width:'+Math.min(100,100*v/max)+'%"></i></div>'
function buddy(){
 const g=game(),done=g.missions.filter(m=>m.done).length
 return '<button class="buddy" data-a="pet">'+gotinha()+'<span><b>Nível '+g.lv+'</b><small>'+speech()+'</small>'+bar(g.xp-g.from,g.to-g.from)+'<small>Missões de hoje: '+done+' de 3</small></span>'+icon('chevron-right')+'</button>'
}
function pet(){
 const g=game()
 return '<section class="stage"><p class="bubble">'+speech()+'</p>'+gotinha(prefs().wear,'big')+'<h2>Nível '+g.lv+'</h2>'+bar(g.xp-g.from,g.to-g.from)+'<p>'+(g.to-g.xp)+' pontos para o nível '+(g.lv+1)+'</p></section>'
 +'<h2>Missões de hoje</h2>'+g.missions.map(m=>'<section class="mission'+(m.done?' done':'')+'"><b>'+(m.done?'✓ ':'')+m.name+'</b><span>+25</span>'+bar(m.v,m.max)+'</section>').join('')
 +'<h2>Guarda-roupa</h2><div class="shop">'+WEAR.map(([id,name,lv])=>'<button data-a="wear:'+id+'" class="'+((prefs().wear||'')===id?'on':'')+(g.lv<lv?' locked':'')+'">'+gotinha(id)+'<b>'+name+'</b><small>'+(g.lv<lv?'Nível '+lv:(prefs().wear||'')===id?'Usando':'Usar')+'</small></button>').join('')+'</div>'
 +'<h2>Cores do app</h2><div class="shop">'+SKINS.map(([id,name,lv])=>'<button data-a="skin:'+id+'" class="'+((prefs().skin||'')===id?'on':'')+(g.lv<lv?' locked':'')+'"><i class="swatch '+(id||'mar')+'"></i><b>'+name+'</b><small>'+(g.lv<lv?'Nível '+lv:(prefs().skin||'')===id?'Usando':'Usar')+'</small></button>').join('')+'</div>'
 +'<p>Pontos: 1 a cada 100 ml até a meta, 10 por refeição, 30 por meta batida, 20 por dia sem fast food e 25 por missão e 5 por hábito feito (até 5 por dia).</p>'
}
function levelUp(){
 if(!rows.some(r=>r.at))return
 const g=game();let seen=0;try{seen=+localStorage.getItem('gota-nivel')||0;localStorage.setItem('gota-nivel',g.lv)}catch{}
 if(!seen||g.lv<=seen||modal.open)return
 const won=[...WEAR,...SKINS].filter(x=>x[2]>seen&&x[2]<=g.lv).map(x=>x[1])
 sheet('Nível '+g.lv+'!','<div class="stage">'+gotinha(prefs().wear,'big')+'<p>'+(won.length?'Você desbloqueou: <b>'+won.join(', ')+'</b>':'A gotinha cresceu com você.')+'</p></div>')
 confetti()
}
/* ---------- Deslizes e hábitos ---------- */
const slipped=r=>r.kind==='slip'
const WHY=['Fome','Ansiedade ou estresse','Tédio','Cansaço','Evento social','Não me planejei','Vontade','Outro']
function slip(r={}){
 sheet(r.id?'Editar deslize':'Registrar deslize','<label>O que aconteceu?<input name="what" required pattern=".*[^ ].*" autocomplete="off" placeholder="Ex.: doce depois do almoço" value="'+esc(r.what)+'"></label><label>Por quê?<select name="why">'+WHY.map(w=>'<option '+(r.why===w?'selected':'')+'>'+w+'</option>').join('')+'</select></label><label>O que posso fazer na próxima? (opcional)<input name="plan" autocomplete="off" value="'+esc(r.plan)+'"></label><label>Data e hora<input type="datetime-local" name="at" required max="'+day+'T23:59" value="'+(r.at||stamp())+'"></label>'+(r.id?btn('del:'+r.id,'Apagar registro','link'):''),v=>put({...v,id:r.id,kind:'slip'}))
}
function ranking(title,list){
 const count=new Map
 for(const k of list)count.set(k,(count.get(k)||0)+1)
 const top=[...count].sort((a,b)=>b[1]-a[1]).slice(0,4)
 return '<h3>'+title+'</h3>'+top.map(([k,n])=>'<div class="rank"><span>'+esc(k)+'</span><b>'+n+'×</b>'+bar(n,top[0][1])+'</div>').join('')
}
function slips(){
 const all=rows.filter(slipped), recent=all.filter(r=>r.at.slice(0,10)>=shift(day,-29))
 const last=all.find(r=>r.at.slice(0,10)<=day), since=last?Math.round((new Date(day+'T12:00')-new Date(last.at.slice(0,10)+'T12:00'))/864e5):null
 const period=r=>{const h=+r.at.slice(11,13);return h<5?'Madrugada':h<12?'Manhã':h<18?'Tarde':'Noite'}
 const plans=all.filter(r=>r.plan?.trim()).slice(0,3)
 return '<section class="counter"><b>'+(since===null?'–':since)+'</b><div><strong>'+(since===1?'dia':'dias')+' desde o último deslize</strong><small>'+(since===null?'Nenhum deslize registrado.':'Registrar é o que mostra o padrão.')+'</small></div></section>'
 +btn('slip',icon('plus')+'Registrar deslize','primary wide')
 +(recent.length?'<section><h2>Seu padrão em 30 dias</h2>'+ranking('Por quê',recent.map(r=>r.why))+ranking('Quando',recent.map(period))+'</section>':'')
 +(plans.length?'<section><h2>Seus combinados</h2>'+plans.map(r=>'<p class="plan">'+esc(r.plan)+'<small>depois de: '+esc(r.what)+'</small></p>').join('')+'</section>':'')
 +(all.length?'<h2>Últimos deslizes</h2>'+all.slice(0,8).map(r=>btn('edit:'+r.id,icon('x')+'<span>'+esc(r.what)+'<small>'+br(r.at).slice(0,5)+' · '+esc(r.why)+'</small></span>'+icon('chevron-right'),'row')).join(''):'')
 +'<h2>Fast food</h2>'
}
const habits=()=>rows.filter(r=>r.kind==='habit').sort((a,b)=>String(a.since).localeCompare(String(b.since)))
const checkId=(h,d)=>'c-'+h+'-'+d
const did=(h,d)=>rows.some(r=>r.id===checkId(h,d))
function habitStreak(h){let d=did(h,day)?day:shift(day,-1),n=0;while(did(h,d)){n++;d=shift(d,-1)}return n}
function habitChips(){
 const list=habits()
 if(!list.length)return btn('habit',icon('plus')+'Criar um hábito para acompanhar','link')
 return '<h2>Hábitos de '+dayName(sel)+'</h2><div class="chips">'+list.map(h=>btn('check:'+h.id,(did(h.id,sel)?'✓ ':'')+esc(h.name),did(h.id,sel)?'on':'')).join('')+'</div>'
}
function habitBoard(){
 const week=[...Array(7)].map((_,i)=>shift(day,i-6))
 return '<section><h2>Meus hábitos</h2>'+habits().map(h=>{const n=habitStreak(h.id);return '<div class="habit"><b>'+esc(h.name)+'</b><small>'+(n?n+(n===1?' dia seguido':' dias seguidos'):'Comece hoje')+'</small>'+btn('drop:'+h.id,icon('x'),'plain')+'<div class="dots">'+week.map(d=>'<button data-a="check:'+h.id+':'+d+'" class="'+(did(h.id,d)?'on':'')+'" aria-label="'+esc(h.name)+' em '+br(d)+'" aria-pressed="'+did(h.id,d)+'">'+d.slice(8)+'</button>').join('')+'</div></div>'}).join('')+btn('habit',icon('plus')+'Novo hábito','row')+'</section>'
}
function habit(){
 sheet('Novo hábito','<label>Qual hábito?<input name="name" required maxlength="40" pattern=".*[^ ].*" list="ideas" autocomplete="off"></label><datalist id="ideas">'+['Treinar','Dormir antes das 23h','Comer fruta','Caminhar','Ler 10 páginas','Sem doce'].map(x=>'<option value="'+x+'">').join('')+'</datalist>',v=>put({kind:'habit',name:v.name.trim(),at:'',since:now()}))
}
function hydration(){
 const all=onDay(sel).filter(liquid), list=all.filter(water), others=new Map, total=sum(list,'ml'), goal=+prefs().goal, pct=goal?Math.round(total/goal*100):0, n=streak(goal)
 for(const r of all)if(!water(r))others.set(r.drink,(others.get(r.drink)||0)+r.ml)
 const fill=Math.min(100,goal?pct:Math.round(total/20))
 const line=!goal?'Defina uma meta para encher a garrafa.':total>=goal?'Meta batida. Mandou bem!':'Faltam '+(goal-total).toLocaleString('pt-BR')+' ml'+(sel===day?' hoje.':'.')
 return buddy()+dayNav()+weekStrip()+'<section class="hero"><div><div class="amount">'+total.toLocaleString('pt-BR')+'<small> ml</small></div><p>'+line+'</p>'+btn('goal',icon('target')+(goal?pct+'% de '+goal+' ml':'Definir meta'),'chip')+(n>1?'<p class="fire">'+n+' dias seguidos na meta</p>':'')+'</div><div class="bottle" aria-hidden="true"><div class="liquid" style="height:'+level+'%" data-to="'+fill+'">'+gotinha()+'</div></div></section>'
 +habitChips()+'<div class="quick">'+cups().map(v=>btn('water:'+v,icon('glass-water')+'+'+v+' ml')).join('')+btn('drink',icon('sliders-horizontal')+'Outro')+'</div>'+'<div class="tools">'+btn('cups','Mudar tamanhos dos copos','link')+btn('remind','Criar lembretes','link')+'</div>'+(others.size?'<h2>Outras bebidas</h2><div class="favs">'+[...others].map(([d,ml])=>'<span>'+esc(d)+' · '+ml+' ml</span>').join('')+'</div><small>Não contam na meta de água.</small>':'')+'<h2>Goles de '+dayName(sel)+'</h2>'+historyList(all)
}
function historyList(list){
 return list.map(r=>btn('edit:'+r.id,(r.photo?'<img class="thumb" data-photo="'+esc(r.photo)+'" alt="">':icon(water(r)?'droplet':r.kind==='drink'?'glass-water':r.fast?'hamburger':'utensils'))+'<span>'+esc(water(r)?r.ml+' ml':r.kind==='drink'?r.drink+' · '+r.ml+' ml':r.name)+'<small>'+r.at.slice(11,16)+esc(liquid(r)?'':' · '+r.type+(r.place?' · '+r.place:''))+'</small></span>'+icon('chevron-right'),'row')).join('')||'<aside>'+icon('plus')+'<span>Sem registros até agora</span></aside>'
}
function food(r={}){
 const known=k=>[...new Set(rows.filter(meal).map(x=>x[k]?.trim()).filter(Boolean))].slice(0,40).map(v=>'<option value="'+esc(v)+'">').join('')
 sheet(r.id?'Editar refeição':'Nova refeição','<label>O que você comeu?<input name="name" list="names" autocomplete="off" required pattern=".*[^ ].*" value="'+esc(r.name)+'"><datalist id="names">'+known('name')+'</datalist></label><label>Refeição<select name="type">'+['Café da manhã','Almoço','Lanche','Jantar','Ceia','Outra'].map(t=>'<option '+(r.type===t?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label>Data e hora<input required type="datetime-local" name="at" max="'+now()+'" value="'+esc(r.at||stamp())+'"></label><label class="check"><input type="checkbox" name="fast" '+(r.fast?'checked':'')+'> Fast food</label><div id="extra"><label>Lugar<input name="place" list="places" autocomplete="off" value="'+esc(r.place)+'"><datalist id="places">'+known('place')+'</datalist></label><label>Item<input name="item" value="'+esc(r.item)+'"></label><label>Valor em R$<input inputmode="decimal" name="cost" pattern="[0-9]+([,.][0-9]{1,2})?" value="'+esc(r.cost)+'"></label></div><label>Observação<textarea name="note">'+esc(r.note)+'</textarea></label><label>Foto opcional<input type="file" accept="image/*" name="file"></label>'+(r.photo?'<img id="preview" alt="Foto da refeição"><label class="check"><input type="checkbox" name="remove"> Remover foto</label>':'')+'<label class="check"><input type="checkbox" name="fav" '+(r.fav?'checked':'')+'> Favorita</label>'+(r.id?btn('del:'+r.id,'Apagar registro','danger'):''),async ({file,remove,...v})=>{
 if(!v.fast)deleteFields(v)
 else if(v.cost)v.cost=v.cost.replace(',','.')
 const photo=file.size?await upload(file):remove?'':r.photo
 await put({...v,id:r.id,kind:'meal',photo})
 if(r.photo&&photo!==r.photo)await erase(r.photo)
 })
 const fast=$('[name=fast]')
 ;(fast.onchange=()=>{$('#extra').hidden=!fast.checked})()
 if(r.photo)showPhoto(r.photo).catch(()=>toast('Foto indisponível'))
}
function deleteFields(v){delete v.place;delete v.item;delete v.cost}
function meals(){
 const fav=[...new Map(rows.filter(r=>meal(r)&&r.fav).map(r=>[r.name.trim().toLocaleLowerCase(),r])).values()]
 const list=onDay(sel).filter(meal).reverse(), main4=['Café da manhã','Almoço','Lanche','Jantar']
 const older=new Map
 for(const r of rows)if(meal(r)&&r.at.slice(0,10)<sel){const d=r.at.slice(0,10);older.set(d,[...older.get(d)||[],r])}
 const slot=t=>{const mine=list.filter(r=>r.type===t);return '<li class="'+(mine.length?'done':'')+'"><h3>'+t+'</h3>'+(mine.length?historyList(mine):'')+btn('slot:'+t,icon('plus')+(mine.length?'Adicionar outro':'Registrar'),'link')+'</li>'}
 const extra=[...new Set(list.map(r=>r.type))].filter(t=>!main4.includes(t))
 return dayNav()+'<ol class="plate">'+[...main4,...extra].map(slot).join('')+'</ol>'+btn('food',icon('plus')+' Outra refeição','primary')+(fav.length?'<h2>Repetir com um toque</h2><div class="favs">'+fav.map(r=>btn('repeat:'+r.id,icon('star')+'<span>'+esc(r.name)+'</span>')).join('')+'</div>':'')+(older.size?'<h2>Dias anteriores</h2>'+[...older].slice(0,10).map(([d,l])=>'<small class="when">'+br(d)+'</small>'+historyList(l)).join(''):'')
}
/* calendário do mês atual; toque num dia para abrir */
function calendar(target,paintDay){
 const first=new Date(day.slice(0,7)+'-01T12:00'), last=new Date(first.getFullYear(),first.getMonth()+1,0).getDate()
 return '<div class="cal">'+[...'DSTQQSS'].map(x=>'<small>'+x+'</small>').join('')+'<span></span>'.repeat(first.getDay())+[...Array(last)].map((_,i)=>{const d=day.slice(0,8)+pad(i+1);if(d>day)return '<span class="future">'+(i+1)+'</span>';const [cls,style]=paintDay(d);return '<button data-a="open:'+d+':'+target+'" class="'+cls+(d===day?' now':'')+'" style="'+style+'" aria-label="'+br(d)+'">'+(i+1)+'</button>'}).join('')+'</div>'
}
/* maior sequência de dias sem fast food desde o primeiro registro */
function fastRecord(){
 const all=rows.filter(meal).map(r=>r.at.slice(0,10)).sort()
 if(!all.length)return 0
 const bad=new Set(rows.filter(r=>r.fast).map(r=>r.at.slice(0,10)))
 let best=0,n=0
 for(let d=all[0];d<=day;d=shift(d,1)){n=bad.has(d)?0:n+1;best=Math.max(best,n)}
 return best
}
function fastSummary(){
 const fast=rows.filter(r=>r.fast), last=fast.find(r=>r.at.slice(0,10)<=day)
 const since=last?Math.round((new Date(day+'T12:00')-new Date(last.at.slice(0,10)+'T12:00'))/864e5):null
 const d=new Date(day+'T12:00');d.setDate(0);const prev=date(d).slice(0,7)
 const cost=m=>sum(fast.filter(r=>r.at.startsWith(m)),'cost')
 return '<section class="counter"><b>'+(since===null?'–':since)+'</b><div><strong>'+(since===1?'dia':'dias')+' sem fast food</strong><small>'+(since===null?'Nenhum fast food registrado.':'Seu recorde: '+fastRecord()+' dias')+'</small></div></section>'
 +'<div class="facts"><section><b>'+money(cost(day.slice(0,7)))+'</b><small>gasto neste mês</small></section><section><b>'+money(cost(prev))+'</b><small>no mês anterior</small></section></div>'
 +'<section><h2>Seu mês</h2>'+calendar(1,d=>{const l=onDay(d).filter(meal);return [l.some(r=>r.fast)?'bad':l.length?'good':'','']})+'<small>Verde: sem fast food. Laranja: teve. Sem cor: nada registrado.</small></section>'
}
function period(m){
 const d=new Date(day+'T12:00')
 if(m)d.setDate(1)
 else d.setDate(d.getDate()-(d.getDay()+6)%7)
 const days=[]
 while(date(d)<=day){days.push(date(d));d.setDate(d.getDate()+1)}
 return days.map(key=>rows.filter(r=>r.at.startsWith(key)))
}
const br=d=>d.slice(0,10).split('-').reverse().join('/')
const shift=(d,n)=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()+n);return date(x)}
const dayName=d=>d===day?'hoje':d===shift(day,-1)?'ontem':br(d).slice(0,5)
const stamp=()=>sel+now().slice(10)
const dayNav=()=>'<div class="days">'+btn('prev','‹')+'<label><span>'+(sel===day?'Hoje':sel===shift(day,-1)?'Ontem':br(sel))+'</span><input type="date" id="pick" aria-label="Escolher dia" max="'+day+'" value="'+sel+'"></label>'+btn('next','›',sel===day?'off':'')+'</div>'
function toast(text,undo){
 $('.toast')?.remove()
 const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=text
 if(undo){const b=document.createElement('button');b.textContent='Desfazer';b.onclick=()=>{t.remove();run(undo)};t.append(b)}
 ;(modal.open?modal:document.body).append(t);setTimeout(()=>t.remove(),5000)
}
/* dias seguidos batendo a meta; hoje ainda em aberto não quebra a sequência */
function streak(goal){
 if(!goal)return 0
 const hit=d=>sum(onDay(d).filter(water),'ml')>=goal
 let d=hit(day)?day:shift(day,-1),n=0
 while(hit(d)){n++;d=shift(d,-1)}
 return n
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
/* lembretes pelo calendário do celular: funcionam com o app fechado */
function reminders(){
 sheet('Lembretes de água','<p>Gera um arquivo para o calendário do celular, com um aviso por horário, todos os dias.</p><label>Primeiro<input type="time" name="from" required value="09:00"></label><label>Último<input type="time" name="to" required value="21:00"></label><label>Repetir a cada<select name="every"><option value="60">1 hora</option><option value="120" selected>2 horas</option><option value="180">3 horas</option></select></label><p>Para apagar depois com facilidade, salve em um calendário separado chamado Gota.</p>',v=>{
  const min=t=>+t.slice(0,2)*60 + +t.slice(3,5), events=[]
  if(min(v.to)<min(v.from))throw new Error('O último horário precisa ser depois do primeiro.')
  for(let m=min(v.from);m<=min(v.to);m+=+v.every){
   const t=date().replaceAll('-','')+'T'+pad(Math.floor(m/60))+pad(m%60)+'00'
   events.push('BEGIN:VEVENT','UID:gota-'+pad(Math.floor(m/60))+pad(m%60)+'@gota','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART:'+t,'DURATION:PT5M','RRULE:FREQ=DAILY','SUMMARY:Beber água 💧','URL:'+location.href.split('#')[0],'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Beber água','TRIGGER:PT0M','END:VALARM','END:VEVENT')
  }
  download('gota-lembretes.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Gota//PT',...events,'END:VCALENDAR'].join('\r\n'))
  modal.close()
 })
 modal.querySelector('[type=submit]').textContent='Gerar lembretes'
}
function download(name,type,text){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function weekData(back){
 const days=[...Array(7)].map((_,i)=>shift(day,-i-back)), list=days.flatMap(onDay), wet=days.map(waterOn).filter(Boolean), goal=+prefs().goal
 return {avg:wet.length?Math.round(wet.reduce((a,b)=>a+b,0)/wet.length):0,hits:goal?days.filter(d=>waterOn(d)>=goal).length:0,fast:list.filter(r=>r.fast).length,cost:sum(list.filter(r=>r.fast),'cost'),soda:sum(list.filter(r=>r.drink==='Refrigerante'),'ml'),slips:list.filter(slipped).length,habits:list.filter(r=>r.kind==='check').length}
}
function weekly(){
 const a=weekData(0),b=weekData(7)
 const line=(label,now,before,fmt,more)=>{const d=now-before;return '<li><span>'+label+'</span><b>'+fmt(now)+'</b><small class="'+(d?(d>0)===more?'up':'down':'')+'">'+(d?(d>0?'+':'−')+fmt(Math.abs(d)):'igual')+'</small></li>'}
 const n=v=>String(v), ml=v=>v+' ml'
 return '<section><h2>Últimos 7 dias</h2><ul class="week-sum">'+line('Média de água',a.avg,b.avg,ml,true)+line('Dias na meta',a.hits,b.hits,n,true)+line('Deslizes registrados',a.slips,b.slips,n,false)+line('Hábitos feitos',a.habits,b.habits,n,true)+line('Fast food',a.fast,b.fast,n,false)+line('Gasto com fast food',a.cost,b.cost,money,false)+line('Refrigerante',a.soda,b.soda,ml,false)+'</ul><small>A coluna da direita compara com os 7 dias anteriores.</small>'+btn('share','Compartilhar resumo','link')+'</section>'
}
async function share(){
 const a=weekData(0), text='Minha semana no Gota: média de '+a.avg+' ml de água, '+a.hits+' dias na meta e '+a.fast+' fast food.'
 try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('Resumo copiado')}}catch(e){if(e.name!=='AbortError')throw e}
}
function awards(){
 const goal=+prefs().goal, days=[...new Set(rows.filter(water).map(r=>r.at.slice(0,10)))].sort()
 const hits=goal?days.filter(d=>waterOn(d)>=goal):[]
 let best=0,n=0,prev=''
 for(const d of hits){n=prev&&shift(prev,1)===d?n+1:1;prev=d;best=Math.max(best,n)}
 const all=[['droplet','Primeiro gole',rows.filter(water).length,1],['target','Meta batida',hits.length,1],['star','3 dias seguidos',best,3],['star','Semana perfeita',best,7],['glass-water','50 litros',Math.floor(sum(rows.filter(water),'ml')/1000),50],['utensils','30 refeições',rows.filter(meal).length,30],['hamburger','7 dias sem fast food',fastRecord(),7],['target','30 metas',hits.length,30]]
 const won=all.filter(a=>a[2]>=a[3]).length
 return '<section><h2>Conquistas '+won+'/'+all.length+'</h2><div class="awards">'+all.map(([i,t,v,max])=>'<div class="'+(v>=max?'won':'')+'">'+icon(i)+'<b>'+t+'</b><small>'+(v>=max?'Conquistada':v+' de '+max)+'</small></div>').join('')+'</div></section>'
}
function dashboard(){
 const t=onDay(day),days=period(month)
 function chart(name,fn){
 const values=days.map(fn),max=Math.max(1,...values)
 return '<section class="chart"><h2>'+icon(name==='Refeições'?'utensils':name==='Fast food'?'hamburger':'droplet')+name+'</h2><small>Total '+sum(values.map(x=>({x})),'x')+' · até hoje</small><div class="bars">'+values.map((v,i)=>'<div><small>'+v+'</small><em style="height:'+85*v/max+'px"></em><small>'+ (month?i+1:['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i])+'</small></div>').join('')+'</div></section>'
 }
 return habitBoard()+weekly()+awards()+'<section><h2>Água no mês</h2>'+calendar(0,d=>{const p=Math.min(1,waterOn(d)/(+prefs().goal||2000));return [p>=1?'full':'',p&&p<1?'background:rgba(34,138,249,'+(.12+p*.4).toFixed(2)+')':'']})+'<small>Quanto mais azul, mais água. Toque num dia para abrir.</small></section>'+'<section class="sea"><b>Hoje</b><h2>'+sum(t.filter(water),'ml')+' ml · '+t.filter(meal).length+(t.filter(meal).length===1?' refeição':' refeições')+'</h2>'+t.filter(r=>r.fast).length+' fast food · '+money(sum(t,'cost'))+'</section><div class="switch">'+btn('week','Semana',month?'':'active')+btn('month','Mês',month?'active':'')+'</div>'+chart('Água (ml)',d=>sum(d.filter(water),'ml'))+chart('Refeições',d=>d.filter(meal).length)+chart('Fast food',d=>d.filter(r=>r.fast).length)+btn('export','Baixar meus registros (planilha)','row')
}
function exportCsv(){
 const cell=v=>{let t=String(v??'');if(/^[=+\-@]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'}
 const lines=[['Data','Hora','Tipo','Água (ml)','Refeição','O que comeu','Fast food','Lugar','Valor (R$)','Observação'],...rows.filter(r=>liquid(r)||meal(r)||slipped(r)).map(r=>[br(r.at),r.at.slice(11,16),water(r)?'Água':r.kind==='drink'?r.drink:slipped(r)?'Deslize':'Refeição',r.ml,r.type,r.name||r.what,r.fast?'Sim':'',r.place,String(r.cost??'').replace('.',','),r.note||[r.why,r.plan].filter(Boolean).join(' · ')])]
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(l=>l.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.download='gota-'+day+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
function splash(){
 const b=$('.bottle');if(!b||calm())return
 for(let i=0;i<9;i++){const d=document.createElement('span');d.className='drop';d.style.cssText='left:'+(12+Math.random()*76)+'%;animation-delay:'+i*45+'ms';b.append(d);setTimeout(()=>d.remove(),1300)}
 b.classList.add('splash');navigator.vibrate?.(15)
}
function confetti(){
 if(calm())return
 const box=document.createElement('div');box.className='confetti';box.setAttribute('aria-hidden','true')
 const colors=['#228af9','#0fbf9f','#ffc13d','#ff6b8b','#8b6cff']
 for(let i=0;i<70;i++){const c=document.createElement('i');c.style.cssText='left:'+Math.random()*100+'%;background:'+colors[i%5]+';animation-delay:'+Math.random()*.5+'s;--x:'+(Math.random()*160-80)+'px';box.append(c)}
 document.body.append(box);setTimeout(()=>box.remove(),3200)
}
let shown=0
function countUp(){
 const el=$('.hero .amount');if(!el)return
 const to=sum(onDay(sel).filter(water),'ml'), from=shown;shown=to
 if(from===to||calm())return
 const start=performance.now(), node=el.firstChild
 const step=t=>{const k=Math.min(1,(t-start)/700);node.textContent=Math.round(from+(to-from)*(1-(1-k)**3)).toLocaleString('pt-BR');if(k<1&&node.isConnected)requestAnimationFrame(step)}
 node.textContent=from.toLocaleString('pt-BR');requestAnimationFrame(step)
}
function enter(dir){
 if(calm())return
 main.animate([{opacity:0,transform:'translateX('+dir*40+'px)'},{opacity:1,transform:'none'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'})
}
/* arraste para o lado para trocar de dia */
let touch=null
main.addEventListener('touchstart',e=>touch=e.target.closest('input,.bars,.cal')?null:e.touches[0],{passive:true})
main.addEventListener('touchend',e=>{
 if(!touch||page>1||!$('.days'))return
 const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY
 if(Math.abs(dx)<70||Math.abs(dy)>50)return
 if(dx>0){sel=shift(sel,-1);draw();enter(-1)}else if(sel<day){sel=shift(sel,1);draw();enter(1)}
},{passive:true})
function draw(){
 if(sel===day)sel=date()
 day=date()
 $('h1').textContent=['Água','Alimentação','Dieta','Evolução','Gotinha'][page]
 $('#date').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})
 document.body.classList.remove('login');document.body.dataset.page=page;document.body.dataset.skin=prefs().skin||'';main.innerHTML=[hydration,meals,()=>slips()+fastSummary()+stats(false)+stats(true)+btn('limit','Ajustar limite semanal','row')+'<p>Contamos dias com refeições registradas e somamos apenas valores informados.</p>',dashboard,pet][page]()
 $('nav').innerHTML=['Água','Refeições','','Dieta','Evolução'].map((t,i)=>btn(t?'page:'+(i>2?i-1:i):'add',icon(['droplet','utensils','plus','hamburger','chart-column'][i])+t,t?(i===(page>=2?page+1:page)?'active':''):'add')).join('')
 const tank=$('.liquid')
 if(tank){level=+tank.dataset.to;requestAnimationFrame(()=>requestAnimationFrame(()=>tank.style.height=level+'%'))}
 countUp()
 levelUp()
 for(const img of main.querySelectorAll('[data-photo]'))photoURL(img.dataset.photo).then(u=>img.src=u).catch(()=>{})
 const pick=$('#pick');if(pick)pick.onchange=()=>{if(pick.value&&pick.value<=day){sel=pick.value;draw()}}
 paint()
}
async function run(fn){
 if(busy)return
 busy=true
 try{await fn()}catch(e){toast('Não foi possível concluir. '+e.message)}finally{busy=false}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]')
 if(!b)return
 const [a,id]=b.dataset.a.split(':'),r=rows.find(x=>x.id===id)
 run(async()=>{
 switch(a){
 case 'page':{const dir=+id>=page?1:-1;page=+id;sel=day;shown=0;draw();scrollTo(0,0);enter(dir);break}
 case 'theme':localStorage.theme=document.body.dataset.theme=document.body.dataset.theme==='dark'?'light':'dark';break
 case 'close':modal.close();break
 case 'add':sheet('Adicionar',btn('drink',icon('droplet')+' Água','row')+btn('food',icon('utensils')+' Refeição','row')+btn('slip',icon('x')+' Deslize na dieta','row')+btn('habit',icon('star')+' Novo hábito','row'));break
 case 'goal':sheet('Meta diária',number('goal','Água em ml',prefs().goal,false),v=>put({...prefs(),...v}));break
 case 'limit':sheet('Limite semanal',number('limit','Visitas por semana (vazio desativa)',prefs().limit,false),v=>put({...prefs(),...v}));break
 case 'water':{const w={kind:'water',ml:+id,at:stamp()},goal=+prefs().goal,before=waterOn(sel);await put(w);splash()
 $('[data-a="edit:'+w.id+'"]')?.classList.add('fresh')
 if(goal&&before<goal&&waterOn(sel)>=goal){confetti();toast('Meta batida!',()=>put(w,true))}else toast('+'+id+' ml adicionados',()=>put(w,true));break}
 case 'prev':sel=shift(sel,-1);draw();enter(-1);break
 case 'next':if(sel<day){sel=shift(sel,1);draw();enter(1)}break
 case 'export':exportCsv();break
 case 'pet':page=4;draw();scrollTo(0,0);enter(1);break
 case 'wear':case 'skin':{const list=a==='wear'?WEAR:SKINS,item=list.find(x=>x[0]===(id||''));if(game().lv<item[2]){toast('Libera no nível '+item[2]);break}await put({...prefs(),[a]:id||''});break}
 case 'go':sel=id;draw();break
 case 'open':sel=id;page=+b.dataset.a.split(':')[2];draw();scrollTo(0,0);break
 case 'slot':food({type:id});break
 case 'cups':sheet('Tamanhos dos copos','<label>Três valores em ml, separados por vírgula<input name="cups" required inputmode="text" pattern="\\s*\\d{2,4}\\s*,\\s*\\d{2,4}\\s*,\\s*\\d{2,4}\\s*" value="'+cups().join(', ')+'"></label>',v=>put({...prefs(),...v}));break
 case 'drink':drink();break
 case 'food':food();break
 case 'repeat':{const c={...r,id:null,at:stamp(),fav:false,photo:null};await put(c);toast(r.name+' registrado',()=>put(c,true));break}
 case 'edit':slipped(r)?slip(r):liquid(r)?drink(r):food(r);break
 case 'slip':slip();break
 case 'habit':habit();break
 case 'check':{const d=b.dataset.a.split(':')[2]||sel,c=rows.find(x=>x.id===checkId(id,d));await put(c||{id:checkId(id,d),kind:'check',habit:id,at:d+'T12:00'},!!c);break}
 case 'drop':if(confirm('Remover o hábito "'+r.name+'"?'))await put(r,true);break
 case 'remind':reminders();break
 case 'share':await share();break
 case 'del':if(confirm('Apagar este registro?')){await put(r,true);if(r.photo)await erase(r.photo)}break
 case 'week':case 'month':month=a==='month';draw();break
 case 'logout':{
 await flush()
 if(Object.keys(queue()).length&&!confirm('Há registros ainda não enviados. Eles ficam guardados neste aparelho até você entrar de novo. Sair assim mesmo?'))break
 await check(db.auth.signOut({scope:'local'}));localStorage.removeItem(cacheKey());localStorage.removeItem('gota-user');location.reload()
 }
 }
 })
})
document.body.dataset.theme=localStorage.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')
const local=location.protocol==='file:', table='gota_diario'
let db,bucket,user
async function check(request){const {data,error}=await request;if(error)throw error;return data}
/* Salva primeiro no aparelho e envia em seguida; o que não for enviado fica na fila. */
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
const cacheKey=()=>'gota-cache-'+user, queueKey=()=>'gota-fila-'+user
const queue=()=>read(queueKey(),{})
const keepCache=()=>{try{localStorage.setItem(cacheKey(),JSON.stringify(rows))}catch{}}
const merge=(list,q)=>[...list.filter(r=>!(r.id in q)),...Object.values(q).filter(Boolean)]
async function put(r,del=false){
 r.id ||=crypto.randomUUID()
 const next=rows.filter(x=>x.id!==r.id)
 if(!del)next.unshift(r)
 if(local)localStorage.gota=JSON.stringify(next)
 else{
 try{localStorage.setItem(queueKey(),JSON.stringify({...queue(),[r.id]:del?null:r}))}
 catch{throw new Error('Sem espaço no aparelho. Conecte-se à internet ou remova a foto.')}
 }
 rows=next
 if(!local)keepCache()
 modal.close()
 render()
 if(!local)flush()
}
let sending=null
function flush(){return sending||=send().finally(()=>{sending=null;status()})}
async function send(){
 if(!user||!navigator.onLine)return
 try{
 if((await check(db.auth.getSession())).session?.user.id!==user)return
 for(;;){
 const [id,entry]=Object.entries(queue())[0]||[]
 if(!id)return
 let sent=entry
 if(!entry)await check(db.from(table).delete().eq('id',id))
 else{
 if(entry.photo?.startsWith('data:')){
 const path=user+'/'+id+'.jpg'
 await check(bucket.upload(path,await (await fetch(entry.photo)).blob(),{upsert:false}).then(x=>x.error&&/exist|duplicate/i.test(x.error.message)?{data:true}:x))
 sent={...entry,photo:path}
 }
 await check(db.from(table).upsert({id,owner:user,entry:sent}).select().single())
 }
 const q=queue()
 if(JSON.stringify(q[id])===JSON.stringify(entry)){
 delete q[id];localStorage.setItem(queueKey(),JSON.stringify(q))
 if(sent!==entry){rows=rows.map(x=>x.id===id?sent:x);keepCache()}
 }else if(sent!==entry&&q[id]?.photo===entry.photo){q[id].photo=sent.photo;localStorage.setItem(queueKey(),JSON.stringify(q))}
 }
 }catch(e){console.warn('Envio adiado:',e.message)}
}
function status(){
 if(local||!user)return
 const n=Object.keys(queue()).length, off=!navigator.onLine
 $('#mode').textContent=n?(off?'Sem internet. ':'')+n+(n===1?' registro aguardando envio.':' registros aguardando envio.'):off?'Sem internet. Pode registrar normalmente.':''
}
function render(){rows.sort((a,b)=>b.at.localeCompare(a.at));draw()}
async function upload(file){
 const pic=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(pic.width,pic.height))
 canvas.width=pic.width*scale;canvas.height=pic.height*scale
 canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height)
 pic.close()
 if(local||!navigator.onLine)return canvas.toDataURL('image/jpeg',.75)
 const path=user+'/'+crypto.randomUUID()+'.jpg'
 try{await check(bucket.upload(path,await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.8))))}
 catch(e){return canvas.toDataURL('image/jpeg',.75)}
 return path
}
async function erase(path){if(!local&&!path.startsWith('data:'))try{await check(bucket.remove([path]))}catch(e){console.warn(e.message)}}
const photos=new Map
async function photoURL(path){
 if(local||path.startsWith('data:'))return path
 if(!photos.has(path))photos.set(path,URL.createObjectURL(await check(bucket.download(path))))
 return photos.get(path)
}
async function showPhoto(path){
 const img=$('#preview')
 img.src=await photoURL(path)
}
async function start(){
 if(local){rows=JSON.parse(localStorage.gota||'[]');$('#mode').textContent='Prévia local · dados neste navegador';render();return}
 if(!window.config?.key){main.textContent='Aguardando configuração do Supabase.';return}
 db=client(config.url,config.key)
 bucket=db.storage.from('gota-fotos')
 async function login(id){
 user=id;localStorage.setItem('gota-user',id)
 $('#logout').hidden=false
 const cached=read(cacheKey(),null)
 if(cached){rows=merge(cached,queue());render()}
 try{
 await flush()
 const data=[]
 for(let i=0;;i+=500){
 const batch=await check(db.from(table).select('entry').order('id').range(i,i+499))
 data.push(...batch.map(x=>x.entry))
 if(batch.length<500)break
 }
 rows=merge(data,queue());keepCache()
 }catch(e){if(!cached)throw e}
 render();status()
 addEventListener('online',()=>{status();flush()})
 addEventListener('offline',status)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush()})
 setInterval(flush,30000)
 }
 const session=(await db.auth.getSession()).data.session
 if(session)return login(session.user.id)
 const last=localStorage.getItem('gota-user')
 if(!navigator.onLine&&last&&read('gota-cache-'+last,null))return login(last)
 document.body.classList.add('login');$('h1').innerHTML='<img src="gota.svg" alt="">Gota';main.innerHTML='<form><h2>Seu diário de água e refeições</h2><label>E-mail<input type="email" required name="email" autocomplete="username"></label><label>Senha<input type="password" required name="password" autocomplete="current-password"></label><button class="primary">Entrar</button></form>'
 $('form').onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));run(async()=>{const d=await check(db.auth.signInWithPassword(v));await login(d.user.id)})}
}
paint()
if('serviceWorker' in navigator&&!local)navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e.message))
run(start)
setInterval(()=>{if(day!==date()&&$('nav').children.length)draw()},30000)


