(()=>{
'use strict';
const $=s=>document.getElementById(s),all=s=>[...document.querySelectorAll(s)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),uid=()=>Math.random().toString(36).slice(2,12),cp=o=>structuredClone(o),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),s2=n=>String(n).padStart(2,'0'),ico=k=>icons[k]||'',dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],V2=(a,b,f=1)=>[a[0]+b[0]*f,a[1]+b[1]*f],sep='<span class="divider"></span>';
all('[data-ic]').forEach(el=>{if(!el.textContent)el.classList.add('only');el.insertAdjacentHTML('afterbegin',ico(el.dataset.ic));if(el.title)el.setAttribute('aria-label',el.title)});
const cvs=$('ui'),ctx=cvs.getContext('2d'),area=$('area'),gl=$('gl'),dlg=$('modal');
let engine;
try{engine=boardEngine(gl)}catch(e){console.error(e);$('busy').textContent='无法启动三维渲染，请使用新版 Chrome 或 Edge 并开启图形加速。';return}
const assets={},pics={},palette=['#2363eb','#e94b3d','#e39900','#0a9e83','#1b2c49','#ffffff'];
function asset(key,name,group,id=''){assets[key]={key,name,group,id,ratio:1,src:BOARD_THUMBS[key]?.src}}
for(const [k,v] of Object.entries({fsm:'音圈式快反镜',sat:'07 卫星',exploded:'分解整机',section:'剖切整机',base:'快反镜 · 无镜片',mount:'镜片与镜座',platform:'内侧控制平台',housing:'固定组件',frame:'柔性支撑组件',motor:'音圈电机组'}))asset(k,v,'常用组件');
for(const p of FSM_PARTS)asset('part:'+p.id,p.name,p.group,'#'+s2(p.id));
for(const p of SAT_PARTS)asset('sat:'+p.id,p.name,'卫星分组','S'+s2(p.id+1));
for(const p of PICTURES)assets[p.asset]={key:p.asset,name:p.name,ratio:p.ratio,src:p.src,group:p.frame?'视频关键画面':'卫星多角度图',id:p.frame?'F'+String(p.frame).padStart(4,'0'):''};
const primaries=['fsm','sat','exploded','section','part:20','base','mount','platform','part:1','part:0','frame','motor','housing','part:28'];
let view={x:0,y:0,k:1},w=10,h=10,dpr=1,selection=[],lineId=null,tool='select',lib='main',ink=palette[0],thick=3,strokeType='curve',dash=false,tip=true,gesture=null,temp=null,hover=null,preview=null,raf=null,redraw=true,doc,db,undo=[],redo=[],draftTimer,toastTimer,ready=false,space=false,saving=false,autoFit=true,dragTile=null;
const selected=()=>page().nodes.filter(n=>selection.includes(n.id)),page=()=>doc.pages[doc.index],find=id=>page().nodes.find(n=>n.id===id),chosen=()=>page().lines.find(l=>l.id===lineId),isInk=()=>['link','pen','line','arrow','text'].includes(tool),hasGlass=n=>n&&engine.components(n.asset).some(engine.isMirror),isModel=n=>!!engine.catalog[n.asset],screen=p=>[view.x+view.k*p[0],view.y+view.k*p[1]],world=p=>[(p[0]-view.x)/view.k,(p[1]-view.y)/view.k];
function readImg(a){if(!a?.src||pics[a.key])return;const im=new Image();pics[a.key]=im;im.onload=()=>{if(pics[a.key]!==im)return;engine.image(a.key,im);if(ready)request(true)};im.src=a.src}
function make(key,x,y,s=180){let a=assets[key];return {id:uid(),asset:key,name:a.name,x,y,z:0,q:engine.initQ(key),s,m:[0,0],ratio:a.ratio,g:null}}
function blank(name){return {name,nodes:[],lines:[],labels:true,grid:true}}
function arr(keys,name){
 const sheet=blank(name),n=keys.length,cols=n>24?9:n>12?5:n>6?3:n>2?3:2,dx=n>24?207:n>12?209:340,dy=n>24?176:n>12?200:280;
 
 keys.forEach((k,i)=>{const v=make(k,dx*(i%cols+.5),dy*(Math.floor(i/cols)+.49),n>24?96:n>12?120:179);if(assets[k].id&&!doc?.names?.[k])v.name=assets[k].id+'  '+v.name;sheet.nodes.push(v)});
 return sheet
}
function end(n,x,y){return {id:n.id,local:engine.local(n,[x,-y,n.z]),p:[x,y]}}
function link(a,b,d=[0,0],color=palette[0],dashed=true){return {id:uid(),type:'link',a,b,d,shape:'curve',arrow:true,ink:color,width:3,dash:dashed}}
function openComparison(){
 const p=blank('整机结构对照');
 p.nodes=[make('exploded',225,250,370),make('section',811,250,392)];
 addSheet(p);if(innerWidth<=880)collapse(true)
}
function intro(){
 const p=blank('部件总览');
 p.nodes=[make('sat',210,192,347),make('fsm',632,185,235),make('part:20',1030,194,170),make('part:0',132,512,151),make('part:1',366,512,142),make('platform',598,512,147),make('motor',832,512,137),make('frame',1065,512,146)];
 const [a,b,c]=p.nodes;p.lines.push(link(end(a,371,212),end(b,497,181),[0,-42]),link(end(b,765,188),end(c,930,201),[0,-48]));
 return p
}
function demo(){
 let p=blank('光路示意'),a=make('sat',180,332,303),b=make('fsm',590,335,285),c=make('mount',1040,160,186);
 p.nodes=[a,b,c];p.lines=[link(end(a,204,395),end(b,625,349),[0,0],'#008b92',false),link(end(b,625,349),end(c,1052,163),[0,0],'#2363eb',false)];
 p.lines.forEach(l=>l.shape='straight');p.lines.push(txt('入射光',412,331,'#08797e'),txt('反射光',823,212,'#2056bb'));return p
}
function txt(text,x,y,color){return {id:uid(),type:'text',text,p:[x,y],ink:color,size:22}}
function example(){
 const p=blank('运动对比');p.labels=false;
 const a=make('fsm',182,184,254),b=make('housing',645,184,248),c=make('platform',981,179,165);
 a.m=[-7,-4];const axis={x:c.x,y:c.y,z:0};Object.assign(c,engine.rotate(c,axis,-11,-5));
 p.nodes=[a,b,c];p.start=cp(p.nodes);a.m=[7,4];Object.assign(c,engine.rotate(c,axis,22,10));
 p.lines=[txt('15–22 秒　只偏转金色镜片',182,-30,'#254368'),txt('40–48 秒　控制平台与镜片联动',804,-30,'#254368'),txt('外圈固定',182,394,'#245ad1'),txt('机身固定',645,394,'#245ad1'),txt('控制平台（移出示意）',981,394,'#245ad1'),link(end(b,711,190),end(c,884,190),[0,-30])];
 return p
}
function initial(){return {format:'optics-board-1',index:0,extra:{},models:{},names:{},pages:[intro(),arr(engine.components('fsm'),'快反镜拆分'),arr(engine.components('sat'),'卫星拆分'),demo(),example()]}}
function toast(s,d=2550){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,d)}
function modal(title,html){$('title').textContent=title;$('content').innerHTML=html;if(!dlg.open)dlg.showModal();$('content').scrollTop=0}
$('close').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)dlg.close()};
function btn(id,icon,s='',title=s,cls=''){return '<button data-do="'+id+'" class="'+cls+(s?'':' only')+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+ico(icon)+esc(s)+'</button>'}
function storage(){return new Promise((resolve,reject)=>{
 const r=indexedDB.open('optics-board-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('private');r.onerror=reject;r.onsuccess=()=>{db=r.result;let get=db.transaction('private').objectStore('private').get('workspace');get.onsuccess=()=>resolve(get.result);get.onerror=reject}
})}
function persist(){
 if(!ready)return;if(preview){let saved=cp(doc);saved.pages[doc.index].nodes=saved.pages[doc.index].nodes.map(n=>preview.orig.find(o=>o.id===n.id)||n);return storeDoc(saved)}storeDoc(doc)
}
function storeDoc(data){clearTimeout(draftTimer);$('status').textContent='保存中…';
 const fail=()=>$('status').textContent='临时草稿，请导出';
 try{const tx=db.transaction('private','readwrite');tx.objectStore('private').put(data,'workspace');tx.oncomplete=()=>$('status').textContent='已保存到本机';tx.onabort=fail}catch{fail()}
}
function changed(){
 actions();
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 request(true);clearTimeout(draftTimer);draftTimer=setTimeout(persist,150)
}
function backup(){if(preview)stop();undo.push({index:doc.index,pages:cp(doc.pages),extra:{...doc.extra},models:{...doc.models},names:{...doc.names}});if(undo.length>55)undo.shift();redo=[]}
function history(a,b){if(!a.length)return;stop();b.push({index:doc.index,pages:cp(doc.pages),extra:{...doc.extra},models:{...doc.models},names:{...doc.names}});const rec=a.pop(),same=rec.index===doc.index&&rec.pages.length===doc.pages.length;Object.assign(doc,rec);loadExtra();changePage(doc.index,!same)}
$('undo').onclick=()=>history(undo,redo);$('redo').onclick=()=>history(redo,undo);
// Built-ins are immutable. Each project stores names separately from its geometry.
const originals=Object.fromEntries(Object.entries(assets).map(([key,a])=>[key,a.name]));
const registered=new Map();
function rootCAD(k){return k.startsWith('cad:')?k.split(':').slice(0,2).join(':'):null}
function registerCAD(key,entry){
 const ids=engine.registerModel(key,entry.pack);
 const items=[key,...ids.filter(k=>k!==key)];
 for(const [i,k] of items.entries()){
  const label=i?(String(entry.pack.names[i-1]||'').trim().replace(/^([A-Za-z0-9-]{7,}) +([\u3400-\u9fff].*)$/,'$2 · $1').slice(0,50)||'零件 '+s2(i)):entry.name;
  asset(k,label,i?'导入零件':'导入模型',i?'P'+s2(i):'STEP');
  originals[k]=label
 }
 registered.set(key,entry);
 // Make one contact sheet per batch so even a multi-part import uses only one WebGL context.
 const tile=document.createElement('canvas'),size=156;
 tile.width=tile.height=size;const g=tile.getContext('2d');
 for(let start=0;start<items.length;start+=49){
  const batch=items.slice(start,start+49),cols=Math.min(batch.length,7),rows=Math.ceil(batch.length/cols);
  const nodes=batch.map((k,i)=>{
   let n=make(k,0,0,1),b=engine.bounds(n);n.s=size*.88/Math.max(b.r-b.l,b.b-b.t,1e-7);
   n.x=(i%cols+.5)*size;n.y=(Math.floor(i/cols)+.5)*size;return n
  });
  engine.draw(nodes,{x:0,y:0,k:1},cols*size,rows*size,1);
  batch.forEach((k,i)=>{g.clearRect(0,0,size,size);g.drawImage(gl,(i%cols)*size,Math.floor(i/cols)*size,size,size,0,0,size,size);assets[k].src=tile.toDataURL('image/webp',.88)})
 }
 request(true)
}
function loadExtra(){
 doc.models??={};doc.names??={};
 for(const [key,entry] of registered)if(doc.models[key]!==entry){
  for(const k of [key,...engine.components(key)]){delete assets[k];delete originals[k]}
  engine.unregisterModel(key);registered.delete(key)
 }
 for(const [key,a] of Object.entries(doc.models))if(!registered.has(key))registerCAD(key,a);
 for(const k of Object.keys(assets))if(k.startsWith('img:')&&doc.extra[k]?.src!==assets[k].src){
  engine.forgetImage(k);delete pics[k];delete assets[k];delete originals[k]
 }
 for(const [k,a] of Object.entries(doc.extra)){assets[k]={...a};originals[k]=a.name;readImg(a)}
 for(const [k,a] of Object.entries(assets))a.name=doc.names[k]||originals[k];
 library()
}
function changeName(key,n){
 stop();
 let a=assets[key],count=doc.pages.reduce((s,p)=>s+p.nodes.filter(v=>v.asset===key).length,0);
 const info=n?'默认只修改当前零件的名称。':'新添加的零件会使用此名称。取消勾选可保留画布上原有的名称。';
 modal(n?'重命名零件':'重命名素材','<label>显示名称<input type="text" id="newName" maxlength="60" autocomplete="off" value="'+esc(n?.name||a.name)+'"></label><p>'+info+'</p>'+
  '<label class="renameScope"><input type="checkbox" id="syncName" '+(!n?'checked':'')+'>同步修改素材库和所有画布中的同一素材（'+count+' 件）</label>'+
  '<div class="line">'+btn('restoreName','RotateCcw','还原原名')+'<span class="push"></span>'+btn('confirmName','Check','保存','保存名称','primary')+'</div>');
 let el=$('newName'),ok=document.querySelector('[data-do=confirmName]');
 el.oninput=()=>ok.disabled=!el.value.trim();
 document.querySelector('[data-do=restoreName]').onclick=()=>{el.value=originals[key];el.oninput();el.focus();el.select()};
 ok.onclick=()=>{
  const name=el.value.trim(),sync=$('syncName').checked;if(!name)return;
  const scroll=$('items').scrollTop;
  backup();
  if(!n||sync){a.name=name;doc.names[key]=name}
  if(sync||n)for(const p of doc.pages)for(const v of [...p.nodes,...(p.start||[])]){
   if(v.asset===key&&(sync||(p===page()&&v.id===n.id)))v.name=name
  }
  dlg.close();library();$('items').scrollTop=scroll;properties();changed();toast(sync?'素材库和所有画布已同步改名。':n?'已修改当前零件名称。':'已修改素材库名称。')
 };
 el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)ok.click()};
 el.focus();el.select()
}
$('items').oncontextmenu=e=>{let b=e.target.closest('[data-key]');if(!b)return;e.preventDefault();changeName(b.dataset.key)};
function localLibrary(){
 const roots=Object.keys(doc.models).reverse();
 return [['三维模型',roots],['本机图片',Object.keys(doc.extra).reverse()],...roots.filter(k=>engine.components(k).length>1).map(k=>[assets[k].name+' · 零件',engine.components(k)])]
}
function rename(i){
 modal('重命名画布','<label>画布名称<input id="sheetTitle" maxlength="72" value="'+esc(doc.pages[i].name)+'"></label><div class="line"><span class="push"></span>'+btn('renameSheet','Check','保存','保存名称','primary')+'</div>');
 const input=$('sheetTitle'),ok=document.querySelector('[data-do=renameSheet]');
 ok.onclick=()=>{if(!input.value.trim())return;backup();doc.pages[i].name=input.value.trim().slice(0,72);dlg.close();paintTabs();changed()};
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)ok.click()};input.focus();input.select()
}

function library(){
 const q=$('search').value.trim().toLowerCase(),box=$('items'),extra=Object.keys(doc.extra);
 let sections=[];
 if(q)sections.push(['搜索结果',Object.keys(assets).filter(k=>(assets[k].name+' '+originals[k]+' '+assets[k].group+' '+assets[k].id+' '+(k==='part:20'?'金色镜片':k==='section'?'剖面 截面 内部 剖视 切面 整件 快反镜 音圈驱动':k==='exploded'?'爆炸 拆分 分解 整件 快反镜 外观 组件':'')).toLowerCase().includes(q))]);
 else if(lib==='main')sections=[['整机',primaries.slice(0,4)],['快反镜组件',primaries.slice(4)],['卫星组件',engine.components('sat')]];
 else if(lib==='fsm')sections=[['整机及组合件',['fsm','exploded','section','base','mount','platform','housing','frame','motor']],...['镜片','主体结构','音圈电机','柔性铰链','紧固件'].map(g=>[g,engine.components('fsm').filter(k=>assets[k].group===g)])];
 else if(lib==='sat')sections=[['卫星整机',['sat']],['卫星拆分',engine.components('sat')],['实物渲染图',Object.keys(assets).filter(k=>k.startsWith('photo:'))]];
 else if(lib==='mine')sections=localLibrary();
 else sections=[['本机图片',extra],['关键画面 · PPT 顺序',Object.keys(assets).filter(k=>k.startsWith('frame:'))],['卫星各角度',Object.keys(assets).filter(k=>k.startsWith('photo:'))]];
 let output='';
 for(let [g,keys] of sections){
  if(!keys.length)continue;
  output+='<h3><strong title="'+esc(g)+'">'+esc(g)+'</strong>'+((g==='整机'||g==='整机及组合件')?'<button id="compareViews" title="新建画布并排查看分解与剖切整机">并排查看</button>':'<span>'+keys.length+'</span>')+'</h3><div class="tiles">'+keys.map(k=>{
   const a=assets[k];return '<div class="assetTile"><button class="tile '+(engine.catalog[k]?'':'picture')+'" data-key="'+esc(k)+'" title="'+esc(a.name+' · 点击添加或拖放到画布')+'"><img draggable="false" loading="lazy" alt="" src="'+a.src+'"><span>'+esc(a.name)+'</span>'+(a.id?'<small class="no">'+esc(a.id)+'</small>':'')+'</button><button class="editAsset only" data-rename="'+esc(k)+'" aria-label="重命名 '+esc(a.name)+'" title="重命名素材">'+ico('PenLine')+'</button></div>'
  }).join('')+'</div>'
 }
 box.innerHTML=output||(!q&&lib==='mine'?'<div class="empty">从电脑导入模型或图片<br>支持 STP、STEP、JPG、PNG 和 WebP<button id="pickLocal" class="outline">选择文件</button></div>':'<div class="empty">未找到匹配素材</div>');box.scrollTop=0;
 if(lib==='mine'&&!q&&(extra.length||Object.keys(doc.models).length)){
   box.insertAdjacentHTML('afterbegin','<div class="localRow"><span>仅保存在本机</span><button id="cleanup">清理未使用素材</button></div>');
   $('cleanup').onclick=()=>{
     const used=new Set(doc.pages.flatMap(p=>p.nodes.map(n=>rootCAD(n.asset)||n.asset)));
     const discard=[...Object.keys(doc.models),...extra].filter(k=>!used.has(k));
     if(!discard.length)return toast('每份素材都在画布中使用。请先移除画布上对应的零件。');
     if(!confirm('从本机素材库移除 '+discard.length+' 份未使用的模型或图片？电脑上的原文件会保留。'))return;
     backup();
     for(const k of discard){
       for(const id of [k,...engine.components(k)])delete doc.names[id];
       delete doc.models[k];delete doc.extra[k]
     }
     loadExtra();changed();toast('已清理未使用的素材。可用撤销恢复。')
   }
  }
 if($('pickLocal'))$('pickLocal').onclick=()=>$('pics').click();
 if($('compareViews'))$('compareViews').onclick=openComparison;
 all('[data-kind]').forEach(b=>b.classList.toggle('on',b.dataset.kind===lib))
}
$('search').oninput=library;all('[data-kind]').forEach(b=>b.onclick=()=>{lib=b.dataset.kind;$('search').value='';library()});
function collapse(flag){document.body.classList.toggle('collapsed',flag);autoFit=true}
$('hideLib').onclick=()=>collapse(true);$('showLib').onclick=()=>collapse(!document.body.classList.contains('collapsed'));
if(innerWidth<=880)collapse(true);
function paintTabs(){
 actions();
 $('tabs').innerHTML=doc.pages.map((p,i)=>'<button data-page="'+i+'" class="'+(i===doc.index?'on':'')+'" title="双击重命名"><span>'+s2(i+1)+'</span>'+esc(p.name)+'</button>').join('');
 all('[data-page]').forEach(b=>{b.onclick=()=>{if(+b.dataset.page!==doc.index)changePage(+b.dataset.page)};b.ondblclick=()=>rename(+b.dataset.page)});
 $('grid').classList.toggle('on',page().grid);$('labels').classList.toggle('on',page().labels);
 const active=document.querySelector('#tabs .on');if(active)active.scrollIntoView({block:'nearest',inline:'nearest'})
}
function changePage(i,refit=true){stop();doc.index=clamp(i,0,doc.pages.length-1);selection=[];lineId=null;temp=gesture=null;setTool('select');for(let n of page().nodes)if(!isModel(n)||!engine.active)readImg(assets[n.asset]);paintTabs();if(refit)fit();changed()}
function addSheet(p){stop();backup();doc.pages.push(p);changePage(doc.pages.length-1)}
$('new').onclick=()=>addSheet(blank('画布 '+(doc.pages.length+1)));
$('grid').onclick=()=>{backup();page().grid=!page().grid;paintTabs();changed()};
$('labels').onclick=()=>{backup();page().labels=!page().labels;paintTabs();changed()};
$('clear').onclick=()=>{if(!confirm('清空本页的零件、连接线和标注？'))return;backup();page().nodes=[];page().lines=[];delete page().start;changePage(doc.index)};
$('pages').onclick=()=>{
 modal('管理画布',doc.pages.map((p,i)=>'<div class="line">'+btn('go'+i,'Layers',s2(i+1)+'　'+p.name,'打开','pageName')+btn('ren'+i,'PenLine','','改名')+btn('dup'+i,'Copy','','复制页面')+btn('del'+i,'Trash2','','删除页面')+'</div>').join('')+'<p>在当前工程中添加新页面</p><div class="line">'+btn('blank','Plus','空白')+btn('intro','LayoutGrid','部件总览')+btn('demo','Spline','光路示意')+'</div><div class="line">'+btn('example','Play','运动对比示例')+'</div>');
 all('#content [data-do]').forEach(b=>b.onclick=()=>{let k=b.dataset.do,i=+k.match(/\d+$/)?.[0];dlg.close();
 if(k==='blank')$('new').click();else if(k==='intro')addSheet(intro());else if(k==='demo')addSheet(demo());else if(k==='example')addSheet(example());else if(k.startsWith('go'))changePage(i);else if(k.startsWith('ren'))rename(i);else if(k.startsWith('dup'))addSheet({...cp(doc.pages[i]),name:(doc.pages[i].name+' 副本').slice(0,28)});else if(k.startsWith('del')&&confirm('删除该画布？')){backup();doc.pages.splice(i,1);if(!doc.pages.length)doc.pages=[blank('空白画布')];changePage(i>doc.index?doc.index:i===doc.index?i:doc.index-1)}})
};
function addAt(k,pt,snapshot=true){
 stop();if(snapshot)backup();if(!engine.catalog[k]||!engine.active)readImg(assets[k]);
 const s=(engine.catalog[k]?(['exploded','section'].includes(k)?Math.min(390,w*.38,h*.57):Math.min(224,w*.27,h*.37)):Math.min(w*.55,h*.68*assets[k].ratio))/view.k;
 const n=make(k,pt[0],pt[1],s);n.z=Math.max(0,...page().nodes.filter(v=>Math.hypot(v.x-n.x,v.y-n.y)<(v.s+s)/2).map(v=>engine.bounds(v).near+s*.55));
 page().nodes.push(n);selection=[n.id];lineId=null;setTool('select');changed();if(innerWidth<=880)collapse(true)
}
let suppress=false;
$('items').onpointerdown=e=>{const b=e.target.closest('[data-key]');if(!b||e.button!==0)return;dragTile={b,k:b.dataset.key,x:e.clientX,y:e.clientY,p:e.pointerId};suppress=false;b.setPointerCapture(e.pointerId)};
$('items').onpointermove=e=>{
 let a=dragTile;if(!a||a.p!==e.pointerId)return;
 if(!a.img&&Math.hypot(e.clientX-a.x,e.clientY-a.y)>6){a.img=document.createElement('img');a.img.id='floatPic';a.img.src=assets[a.k].src;document.body.append(a.img);suppress=true}
 if(a.img){a.img.style.left=e.clientX+'px';a.img.style.top=e.clientY+'px'}
};
function dropTile(e){let a=dragTile;dragTile=null;if(!a?.img)return;a.img.remove();let r=area.getBoundingClientRect();if(e.type==='pointerup'&&e.clientX>=r.left&&e.clientY>=r.top&&e.clientX<=r.right&&e.clientY<=r.bottom)addAt(a.k,world([e.clientX-r.left,e.clientY-r.top]))}
$('items').onpointerup=$('items').onpointercancel=dropTile;
$('items').onclick=e=>{const key=e.target.closest('[data-rename]')?.dataset.rename;if(key)return changeName(key);const b=e.target.closest('[data-key]');if(!b||suppress)return;let i=page().nodes.length%4;addAt(b.dataset.key,world([w/2+18*i,h/2-12*i]))};

function pos(a){const n=a.id&&find(a.id);return n?engine.anchor(n,a.local):a.p}
function extent(nodes){
 if(!nodes.length)return null;let b={l:Infinity,r:-Infinity,t:Infinity,b:-Infinity,near:-Infinity,far:Infinity};
 for(let n of nodes){let a=engine.bounds(n);for(let k in b)b[k]=(['l','t','far'].includes(k)?Math.min:Math.max)(b[k],a[k])}
 b.cx=(b.l+b.r)/2;b.cy=(b.t+b.b)/2;b.z=(b.near+b.far)/2;return b
}
function linePoints(l){
 if(l.type==='text')return [l.p];if(l.type==='pen')return l.pts;
 let a=pos(l.a),b=pos(l.b),c=V2(mid(a,b),l.d||[0,0]);
 if(l.shape==='knee')return [a,[c[0],a[1]],[c[0],b[1]],b];
 if(l.shape==='curve')return Array.from({length:25},(_,i)=>{let t=i/24;return [0,1].map(j=>(1-t)**2*a[j]+2*t*(1-t)*c[j]+t*t*b[j])});
 return [a,b]
}
function fit(){
 autoFit=true;let b=extent(page().nodes)||{l:Infinity,r:-Infinity,t:Infinity,b:-Infinity};
 for(const l of page().lines)for(const [x,y] of linePoints(l)){
 let t=l.type==='text'?l.text.length*l.size*.48:0;b.l=Math.min(b.l,x-t);b.r=Math.max(b.r,x+t);b.t=Math.min(b.t,y);b.b=Math.max(b.b,y)}
 if(!Number.isFinite(b.l))b={l:-w/2,r:w/2,t:-h/2,b:h/2};
 const delta=clamp(Math.min((w-90)/Math.max(1,b.r-b.l),(h-148)/Math.max(1,b.b-b.t)),.04,3.8);
 view={x:w/2-(b.l+b.r)*delta/2,y:h/2-(b.t+b.b)*delta/2-13,k:delta};request(true)
}
function resize(){
 const r=area.getBoundingClientRect();view.x+=(r.width-w)/2;view.y+=(r.height-h)/2;w=r.width;h=r.height;
 dpr=Math.min(2,Math.max(1,devicePixelRatio||1),Math.sqrt(3800000/(w*h)));
 cvs.width=Math.round(w*dpr);cvs.height=Math.round(h*dpr);if(ready){if(autoFit)fit();request(true)}
}
function zoomAt(p,f){let a=world(p);view.k=clamp(view.k*f,.015,15);view.x=p[0]-view.k*a[0];view.y=p[1]-view.k*a[1];autoFit=false;request(true)}
$('minus').onclick=()=>zoomAt([w/2,h/2],1/1.21);$('plus').onclick=()=>zoomAt([w/2,h/2],1.21);$('percent').onclick=()=>zoomAt([w/2,h/2],1/view.k);$('fit').onclick=fit;
function request(update=false){redraw=redraw||update;if(!raf&&ready)raf=requestAnimationFrame(paint)}
function paint(){
 raf=null;
 if(redraw){engine.draw(page().nodes,view,w,h,dpr);redraw=false}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const step=20*Math.pow(2,Math.log2(view.k)-Math.floor(Math.log2(view.k)));
 area.style.backgroundImage=page().grid?'radial-gradient(circle,#bdcde3 0.75px,transparent 1px)':'none';
 area.style.backgroundSize=step+'px '+step+'px';area.style.backgroundPosition=view.x+'px '+view.y+'px';
 $('percent').textContent=Math.round(view.k*100)+'%';
 layer(ctx,true,1);
 if(gesture?.mode==='marquee'){const [a,b]=gesture.init,[c,d]=gesture.end;ctx.strokeStyle='#2566ee';ctx.fillStyle='#2461e516';ctx.lineWidth=1;ctx.fillRect(a,b,c-a,d-b);ctx.strokeRect(a,b,c-a,d-b)}
}
const font='"Microsoft YaHei","PingFang SC",sans-serif';
function dot(g,p,r=4,col='#2761ee'){g.save();g.beginPath();g.arc(...p,r,0,Math.PI*2);g.fillStyle='white';g.fill();g.strokeStyle=col;g.lineWidth=1.5;g.stroke();g.restore()}
function lineDraw(g,l,sel=false){
 const pts=linePoints(l).map(screen);if(!pts.length)return;g.save();
 g.lineJoin='round';g.lineCap='round';g.strokeStyle=g.fillStyle=l.ink;g.lineWidth=l.width||3;
 if(l.type==='text'){
  let s=clamp(l.size*view.k,12,100);g.font='600 '+s+'px '+font;g.textAlign='center';g.textBaseline='middle';
  const p=pts[0];g.lineWidth=3;g.strokeStyle=l.ink==='#ffffff'?'#14233d99':'#ffffffce';g.strokeText(l.text,...p);g.fillText(l.text,...p);
  if(sel){g.lineWidth=1.4;g.strokeStyle='#2363eb';let b=g.measureText(l.text).width+18;g.strokeRect(p[0]-b/2,p[1]-s*.8,b,s*1.6)}
 }else{
  if(l.dash)g.setLineDash([l.width*2.4,l.width*2.2]);
  g.beginPath();g.moveTo(...pts[0]);for(const pt of pts.slice(1))g.lineTo(...pt);
  if(pts.length===1)g.lineTo(pts[0][0]+.1,pts[0][1]);
  if(sel){g.shadowBlur=6;g.shadowColor='#125fff98'}g.stroke();g.setLineDash([]);
  if(l.arrow&&pts.length>1){
   const end=pts.at(-1),prev=pts.slice(0,-1).reverse().find(p=>dist(end,p)>3)||pts[0],a=Math.atan2(end[1]-prev[1],end[0]-prev[0]),d=8+l.width*1.7;
   g.beginPath();g.moveTo(...end);for(let i of [-1,1])g.lineTo(end[0]-Math.cos(a+.44*i)*d,end[1]-Math.sin(a+.44*i)*d);g.closePath();g.stroke();g.fill()
  }
  if(l.type==='link'&&l.a.id)dot(g,pts[0],3.5,l.ink);
  if(sel&&l.type!=='pen'){dot(g,pts[0]);dot(g,pts.at(-1));if(l.shape!=='straight')dot(g,bend(l),4.5,'#de8a00')}
 }g.restore()
}
function bend(l){let a=pos(l.a),b=pos(l.b);return screen(V2(mid(a,b),l.shape==='knee'?[l.d[0],0]:l.d,l.shape==='curve'?.5:1))}
function compactGroup(n){
 if(!n.g)return null;
 const items=page().nodes.filter(a=>a.g===n.g);if(items.length<2)return null;
 const keys=items.flatMap(m=>engine.components(m.asset));
 const set=new Set(keys),ref=keys.includes('sat:0')?'sat':keys.includes('part:0')?'fsm':keys.includes('part:1')?'mount':rootCAD(keys[0]);
 if(!ref||keys.length!==engine.components(ref).length||set.size!==keys.length||!engine.components(ref).every(k=>set.has(k)))return null;
 const e=extent(items),size=Math.max(...items.map(i=>i.s));
 if(e.r-e.l>size*2.5||e.b-e.t>size*2.5)return null;
 return {head:items[0].id,box:e,title:assets[ref].name}
}
function nameBox(n){
 const b=engine.bounds(n),[x,y]=screen([n.x,b.b]);let size=clamp(n.s*view.k*.12,11,14);
 if(page().nodes.length>23&&view.k*n.s<90)size=10;
 const width=Math.max(36,(Array.from(n.name).reduce((v,x)=>v+(/[\x00-\xff]/.test(x)?.58:1),0))*size+18);
 return {x,y:y+size+6,width,size}
}
function rect(b,pad=8){const [l,t]=screen([b.l,b.t]),[r,bt]=screen([b.r,b.b]);return [l-pad,t-pad,r+pad,bt+pad]}
function box(g,b,handles=true){
 const [l,t,r,d]=rect(b);
 g.save();g.lineWidth=1.45;g.strokeStyle='#2964eb';
 if(!handles)g.setLineDash([4,4]);g.beginPath();g.roundRect(l,t,r-l,d-t,5);g.stroke();
 if(handles){
  for(let pair of [[l,t],[r,t],[r,d],[l,d]])dot(g,pair,4.5);
  g.beginPath();g.moveTo((l+r)/2,t);g.lineTo((l+r)/2,t-22);g.stroke();dot(g,[(l+r)/2,t-22],5.5)
 }g.restore()
}
function layer(g,interactive){
 const printed=[],compactGroups=new Map();
 if(page().labels)for(const n of page().nodes){
  if(n.g&&!compactGroups.has(n.g))compactGroups.set(n.g,compactGroup(n));
  const b=nameBox(n),sel=interactive&&selection.includes(n.id),compact=n.g&&compactGroups.get(n.g);
  if(compact){if(compact.head!==n.id)continue;const mid=screen([compact.box.cx,compact.box.b]);b.x=mid[0];b.y=mid[1]+20;b.size=13}
  if(b.x<-160||b.x>w+160)continue;
  g.save();g.font='500 '+b.size+'px '+font;g.textAlign='center';g.textBaseline='middle';
  let label=compact?.title||n.name,ww=g.measureText(label).width+18;
  if(!compact&&page().nodes.length>23&&ww>view.k*201&&assets[n.asset].id){
    const chars=Array.from(label);
    while(chars.length>2&&g.measureText(chars.join('')+'…').width+12>view.k*201)chars.pop();
    label=chars.join('')+'…';ww=g.measureText(label).width+12;
    if(ww>view.k*201){label=assets[n.asset].id;ww=g.measureText(label).width+9}
  }
  if(page().lines.some(l=>l.type==='text'&&Math.abs(screen(l.p)[0]-b.x)<(l.text.length*clamp(l.size*view.k,12,100)+ww)/2&&Math.abs(screen(l.p)[1]-b.y)<b.size+clamp(l.size*view.k,12,100)*.67)||printed.some(a=>Math.abs(a.y-b.y)<b.size+11&&Math.abs(a.x-b.x)<(a.width+ww)/2+1)){g.restore();continue}
  printed.push({x:b.x,y:b.y,width:ww});
  g.fillStyle=sel?'#e3edff':'#ffffffec';g.strokeStyle=sel?'#99b8ff':'#dce4f1';g.lineWidth=1;
  g.beginPath();g.roundRect(b.x-ww/2,b.y-b.size*.5-5,ww,b.size+10,6);g.fill();g.stroke();
  g.fillStyle=sel?'#164fdd':'#364962';g.fillText(label,b.x,b.y+.7);g.restore()
 }
 for(let l of page().lines)lineDraw(g,l,interactive&&lineId===l.id);
 if(!interactive)return;
 if(temp)lineDraw(g,temp);
 let list=selected();
 if(list.length&&!preview){
  if(list.length>1&&!groupId(list))for(let n of list)box(g,engine.bounds(n),false);
  box(g,extent(list));
 }
 if(hover&&find(hover)&&!selection.includes(hover))box(g,engine.bounds(find(hover)),false)
}
function pt(e){let r=cvs.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function inside(p,b,pad=0){return p[0]>=b[0]-pad&&p[1]>=b[1]-pad&&p[0]<=b[2]+pad&&p[1]<=b[3]+pad}
function hit(p,forLink=false){
 const list=page().nodes,valids=list.filter(n=>inside(p,rect(engine.bounds(n),forLink?11:2)));
 if(valids.length&&engine.active){let a=engine.hit(...p);if(a&&find(a.id))return {...a,n:find(a.id)}}
 let label=page().labels&&list.find(n=>{let b=nameBox(n);return Math.abs(b.x-p[0])<b.width/2&&Math.abs(b.y-p[1])<b.size/2+6});
 let n=label||valids.sort((a,b)=>b.z-a.z||a.s-b.s)[0];if(!n)return null;let v=world(p);return {n,id:n.id,pt:[v[0],-v[1],n.z]}
}
function snap(p){let v=world(p),r=hit(p,true);return r?{p:v,id:r.id,local:engine.local(r.n,r.pt)}:{p:v}}
function segDistance(p,a,b){let d=dist(a,b)**2;if(d<.001)return dist(p,a);let f=clamp(((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/d,0,1);return dist(p,[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}
function lineAt(p){
 for(let l of [...page().lines].reverse()){
  const a=linePoints(l).map(screen);
  if(l.type==='text'){
   const size=clamp(l.size*view.k,12,100);ctx.font='600 '+size+'px '+font;if(Math.abs(a[0][0]-p[0])<ctx.measureText(l.text).width/2+8&&Math.abs(a[0][1]-p[1])<size*.85)return l
  }
  for(let i=1;i<a.length;i++)if(segDistance(p,a[i-1],a[i])<6+l.width/2)return l;
  if(a.length===1&&dist(a[0],p)<8)return l
 }
}
function lineHandle(p){const l=chosen();if(!l||!l.a)return null;return dist(screen(pos(l.a)),p)<11?'a':dist(screen(pos(l.b)),p)<11?'b':l.shape!=='straight'&&dist(bend(l),p)<12?'curve':null}
function modelHandle(p){
 const list=selected();if(!list.length)return;const [a,b,c,d]=rect(extent(list));if(dist(p,[(a+c)/2,b-22])<12)return 'spin';
 if([[a,b],[c,b],[a,d],[c,d]].some(v=>dist(p,v)<11))return 'scale'
}
function stop(){
 if(!preview)return;
 cancelAnimationFrame(preview.raf);for(const o of preview.orig){let n=find(o.id);if(n)Object.assign(n,o)}
 preview=null;actions();request(true);properties()
}
function animate(){
 if(preview){stop();return}
 let list=selected();if(!list.length)return;
 const mirror=tool==='mirror',center=extent(list),p=preview={orig:cp(list),start:performance.now(),fast:1};
 const speed=$('rate')?.value||'1';properties();if($('rate'))$('rate').value=speed;
 function tick(t){
  if(!preview)return;
  let angle=Math.sin((t-p.start)*.0032*Number($('rate')?.value||speed));
  for(let o of p.orig){
   let n=find(o.id);if(mirror)n.m=[o.m[0]+angle*7,o.m[1]+angle*4];
   else Object.assign(n,engine.rotate(o,{x:center.cx,y:center.cy,z:center.z},0,angle*28))
  }
  request(true);p.raf=requestAnimationFrame(tick)
 }
 p.raf=requestAnimationFrame(tick)
}
function toggleSelection(n,keep=false){
 if(!n){selection=[];return}
 const ids=n.g?page().nodes.filter(x=>x.g===n.g).map(x=>x.id):[n.id];
 if(keep){if(selection.includes(n.id))selection=selection.filter(id=>!ids.includes(id));else selection=[...new Set([...selection,...ids])]}
 else if(!selection.includes(n.id))selection=ids
}
function toolHint(){
 let s={select:'拖动摆放　框选或按 Shift 多选　滚轮缩放',hand:'拖动画布　双击空白处显示全部',rotate:'在零件上拖动以转动　按 Shift 精调',mirror:'在快反镜上拖动，仅金色镜片偏转',link:'从一个零件拖到另一个，连线会跟着两端移动',arrow:'拖出方向箭头　按 Shift 约束角度',line:'拖出直线　按 Shift 约束角度',pen:'按住鼠标自由画线　Esc 返回选择',text:'单击空白处输入标注　双击文字可编辑'}[tool];
 if(!engine.active)s='当前设备仅显示平面预览，请启用 WebGL 2 进行三维转动';
 $('hint').textContent=s
}
function setTool(k){
 stop();tool=k;hover=null;
 if(isInk()){lineId=null;selection=[]}else if(k!=='select')lineId=null;
 if(k==='mirror'&&(selected().length!==1||!hasGlass(selected()[0])))selection=[];
 all('[data-tool]').forEach(b=>b.classList.toggle('on',k===b.dataset.tool));cvs.style.cursor=k==='hand'?'grab':k==='select'?'default':k==='text'?'text':'crosshair';
 toolHint();properties();request()
}
all('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool===tool?'select':b.dataset.tool));

function actions(){
 let a=page().start,running=preview?.demo;
 $('record').hidden=!!a;$('runAction').hidden=$('forget').hidden=$('pace').hidden=!a;
 $('runAction').classList.toggle('on',!!running);
 $('runAction').innerHTML=ico(running?'Pause':'Play')+(running?'停止回放':'回放动作');
 $('pace').value=page().pace||'1'
}
$('record').onclick=()=>{
 stop();if(!page().nodes.length){toast('请先把需要演示的部件放到画布上。');return}
 backup();page().start=cp(page().nodes);actions();changed();toast('起点已记住。拖动、缩放或转动零件，然后点「回放动作」。',3600)
};
$('forget').onclick=()=>{
 stop();backup();delete page().start;actions();changed();toast('已清除起点，当前摆放保留。')
};
$('pace').onchange=()=>{page().pace=$('pace').value;if(preview?.demo)preview.start=performance.now();if(!preview)persist()};
$('runAction').onclick=()=>{
 if(preview?.demo){stop();return}
 stop();let start=page().start;if(!start?.length)return;
 let orig=cp(page().nodes),from=new Map(start.map(n=>[n.id,n]));
 if(!orig.some(n=>{let o=from.get(n.id);return o&&JSON.stringify([o.x,o.y,o.z,o.s,o.m,o.q])!==JSON.stringify([n.x,n.y,n.z,n.s,n.m,n.q])})){toast('请先改变零件的位置或角度，再回放起点到当前状态的动作。',3200);return}
 let groups=new Map();
 for(const n of orig){
  const g=n.g||n.id;if(!groups.has(g))groups.set(g,[]);
  if(from.has(n.id))groups.get(g).push(n)
 }
 let transitions=[];
 for(const a of groups.values()){
  if(!a.length)continue;
  const center=list=>list.reduce((v,n)=>[v[0]+n.x/list.length,v[1]+n.y/list.length,v[2]+n.z/list.length],[0,0,0]);
  const c0=center(a.map(n=>from.get(n.id))),c1=center(a);
  for(const n of a)transitions.push([find(n.id),from.get(n.id),n,c0,c1])
 }
 selection=[];lineId=null;setTool('select');
 let p=preview={orig,demo:true,start:performance.now()};
 function tick(t){
  if(preview!==p)return;
  let f=(1-Math.cos((t-p.start)*.00185*(Number(page().pace)||1)))/2;
  for(let [n,a,b,c,d] of transitions)engine.tween(n,a,b,c,d,f);
  request(true);p.raf=requestAnimationFrame(tick)
 }
 actions();p.raf=requestAnimationFrame(tick)
};

function groupId(list){return list.length>1&&list[0].g&&list.every(n=>n.g===list[0].g)?list[0].g:null}
function compatible(list){
 let sets=list.map(n=>engine.components(n.asset)),keys=sets.flat(),sat=keys.every(k=>k.startsWith('sat:')),fsm=keys.every(k=>k.startsWith('part:'));
 if(list.length<2||new Set(keys).size!==keys.length)return null;
 const cad=rootCAD(keys[0]);if(cad&&keys.every(k=>rootCAD(k)===cad))return cad;
 if(!sat&&!fsm)return null;
 return sat?'sat':'fsm'
}
function properties(){
 let l=chosen(),a=selected(),n=a[0],html='',box=$('props'),action=l?.type||tool;
 if(isInk()||l){
  html=palette.map(c=>'<button class="color '+(c===(l?.ink||ink)?'on':'')+'" data-do="'+c+'" style="background:'+c+'" title="选择颜色"></button>').join('')+sep;
  if(action==='text'){
   if(l)html+=btn('edit','PenLine','编辑文字')+btn('smaller','Minus','','减小字号')+btn('bigger','Plus','','增大字号')
  }else{
   let width=l?.width||thick;
   html+='<select id="weight" aria-label="线宽">'+[1,2,3,4,6,9,14].map(v=>'<option '+(width===v?'selected':'')+' value="'+v+'">'+v+' px</option>').join('')+'</select>';
   if(action!=='pen'){
    if(action==='link'||l?.a)html+='<select id="lineStyle" aria-label="连线样式">'+Object.entries({curve:'曲线',straight:'直线',knee:'折线'}).map(([v,t])=>'<option value="'+v+'" '+((l?.shape||strokeType)===v?'selected':'')+'>'+t+'</option>').join('')+'</select>';
    html+=btn('dash','Minus','虚线','切换虚线',(l?.dash??dash)?'on':'');
    if(action==='link'||l)html+=btn('tip','ArrowRight','箭头','切换箭头',(l?.arrow??tip)?'on':'')
   }
  }
  if(l)html+=sep+btn('duplicate','Copy','','复制')+btn('delete','Trash2','','删除标注');
  else html+=sep+btn('done','Check','完成')
 }else if(n){
  const g=groupId(a),single=a.length===1;
  let name=single?n.name:(g?'已组合 · ':'已选 ')+a.length+' 件';
  html='<b title="'+esc(name)+'">'+esc(name)+'</b>'+sep;
  if(single&&tool==='select'&&['fsm','exploded','section'].includes(n.asset)){
    html='<select id="wholeView" title="切换整机视图" aria-label="整机视图">'+['fsm','exploded','section'].map(k=>'<option value="'+k+'" '+(n.asset===k?'selected':'')+'>'+esc(assets[k].name)+'</option>').join('')+'</select>'+sep
  }
  if(tool==='mirror'&&single){
    html+='<label>X° <input data-m="0" id="mx" type="number" min="-45" max="45" step="0.5" value="'+Number(n.m[0].toFixed(2))+'"></label><label>Y° <input data-m="1" id="my" type="number" min="-45" max="45" step="0.5" value="'+Number(n.m[1].toFixed(2))+'"></label>'+sep
  }
  if(tool==='mirror'||tool==='rotate'){
   html+=btn('animate',preview?'Pause':'Play',preview?'停止':'往复演示')+'<select id="rate" aria-label="摆动速度"><option value="0.55">慢速</option><option value="1" selected>常速</option><option value="2.25">快速</option></select>'+btn('reset','RotateCcw','','复位姿态')+btn('done','Check','完成')
  }else{
   if(single)html+=btn('rename','PenLine','重命名','重命名 F2');
   if(single&&engine.components(n.asset).length>1)html+=btn('split','UnfoldHorizontal','拆分','在新画布排开全部子件');
   if(!single)html+=btn(g?'ungroup':'group',g?'Ungroup':'Group',g?'取消组合':'组合','保留现有位置，整组拖动和转动');
   if(compatible(a))html+=btn('assemble','Magnet','原位拼装','恢复原模型中的装配位置和比例');
   if(engine.active&&a.some(isModel))html+=btn('rotate','Rotate3d','转动');
   if(engine.active&&single&&hasGlass(n))html+=btn('glass','Aperture','动镜片');
   html+=sep+btn('front','BringToFront','','向前放置')+btn('back','SendToBack','','向后放置')+btn('duplicate','Copy','','复制 Ctrl+D')+btn('delete','Trash2','','移除 Delete');
   if(single)html+=btn('more','SlidersHorizontal','','名称、缩放与空间位置')
  }
 }
 if(!html&&page().nodes.length>=2&&compatible(page().nodes)&&!page().lines.length){
  html=btn('allparts','Combine','整套拼装','将本页所有零件还原成整机')+sep+btn('pickall','SquareDashed','全选')
 }
 box.hidden=!html;box.innerHTML=html;
 if($('wholeView'))$('wholeView').onchange=e=>{
   const k=e.target.value;if(!['fsm','exploded','section'].includes(k))return;
   backup();if(n.name===assets[n.asset].name)n.name=assets[k].name;
   n.asset=k;n.q=engine.initQ(k);if(!engine.active)readImg(assets[k]);properties();changed()
  };
 if($('weight'))$('weight').onchange=e=>{thick=Number(e.target.value);if(l){backup();l.width=thick;changed()}};
 if($('lineStyle'))$('lineStyle').onchange=e=>{strokeType=e.target.value;if(l){backup();l.shape=strokeType;changed()}};
 all('[data-m]').forEach(b=>{b.onchange=()=>{const v=clamp(+b.value||0,-45,45);stop();backup();n.m[+b.dataset.m]=v;b.value=v;changed()};b.onkeydown=e=>{if(e.key==='Enter')b.blur()}})
}
function split(n){
 let keys=engine.components(n.asset);if(keys.length<2)return;
 let p=arr(keys,n.name+' · 拆分');let m=p.nodes.find(a=>engine.isMirror(a.asset));if(m)m.m=n.m.slice();addSheet(p);toast('拆分件已排在新画布上，原页面保留。')
}
function assemble(list){
 const type=compatible(list);if(!type){toast('请选同一套装配中互不重复的部件。');return}
 const allParts=engine.components(type),keys=list.flatMap(n=>engine.components(n.asset)),full=keys.length===allParts.length;
 const center=extent(list),s=Math.min(630,w*.52/view.k,h*.54/view.k);
 const c={x:center.cx,y:center.cy,z:0},q=engine.initQ(type),g=uid();backup();
 for(const n of list)Object.assign(n,engine.assemble(n,type,s,q,c),{g,m:[0,0]});
 selection=list.map(n=>n.id);lineId=null;
 if(full&&list.length===page().nodes.length){page().labels=false;paintTabs()}
 setTool('select');changed();if(list.length===page().nodes.length)fit();toast('已按原始模型位置拼装，可整组转动。取消组合后可移动单件。',3400)
}
function toggleGroup(){
 stop();
 const a=selected();if(a.length<2)return;
 backup();let g=groupId(a)?null:uid();a.forEach(n=>n.g=g);if(!g)selection=[];properties();changed()
}
function erase(){
 stop();
 const l=chosen();if(!l&&!selection.length)return;
 backup();
 if(l)page().lines=page().lines.filter(v=>v!==l);
 else {
  page().lines=page().lines.filter(v=>!(v.a&&selection.includes(v.a.id)&&selection.includes(v.b.id)));
  for(let t of page().lines)for(let key of ['a','b'])if(t[key]&&selection.includes(t[key].id))t[key]={p:pos(t[key])};
  page().nodes=page().nodes.filter(n=>!selection.includes(n.id));
 }
 selection=[];lineId=null;setTool('select');changed()
}
function duplicate(){
 stop();let l=chosen(),ns=selected();if(!l&&!ns.length)return;
 backup();const d=28/view.k;
 if(l){let v=cp(l);v.id=uid();if(v.p)v.p=V2(v.p,[d,d]);if(v.pts)v.pts=v.pts.map(p=>V2(p,[d,d]));if(v.a)for(let k of ['a','b'])v[k]={p:V2(pos(v[k]),[d,d])};page().lines.push(v);lineId=v.id}
 else{
  let copy=cp(ns),ids=new Map(),groups=new Map();
  for(let n of copy){ids.set(n.id,uid());n.id=ids.get(n.id);n.x+=d;n.y+=d;n.z+=Math.max(...copy.map(x=>x.s))*1.2;if(n.g){if(!groups.has(n.g))groups.set(n.g,uid());n.g=groups.get(n.g)}}
  for(let t of page().lines.slice())if(t.a&&ids.has(t.a.id)&&ids.has(t.b.id)){let v=cp(t);v.id=uid();v.a.id=ids.get(t.a.id);v.b.id=ids.get(t.b.id);page().lines.push(v)}
  page().nodes.push(...copy);selection=copy.map(n=>n.id)
 }
 setTool('select');changed()
}
function depth(forward){
 let a=selected(),b=extent(a),z=0,others=page().nodes.filter(n=>!a.includes(n)),c=extent(others);
 if(c)z=forward?c.near-b.far+2:c.far-b.near-2;
 backup();for(let n of a)n.z+=z;changed()
}
function detail(n){
 const size=n.s;
 modal('零件属性','<label>显示名称<input id="partName" maxlength="60" value="'+esc(n.name)+'"></label><div class="line"><label>相对缩放（%）<input id="scale" type="number" value="100" min="5" max="2000"></label><label>前后位置<input id="z" type="number" value="'+n.z.toFixed(1)+'"></label></div><p>前后位置沿画布深度调整。正值靠近观察者，数值按画布单位计算。</p><div class="line">'+btn('reset','RotateCcw','复位姿态')+'<span class="push"></span>'+btn('apply','Check','应用','','primary')+'</div>');
 $('content').querySelector('[data-do="apply"]').onclick=()=>{backup();n.name=$('partName').value.trim()||n.name;n.z=clamp(+$('z').value||0,-25000,25000);n.s=clamp(size*(+$('scale').value||100)/100,1,10000);dlg.close();properties();changed()};
 $('content').querySelector('[data-do="reset"]').onclick=()=>{backup();n.q=engine.initQ(n.asset);n.m=[0,0];dlg.close();properties();changed()}
}
function textDialog(p,l){
 modal(l?'修改文字':'添加文字','<input id="words" placeholder="例如：外圈保持固定" maxlength="120" value="'+esc(l?.text||'')+'"><div class="line"><div class="push"></div>'+btn('add','Check','确定','确定','primary')+'</div>');
 let submit=()=>{let s=$('words').value.trim();if(!s)return;backup();if(l)l.text=s;else{l=txt(s,p[0],p[1],ink);page().lines.push(l)}dlg.close();selection=[];lineId=l.id;setTool('select');changed()};
 $('words').focus();$('words').select();$('words').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit()};$('content').querySelector('button').onclick=submit
}
$('props').onclick=e=>{
 const k=e.target.closest('[data-do]')?.dataset.do;if(!k)return;
 const a=selected(),n=a[0],l=chosen();
 if(k[0]==='#'||k==='dash'||k==='tip'){
  if(l)backup();
  if(k[0]==='#'){ink=k;if(l)l.ink=k}
  if(k==='dash'){dash=!(l?.dash??dash);if(l)l.dash=dash}
  if(k==='tip'){tip=!(l?.arrow??tip);if(l)l.arrow=tip}
  properties();changed();return
 }
 switch(k){
  case 'animate':animate();return;
  case 'rename':changeName(n.asset,n);return;
  case 'done':lineId=null;setTool('select');return;
  case 'split':split(n);return;
  case 'assemble':assemble(a);return;
  case 'allparts':assemble(page().nodes);return;
  case 'pickall':selectAll();return;
  case 'group':case 'ungroup':toggleGroup();return;
  case 'rotate':setTool('rotate');return;
  case 'glass':setTool('mirror');return;
  case 'duplicate':duplicate();return;
  case 'delete':erase();return;
  case 'front':case 'back':depth(k==='front');return;
  case 'more':detail(n);return;
  case 'edit':textDialog(l.p,l);return;
  case 'smaller':case 'bigger':backup();l.size=clamp(l.size+(k==='bigger'?3:-3),8,120);changed();return;
  case 'reset':stop();backup();if(a.length>1){let t=extent(a);let q=a[0].q.slice();for(let m of a)Object.assign(m,engine.restore(m,{x:t.cx,y:t.cy,z:t.z},q,engine.initQ(a[0].asset)))}else if(tool!=='mirror')n.q=engine.initQ(n.asset);for(let m of a)m.m=[0,0];properties();changed()
 }
};
function selectAll(){selection=page().nodes.map(n=>n.id);lineId=null;setTool('select')}
function startMove(p,mode,extra={}){
 const items=selected(),c=extent(items);gesture={mode,init:p,last:p,orig:cp(items),c:c?{x:c.cx,y:c.cy,z:c.z}:null,moved:false,...extra}
}
function draft(p){let a=tool==='link'?snap(p):{p:world(p)},f=tool==='link';return tool==='pen'?{id:uid(),type:tool,pts:[a.p],ink,width:thick}:{id:uid(),type:tool,a,b:cp(a),d:[0,0],shape:f?strokeType:'straight',arrow:f?tip:tool==='arrow',dash,ink,width:thick}}
function endpoint(p,l,shift){
 if(l.type==='link')return snap(p);
 let b=world(p);if(shift){let a=pos(l.a),t=Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])/(Math.PI/4))*Math.PI/4;b=V2(a,[Math.cos(t),Math.sin(t)],dist(a,b))}
 return {p:b}
}
function snapTarget(n){
 if(!n||n.g||!['part:20','platform'].includes(n.asset))return;
 const choice=n.asset==='platform'?['housing']:['part:1','base'];
 return page().nodes.find(m=>!m.g&&choice.includes(m.asset)&&Math.hypot(m.x-n.x,m.y-n.y)<m.s*.31)
}
function dock(n,m){
 const type=m.asset==='part:1'?'mount':'fsm',q=m.q,overall=m.s*engine.meta(type).span/engine.meta(m.asset).span;
 const shift=engine.assemble(m,type,overall,q,{x:0,y:0,z:0});let c={x:m.x-shift.x,y:m.y-shift.y,z:m.z-shift.z};
 n.m=[0,0];Object.assign(n,engine.assemble(n,type,overall,q,c));m.g=n.g=uid();selection=[n.id,m.id];toast('已吸附到原装配位置，可整体移动。按住 Alt 拖动可跳过吸附。')
}
cvs.oncontextmenu=e=>e.preventDefault();
cvs.onpointerdown=e=>{
 if(!e.isPrimary||!ready||gesture)return;
 e.preventDefault();cvs.focus();stop();const p=pt(e);cvs.setPointerCapture(e.pointerId);
 if(e.button!==0||space||tool==='hand'){startMove(p,'pan',{base:{...view}});cvs.style.cursor='grabbing';return}
 if(tool==='text'){textDialog(world(p));return}
 if(isInk()){temp=draft(p);startMove(p,'draw');request();return}
 let lineH=lineHandle(p),modelH=modelHandle(p);
 if(tool==='select'&&lineH){startMove(p,'editLine',{key:lineH,origLine:cp(chosen())});return}
 if(tool==='select'&&modelH){startMove(p,modelH);return}
 let l=tool==='select'&&lineAt(p);
 if(l){lineId=l.id;selection=[];properties();startMove(p,'moveLine',{origLine:cp(l)});request();return}
 lineId=null;
 let target=hit(p);
 if(tool==='mirror'){
  if(!hasGlass(target?.n)){toast('请选择金色镜片、快反镜整机、控制平台或带镜片的镜座。');return}
  selection=[target.id];startMove(p,'mirror')
 }else if(target){
  toggleSelection(target.n,e.shiftKey||e.ctrlKey||e.metaKey);
  if(selection.includes(target.id))startMove(p,tool==='rotate'?'rotate':'move')
 }else if(tool==='rotate'&&selection.length)startMove(p,'rotate');
 else if(tool==='select'&&selection.length>1&&!e.shiftKey&&inside(p,rect(extent(selected()))))startMove(p,'move');
 else{if(!e.shiftKey)selection=[];startMove(p,'marquee',{end:p,extra:[...selection]})}
 properties();request()
};
cvs.onpointermove=e=>{
 let g=gesture,p=pt(e);if(!g){if(tool==='select')cvs.style.cursor=modelHandle(p)==='scale'?'nwse-resize':modelHandle(p)==='spin'?'crosshair':lineHandle(p)?'pointer':'default';return}
 if(!e.isPrimary)return;
 const px=p[0]-g.init[0],py=p[1]-g.init[1],dx=px/view.k,dy=py/view.k;
 if(!g.moved&&Math.hypot(px,py)<2)return;
 if(!g.moved&&!['draw','marquee','pan'].includes(g.mode))backup();
 g.moved=true;g.last=p;
 if(g.mode==='pan'){autoFit=false;view.x=g.base.x+px;view.y=g.base.y+py;request(true);return}
 if(g.mode==='marquee'){g.end=p;request();return}
 if(g.mode==='draw'){
  if(temp.type==='pen'){if(dist(temp.pts.at(-1),world(p))*view.k>=1.2)temp.pts.push(world(p))}
  else{temp.b=endpoint(p,temp,e.shiftKey);if(temp.type==='link'){hover=temp.b.id;let a=pos(temp.a),b=pos(temp.b);temp.d=[0,-Math.min(92/view.k,dist(a,b)*.27)]}}
  request();return
 }
 if(g.mode==='editLine'||g.mode==='moveLine'){
  const l=chosen(),o=g.origLine;
  if(g.mode==='moveLine'){
   if(l.type==='text')l.p=V2(o.p,[dx,dy]);
   else if(l.type==='pen')l.pts=o.pts.map(t=>V2(t,[dx,dy]));
   else if(l.type==='link'&&(l.a.id||l.b.id)){l.shape=o.shape==='straight'?'curve':o.shape;l.d=V2(o.d,[dx,dy],l.shape==='curve'?2:1)}
   else for(const k of ['a','b'])l[k]={p:V2(pos(o[k]),[dx,dy])}
  }else if(g.key==='curve'){l.d=V2(o.d,[dx,dy],l.shape==='curve'?2:1)}
  else{l[g.key]=l.type==='link'?snap(p):{p:world(p)};hover=l[g.key].id}
  request();return
 }
 const c=g.c,cc=screen([c.x,c.y]),r=Math.atan2(g.init[1]-cc[1],g.init[0]-cc[0])-Math.atan2(p[1]-cc[1],p[0]-cc[0]);
 const fine=e.shiftKey?.15:1;
 for(let o of g.orig){
  let n=find(o.id);if(!n)continue;
  switch(g.mode){
   case 'move':n.x=o.x+dx;n.y=o.y+dy;break;
   case 'rotate':Object.assign(n,engine.rotate(o,c,py*.45*fine,px*.45*fine));break;
   case 'spin':Object.assign(n,engine.rotate(o,c,0,0,r*180/Math.PI));break;
   case 'scale':Object.assign(n,engine.rotate(o,c,0,0,0,clamp(dist(p,cc)/Math.max(3,dist(g.init,cc)),.04,24)));break;
   case 'mirror':n.m=[clamp(o.m[0]+py*.16*fine,-45,45),clamp(o.m[1]+px*.16*fine,-45,45)];
    if($('mx')){$('mx').value=n.m[0].toFixed(2);$('my').value=n.m[1].toFixed(2)}break
  }
 }
 if(g.mode==='move'&&g.orig.length===1&&!e.altKey){hover=snapTarget(find(g.orig[0].id))?.id||null}
 request(true)
};
function finish(e){
 const g=gesture;if(!g)return;
 let p=g.last;gesture=null;hover=null;
 if(g.mode==='draw'){
  if(g.moved&&temp&&(temp.type==='pen'||dist(g.init,p)>4)){backup();page().lines.push(temp);changed()}
  temp=null;request()
 }else if(g.mode==='marquee'){
  if(g.moved){
   const a=[Math.min(g.init[0],p[0]),Math.min(g.init[1],p[1]),Math.max(g.init[0],p[0]),Math.max(g.init[1],p[1])];
   let ns=page().nodes.filter(n=>inside(screen([n.x,n.y]),a));let groups=ns.map(n=>n.g).filter(Boolean);
   selection=[...new Set([...g.extra,...ns.map(n=>n.id),...page().nodes.filter(n=>groups.includes(n.g)).map(n=>n.id)])]
  }
  request()
 }else if(g.mode==='pan'){cvs.style.cursor=tool==='hand'?'grab':'default'}
 else if(g.moved){
  if(g.mode==='move'&&selection.length===1&&!e.altKey){let n=selected()[0],m=snapTarget(n);if(m)dock(n,m)}
  changed()
 }
 properties();request()
}
cvs.onpointerup=cvs.onpointercancel=finish;
cvs.ondblclick=e=>{
 if(isInk())return;const p=pt(e),l=lineAt(p);if(l?.type==='text')return textDialog(l.p,l);
 const a=hit(p);if(!a)return fit();
 if(page().labels){let b=nameBox(a.n);if(Math.abs(b.x-p[0])<b.width/2&&Math.abs(b.y-p[1])<b.size/2+6)return changeName(a.n.asset,a.n)}
 if(!isModel(a.n))return detail(a.n);
 selection=[a.id];lineId=null;setTool(hasGlass(a.n)&&engine.isMirror(a.key)?'mirror':'rotate')
};
cvs.addEventListener('wheel',e=>{e.preventDefault();if(!gesture)zoomAt(pt(e),Math.exp(-clamp(e.deltaY,-210,210)*.00145))},{passive:false});

function download(blob,name){
 const url=URL.createObjectURL(blob),el=document.createElement('a');el.download=name;el.href=url;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
async function png(){
 try{
  for(const n of page().nodes)if(pics[n.asset])await pics[n.asset].decode();
  let f=clamp(2500/Math.max(w,h),1,4),c=document.createElement('canvas');c.width=Math.round(w*f);c.height=Math.round(h*f);
  let g=c.getContext('2d');engine.draw(page().nodes,view,w,h,f);
  g.fillStyle='#f4f7fc';g.fillRect(0,0,c.width,c.height);g.drawImage(gl,0,0,c.width,c.height);g.scale(f,f);layer(g,false);
  c.toBlob(b=>{if(b)download(b,page().name+'-演示图.png');else toast('截图未生成，请重试。')},'image/png')
 }finally{request(true)}
}
$('save').onclick=()=>{
 modal('导出演示','<p>想让对方接着拖动或修改，请发送可编辑工程。对方在同一网页中点击「导入」即可还原所有页面。</p>'+btn('json','FileJson','可编辑工程　·　JSON','导出全部页面','wide')+btn('png','Image','当前画面　·　PNG','保存当前可见范围','wide')+'<p>图片仅包含当前可见范围。导出前可按 F 显示全部。工程包含导入的模型、图片与自定义名称，请只发给项目参与者。</p>');
 document.querySelector('[data-do=json]').onclick=()=>{dlg.close();stop();download(new Blob([JSON.stringify(doc)],{type:'application/json'}),'光机演示-'+doc.pages.length+'页-'+Date.now()+'.json')};
 document.querySelector('[data-do=png]').onclick=()=>{dlg.close();png()}
};
function validate(d){
 const assert=a=>{if(!a)throw Error('Invalid data')},num=v=>Number.isFinite(v)&&Math.abs(v)<1e8,arr=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(num),str=(v,len)=>typeof v==='string'&&v.length<=len;
 assert(d?.format==='optics-board-1'&&Array.isArray(d.pages)&&d.pages.length>0&&d.extra&&Number.isInteger(d.index)&&d.index>=0&&d.index<d.pages.length);
 for(const [k,a] of Object.entries(d.extra)){
  assert(/^img:[a-z0-9]+$/.test(k)&&k===a.key&&str(a.name,80)&&a.ratio>0&&num(a.ratio)&&str(a.src,20000000)&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(a.src));
  a.id='';a.group='本机图片'
 }
 d.models??={};d.names??={};
 const valid=new Set(Object.keys(assets).filter(k=>!k.startsWith('img:')&&!k.startsWith('cad:')).concat(Object.keys(d.extra)));
 for(const obj of [d.names,d.models,d.extra])assert(obj&&typeof obj==='object'&&!Array.isArray(obj));
 for(const [k,a] of Object.entries(d.models)){
  assert(/^cad:[a-z0-9]{1,16}$/.test(k)&&a&&str(a.name,60)&&engine.active);
  window.validateStepPack(a.pack);valid.add(k);
  if(a.pack.names.length>1)a.pack.names.forEach((_,i)=>valid.add(k+':'+i))
 }
 for(const [key,v] of Object.entries(d.names))assert(valid.has(key)&&str(v,60)&&v.trim());
 for(const p of d.pages){
  assert(str(p.name,100)&&Array.isArray(p.nodes)&&p.nodes.length<=10000&&Array.isArray(p.lines));
  if(p.start){assert(Array.isArray(p.start)&&p.start.every(n=>str(n.id,64)&&arr(n.q,4)&&arr(n.m,2)&&n.s>0&&arr([n.x,n.y,n.z,n.s],4)))}
  const ids=new Set();for(let n of p.nodes){
   assert(str(n.asset,40)&&valid.has(n.asset)&&str(n.id,64)&&!ids.has(n.id)&&str(n.name,100)&&arr([n.x,n.y,n.z,n.s,n.ratio],5)&&n.ratio>0&&n.s>0&&arr(n.q,4)&&arr(n.m,2));ids.add(n.id)
  }
  for(let l of p.lines){
   assert(str(l.id,64)&&/^#[a-f0-9]{6}$/i.test(l.ink));
   if(l.type==='text')assert(str(l.text,500)&&num(l.size)&&arr(l.p,2));
   else if(l.type==='pen')assert(l.pts.length&&l.pts.every(a=>arr(a,2))&&num(l.width));
   else{assert(['link','line','arrow'].includes(l.type)&&num(l.width)&&arr(l.d,2)&&['curve','knee','straight'].includes(l.shape));for(let a of [l.a,l.b])assert(arr(a.p,2)&&(!a.id||(ids.has(a.id)&&arr(a.local,3))))}
  }
 }
 return d
}
let importing=false;
async function openProject(file){
 const d=validate(JSON.parse(await file.text()));
 if(!confirm('导入 '+d.pages.length+' 页演示工程并替换本机草稿？可用撤销恢复。'))return;
 const old=doc;stop();backup();
 try{doc=d;loadExtra();changePage(doc.index);toast('已还原全部页面、素材、名称、三维姿态和连线。')}
 catch(e){doc=old;undo.pop();loadExtra();changePage(doc.index);throw e}
}
async function addImage(file,pos){
 const url=URL.createObjectURL(file),im=new Image();im.src=url;
 try{await im.decode()}catch{throw Error('无法识别图片，请检查文件是否完整。')}finally{URL.revokeObjectURL(url)}
 const f=Math.min(1,2048/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*f));c.height=Math.max(1,Math.round(im.height*f));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 const key='img:'+uid(),name=(file.name||'图片').replace(/\.[^.]+$/,'').trim().slice(0,50)||'图片';
 const a={key,name,src:c.toDataURL('image/webp',.92),ratio:c.width/c.height,group:'本机图片',id:''};
 backup();doc.extra[key]=a;assets[key]={...a};originals[key]=name;lib='mine';$('search').value='';library();addAt(key,pos,false);
 return name+' 已添加为图片。'
}
async function addModel(file,pos){
 if(!engine.active)throw Error('导入 STP 需要 WebGL 2，请开启图形加速。');
 if(!window.readStep)throw Error('三维解析器未加载，请重新打开演示板。');
 const key='cad:'+uid(),name=file.name.replace(/\.ste?p$/i,'').trim().slice(0,50)||'导入模型';
 const pack=await window.readStep(file),entry={pack,name};
 registerCAD(key,entry);
 backup();doc.models[key]=entry;lib='mine';$('search').value='';library();addAt(key,pos,false);
 return pack.names.length>1?'已导入 '+pack.names.length+' 件。点「拆分」即可单独摆放和转动。':'已导入一个三维零件，可以移动、转动和连线。'
}
async function importFiles(files,pos){
 if(!files.length||importing||!ready||dlg.open)return;
 if(files.length>1&&files.some(f=>/\.json$/i.test(f.name)))return toast('请一次只选择一个 JSON 工程，模型和图片可以多选。');
 importing=true;stop();const failed=[];let done=0,msg='';
 try{
  if(files.some(f=>/\.ste?p$/i.test(f.name))){
   modal('正在导入本机素材','<p id="importStatus"></p><progress aria-label="正在生成三维模型"></progress><p>文件在本机处理，较大的装配体需要更多时间。</p>');
   $('close').hidden=true;dlg.oncancel=e=>e.preventDefault()
  }
  for(let i=0;i<files.length;i++){
   const f=files[i],at=[pos[0]+(i%5)*19/view.k,pos[1]+(i%5)*19/view.k];
   if(dlg.open)$('importStatus').textContent=(i+1)+' / '+files.length+'　'+f.name;
   try{
    if(/\.json$/i.test(f.name)){await openProject(f);continue}
    if(/\.ste?p$/i.test(f.name))msg=await addModel(f,at);
    else if(/\.(jpe?g|png|webp)$/i.test(f.name)||/^image\/(jpeg|png|webp)$/.test(f.type))msg=await addImage(f,at);
    else throw Error('支持 STP、STEP、JPG、JPEG、PNG、WebP 和 JSON 工程。');
    done++
   }catch(e){failed.push(f.name+'　'+(/\.json$/i.test(f.name)?'无法读取工程。请检查文件是否为演示板导出的 JSON，或是否支持三维渲染。':(e.message||'文件无法读取。')))}
  }
 }finally{if(dlg.open)dlg.close();$('close').hidden=false;dlg.oncancel=null;importing=false;request(true)}
 if(failed.length)modal('有 '+failed.length+' 个文件未导入',failed.map(s=>'<p>'+esc(s)+'</p>').join(''));
 else if(done)toast(done>1?'已导入 '+done+' 份素材，可从素材库「本机」重复使用。':msg,3900)
}
$('load').onclick=()=>$('file').click();
$('addPic').onclick=()=>$('pics').click();
$('file').onchange=$('pics').onchange=e=>{const list=[...e.target.files];e.target.value='';importFiles(list,world([w/2,h/2]))};
let dropTimer;
const clearDrop=()=>{clearTimeout(dropTimer);$('dropFiles').hidden=true};
document.ondragover=e=>{
 if(!e.dataTransfer.types.includes('Files'))return;
 e.preventDefault();if(dlg.open||!ready||importing)return;
 e.dataTransfer.dropEffect='copy';$('dropFiles').hidden=false;clearTimeout(dropTimer);dropTimer=setTimeout(clearDrop,320)
};
document.ondragleave=e=>{if(!e.relatedTarget)clearDrop()};
document.ondrop=e=>{e.preventDefault();clearDrop();importFiles([...e.dataTransfer.files],world(area.contains(e.target)?pt(e):[w/2,h/2]))};
document.addEventListener('paste',e=>{if(!dlg.open&&e.clipboardData.files[0])importFiles([...e.clipboardData.files],world([w/2,h/2]))});

function show(f){
 (f?area:document.querySelector('header')).insertBefore($('motion'),f?$('exit'):$('previous'));
 document.body.classList.toggle('present',f);selection=[];lineId=null;setTool('select');autoFit=true;
 if(f)document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
}
$('present').onclick=()=>show(true);$('exit').onclick=()=>show(false);
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('present'))show(false)});
$('previous').hidden=true;
$('help').onclick=()=>{
 modal('用零件搭一场演示',[
 ['摆放零件','从素材库把零件拖到画布，或点击添加。拖住物体直接移动，角点缩放，顶部圆柄做平面旋转。用滚轮缩放，按住空格拖动画布，按 F 查看全部。'],
 ['导入素材','点素材库上方的「STEP / STP / JPG」或直接将文件拖进画布。导入的模型和图片可在「本机」重复使用。为便于辨认，演示板会提亮深色表面，并将本款快反镜的反射面显示为金色。支持 STP、STEP（单文件上限 80 MB）、JPG、JPEG、PNG 和 WebP。多件模型可按文件中的实体拆分。'],
 ['重命名','选中零件点「重命名」或按 F2。也可双击画布上的名称，或右击素材库中的零件。勾选同步后，所有页面中的同款零件都会更新。'],
 ['整机视图','在「常用」里的「整机」栏拖入分解整机或剖切整机，也可以点「并排查看」。选中快反镜后，可在浮动菜单里切换外观、分解和剖切。'],
 ['拆开与拼装','选整机后点「拆分」，各零件会在新页面上排开。框选或 Shift 多选后点「组合」，物件按当前摆法一起移动和转动。「原位拼装」会按模型坐标和原始比例复位。'],
 ['吸附与转动','把金色反射镜拖到无镜片机身或镜座上，会自动吸附。按住 Alt 可跳过。点「三维转动」拖动零件，点「镜片偏转」只动金色镜片。按住 Shift 可微调，点「往复演示」能预览不同速度。'],
 ['画出连接关系','选「连线」，从一个零件拖向另一个。两端会跟随物件。切回选择工具，拖动线的中点改弧度，拖端点重新连接。普通线、箭头、画笔和文字留在画布上。'],
 ['回放动作','摆好初始状态后点「记起点」，移动或转动任意零件，再点「回放动作」。页面会在两个姿态之间往复演示。点击旁边的 × 可清除起点。'],
 ['保存与回传','本机自动保存一份草稿。用「导出」保存 JSON 工程，其他人可在演示板中导入继续操作。PNG 可直接发给对方看。'],
 ['使用范围','卫星按原始三维几何位置分组，名称供演示辨认。自由组合、角度和动画用于沟通，不校核干涉、机械行程或光路。']
 ].map(([a,b])=>'<b>'+a+'</b><p>'+b+'</p>').join(''));
};
document.onkeydown=e=>{
 if(dlg.open||e.target.matches('input,select,textarea')||gesture)return;
 const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
 if(ctrl){if(!['a','z','d','y','g','s'].includes(k))return;e.preventDefault();if(k==='a')selectAll();if(k==='s')$('save').click();if(k==='d')duplicate();if(k==='g')toggleGroup();if(k==='z'||k==='y')(e.shiftKey||k==='y'?$('redo'):$('undo')).click();return}
 if(e.code==='Space'){e.preventDefault();space=true;cvs.style.cursor='grab';return}
 if(k==='delete'||k==='backspace'){e.preventDefault();erase();return}
 if(k==='escape'){if(document.body.classList.contains('present'))show(false);else{selection=[];lineId=null;setTool('select')}return}
 if(k==='f2'){e.preventDefault();const a=selected();if(a.length===1)changeName(a[0].asset,a[0]);else toast('请先选中一个零件。');return}
 if(k==='f')fit();const m={v:'select',h:'hand',r:'rotate',m:'mirror',p:'pen',a:'arrow',l:'line',c:'link',t:'text'};if(m[k])setTool(m[k]);
 if(k.startsWith('arrow')&&selection.length){e.preventDefault();stop();if(!e.repeat)backup();for(let n of selected()){let d=(e.shiftKey?10:1)/view.k;n.x+=k==='arrowleft'?-d:k==='arrowright'?d:0;n.y+=k==='arrowup'?-d:k==='arrowdown'?d:0}changed()}
};
document.onkeyup=e=>{if(e.code==='Space'){space=false;cvs.style.cursor='default'}};window.onblur=()=>space=false;
window.matchMedia('(max-width:880px)').addEventListener('change',ev=>collapse(ev.matches));window.addEventListener('pagehide',()=>{stop();persist()});
async function start(){
 let draft;try{draft=await storage();if(draft)validate(draft)}catch(e){
  if(draft){$('busy').textContent='无法读取本机草稿，已保留原数据。请检查三维加速和程序版本后重试。';return}
  draft=null
 }
 doc=draft||initial();if(!engine.active){for(let k of Object.keys(engine.catalog))readImg(assets[k]);for(let b of all('[data-tool=rotate],[data-tool=mirror]'))b.disabled=true}
 loadExtra();resize();ready=true;changePage(doc.index);paint();$('busy').hidden=true;new ResizeObserver(resize).observe(area);
}
start().catch(e=>{console.error(e);$('busy').textContent='无法读取素材，请刷新页面。'})
})();