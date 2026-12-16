'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const canvas=$('#view'),explore=$('#explore'),info=$('#info'),pad=$$('#pad button'),stairLinks=$('#links');
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const groups=[
 [['Entrance & dining',8,9,6,7,16,15],['Gallery & living',10,14,11,12,13],['Parents’ suite',3,4,5],['Master suite',0,1,2]],
 [['Family living · half-landing',26,27,29,28],['Bedroom level',23,24,25],['Abhiraami’s suite',20,21,22],['Arundhati’s suite',17,18,19]],
 [['Study & cinema',30,31,32],['Lower landing',34,33,35]]
];
groups[0].push(['Entrance & garden',36,37,38,39],['Kitchen & utility details',40,41,45]);
groups[1].push(['Zen garden',42]);
groups[2].push(['Porch & garden',43,44]);
const styleNames=['Kerala','Mediterranean','Minimalist','Farmhouse'];
const stylesMenu=$('#stylesMenu'),styleButton=$('#stylesButton');
function openStyles(show){
 stylesMenu.hidden=!show;styleButton.setAttribute('aria-expanded',String(show));
 if(show){turnOff();$('#stylesMenu [aria-pressed=true]').focus({preventScroll:true})}
}
function pickStyle(i){
 cam.theme=i;
 styleButton.querySelector('span').textContent=styleNames[i];
 styleButton.setAttribute('aria-label','Interior style, '+styleNames[i]);
 $$('#stylesMenu .option').forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
 openStyles(false);canvas.focus({preventScroll:true});mark()
}
function initStyles(){
 styleButton.onclick=()=>openStyles(stylesMenu.hidden);
 $('#closeStyles').onclick=()=>{openStyles(false);styleButton.focus()};
 $$('#stylesMenu .option').forEach((b,i)=>b.onclick=()=>pickStyle(i));
 document.addEventListener('pointerdown',e=>{
  if(!stylesMenu.hidden&&!stylesMenu.contains(e.target)&&!styleButton.contains(e.target))openStyles(false)
 });
 document.addEventListener('focusin',e=>{
  if(!stylesMenu.hidden&&!stylesMenu.contains(e.target)&&e.target!==styleButton)openStyles(false)
 });
}
const nearby={
 6:[[40,'Breakfast counter'],[41,'Fridge & racks']],7:[[38,'Utility entrance'],[45,'Porch view']],
 9:[[16,'Patio basin'],[39,'Garden steps']],15:[[16,'Patio basin']],16:[[15,'Powder room'],[39,'Garden steps']],
 24:[[25,'Garden entry'],[42,'Zen garden']],25:[[42,'Zen garden'],[24,'Paludarium']],42:[[24,'Paludarium']],
 35:[[43,'Lower porch'],[44,'Lower garden']],43:[[35,'Sit-out'],[44,'Lower garden']],44:[[35,'Sit-out'],[43,'Lower porch']],
 36:[[37,'Upper porch'],[38,'Utility entrance']],37:[[36,'Entrance lobby'],[38,'Utility entrance']],38:[[45,'Porch view'],[7,'Utility']],45:[[37,'Upper porch'],[38,'Utility entrance']],
 39:[[16,'Patio basin'],[9,'Dining']],40:[[41,'Fridge & racks'],[6,'Kitchen']],41:[[40,'Breakfast counter'],[7,'Utility']]
};
const angles={
 2:[[4.093,-1.492,3.237,-.321,-.327,1.272],[4.947,-1.604,4.583,-.263,.106,1.59]],
 5:[[-4.302,9.859,-4.94,11.165,-.347,1.282],[-5.974,9.885,-5.789,11.243,.055,1.554]],
 19:[[4.093,-1.492,3.237,-.321,-.327,1.272],[4.916,-1.585,4.657,-.263,.112,1.603]],
 22:[[-1.839,-3.453,-.942,-2.152,-.304,1.272],[-1.871,-3.467,-2.083,-2.145,.105,1.593]],
 33:[[4.041,-1.47,3.037,-.331,-.33,1.271],[4.954,-1.541,4.717,-.302,.055,1.57]]
};
function focusBath(index,mode){
 let [x,z,tx,tz,pitch,fov]=angles[index][mode];
 turnOff();selected=index;activeName=stops[index][1];
 Object.assign(cam,{x,z,pitch,fov,yaw:Math.atan2(tx-x,z-tz),eyeAdjust:mode?-.18:-.184});
 $('#inspection').textContent=mode===0?'Countertop basin and western WC':index===2?'Rain shower, twin shoulder sprays and six body jets. The slim unit with a blue display controls the steam.':(index===19||index===22)?'Rain shower, twin shoulder sprays and six body jets':'Shower area with a glass partition';
 mark();update();canvas.focus({preventScroll:true})
}
function contextualLinks(){
 let index=selected>=0?selected:stops.findIndex(v=>v[1]===locate(cam.floor,cam.x,cam.z));
 if(index===-1&&cam.floor===0&&cam.z>9.6&&cam.z<13.11&&cam.x> -2.09&&cam.x<.13)return [[37,'Upper porch'],[38,'Utility entrance']];
 if(angles[index])return [[-1,'Basin & WC',index],[-2,index===2?'Jets & steam':index===19||index===22?'Rain & jets':'Shower',index]];
 return nearby[index]||null;
}

const homes=[8,26,30],names=['GF   /   Ground floor','GF-1   /   Half-landing','GF-1   /   Bedroom level','GF-2   /   Lower floor'];
let cam={x:0,z:0,floor:0,yaw:0,pitch:0,night:0,fov:1.145};
let tick=0,dirty=true,prev=0,lastMove=0,speed=1,drag=null,keys=new Set(),tap=null,render,stage=0,targetNight=0,vel=0,selected=-1,activeName='',lastLabel='',mapFloor=0,frameTimer,fadeTimer,lastLink='';
const homeView=()=>getLevel(cam.floor);
const turnOff=()=>{keys.clear();drag=null;tap=null;pad.forEach(b=>b.classList.remove('down'))};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function visit(index,initial=false){
 const [floor,name,x,z,yaw,pitch]=stops[index];
 openStyles(false);$('#inspection').textContent='';cam.eyeAdjust=0;
 turnOff();selected=index;activeName=name;lastLabel='';
 if(explore.open)explore.close();if(info.open)info.close();
 Object.assign(cam,{x,z,yaw,pitch,floor,fov:1.145});
 if(!initial&&!reduced){let f=$('#veil');f.style.transition='none';f.style.opacity='.74';void f.offsetWidth;f.style.transition='opacity .25s';f.style.opacity='0'}
 mark();update();canvas.focus({preventScroll:true});
}
function changeLight(t,instant=false){
 targetNight=t;if(reduced||instant)cam.night=t;
 $('#day').setAttribute('aria-pressed',!t);$('#night').setAttribute('aria-pressed',!!t);mark()
}
function linksFor(){
 let {floor:y,x,z}=cam;
 if(y===0&&x> -1.92&&x<.051&&z>-.34&&z<2.45)return [[26,'Family living'],[23,'Bedroom level']];
 if(y===-1.65)return x>3.1&&z<2.578?[[10,'Upper gallery'],[23,'Bedrooms']]:[[23,'Bedroom level']];
 if(y===-3.15&&x>-2.35&&x<.01&&z>-.19&&z<2.641)return [[26,'Family living'],[34,'GF-2 landing']];
 if(y===-6.3&&z>-.12&&x>-2.16)return [[23,'Bedroom level']];
 return []
}
function update(){
 let name=selected>=0?activeName:locate(cam.floor,cam.x,cam.z);
 if(lastLabel!==name){
 $('#room').textContent=name;$('#tag').textContent=names[levels.indexOf(cam.floor)];
 $$('#tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===homeView()));
 lastLabel=name
 }
 let localLinks=contextualLinks(),list=localLinks||linksFor(),id=String(list);
 if(id!==lastLink){
 stairLinks.innerHTML='';list.forEach(([i,t,room])=>{
 let b=document.createElement('button');b.innerHTML='<svg><use href="#'+(localLinks?'look':'steps')+'"/></svg>'+t;b.onclick=()=>i<0?focusBath(room,-1-i):visit(i);stairLinks.append(b)});
 lastLink=id
 }
 $('#guide').style.opacity=(list.length||stage)?'0':'1'
}
function mapPlan(f){
 mapFloor=f;
 $$('#mapTabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===f));
 let available=groups[f],ids=available.flatMap(g=>g.slice(1)),here=selected>=0?selected:stops.findIndex(v=>v[1]===locate(cam.floor,cam.x,cam.z));
 const slabs=house.floors.filter(q=>getLevel(q[0])===f);
 let mini=Math.min(...slabs.map(v=>v[1])),maxi=Math.max(...slabs.map(v=>v[3])),minz=Math.min(...slabs.map(v=>v[2])),maxz=Math.max(...slabs.map(v=>v[4]));
 const scale=30,W=(maxi-mini)*scale+38,H=(maxz-minz)*scale+40;
 const X=x=>(x-mini)*scale+19,Y=z=>(z-minz)*scale+20;
 function rect(x,z,r,s,fill,stroke='none',width=1){
 return '<rect x="'+X(x)+'" y="'+Y(z)+'" width="'+Math.max(.3,(r-x)*scale)+'" height="'+Math.max(.3,(s-z)*scale)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'}
 let svg='<svg viewBox="0 0 '+W+' '+H+'" role="group" aria-label="Choose a room on the floor plan">';
 for(let [y,x,z,r,s,m] of slabs)svg+=rect(x,z,r,s,(x===-9.31||x===-9.75||x===5.786||x===-6.459&&z>.3)?'#d1deca':m.startsWith('ac5')?'#e1c8ad':y===-1.65?'#ccdbcc':'#fffcf5','#948975',1.12);
 for(let [y,x,z,r,s,kind] of house.obstacles){
 if(getLevel(y)!==f)continue;
 svg+=rect(x,z,r,s,kind===0?'#48574e':'#e0d6c4',kind===0?'#48574e':'#b5a995',kind===0?1.14:.5)}
 svg+=rect(.013,.06,4.189,2.29,'#dedace','#708076',1.15);
 for(let i=0;i<11;i++)svg+=rect(.01+i*.299,.078,.033+i*.299,2.29,'#877f6c');
 svg+=rect(.012,1.141,3.176,1.206,'#5b655b');
 const label=(x,z,txt)=>'<text x="'+X(x)+'" y="'+Y(z)+'" text-anchor="middle" font-size="10" letter-spacing="1.55" fill="#776d59" font-weight="600">'+txt+'</text>';
 if(f==0)svg+=label(2.035,4.174,'OPEN BELOW');
 
 let listing=$('#listing');listing.innerHTML='';
 let n=0;
 for(let [title,...items] of available){
 let h=document.createElement('h3');h.textContent=title;listing.append(h);
 for(let id of items){
 let v=stops[id],b=document.createElement('button'),num=++n;
 let on=here===id?'on':'';
 b.innerHTML='<span>'+String(num).padStart(2,'0')+'</span>'+v[1];b.onclick=()=>visit(id);b.className=on;
 b.onmouseenter=()=>$('#pin'+id)?.classList.add('on');
 b.onmouseleave=()=>{if(id!==here)$('#pin'+id)?.classList.remove('on')};
 listing.append(b);
 let x=X(v[6]),z=Y(v[7]),rad=f===0?15.1:12.5;
 svg+='<g role="button" tabindex="0" id="pin'+id+'" class="pin '+on+'" data-id="'+id+'" aria-label="'+v[1]+'" transform="translate('+x+' '+z+')"><title>'+v[1]+'</title><circle r="'+rad+'"/><text y="4.3">'+num+'</text></g>'
 }}
 if(f===homeView()){
 let x=X(cam.x),z=Y(cam.z);
 svg+='<g pointer-events="none" transform="translate('+x+' '+z+') rotate('+(cam.yaw*180/Math.PI)+')" fill="#e17c31" stroke="#fff9ed" stroke-width="1.6"><path d="M0 -14 6 -2 0 -4 -6 -2 Z"/><circle r="5.5"/></g>'
 }
 $('#svgwrap').innerHTML=svg+'</svg>';
 for(let b of $$('.pin')){
 b.onclick=()=>visit(+b.dataset.id);
 b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();b.onclick()}}
 }
 listing.scrollTop=0
}
function showMap(){openStyles(false);if(explore.open){explore.close();return}turnOff();mapPlan(homeView());explore.showModal();$('#listing .on')?.scrollIntoView({block:'nearest'})}
function mark(){dirty=true;if(!tick)tick=requestAnimationFrame(draw)}
function draw(now){
 tick=0;const dt=Math.min(.067,(now-prev)/1000||.016);prev=now;
 let before=dirty;dirty=false;
 let key=k=>keys.has(k)?1:0;
 let dz=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown'),dx=key('KeyD')-key('KeyA');
 let da=key('ArrowRight')-key('ArrowLeft'),dp=key('KeyQ')-key('KeyE');
 let moving=dx||dz||da||dp||tap;
 if(moving){
 cam.yaw+=da*dt*1.55;cam.pitch=clamp(cam.pitch+dp*dt*1.085,-1.39,1.39);
 let step=dt*(key('ShiftLeft')||key('ShiftRight')?2.68:1.57)/Math.max(1,Math.hypot(dx,dz));
 if(dx||dz||tap){
 if(cam.eyeAdjust){cam.eyeAdjust=0;cam.fov=1.145;$('#inspection').textContent=''}
 selected=-1;let a=cam.yaw;
 if(tap){
 let pace=Math.min(tap.l,1.82*dt);tap.l-=pace;
 moveBy(cam,Math.sin(tap.a)*pace,-Math.cos(tap.a)*pace);if(tap.l<.001)tap=null
 }else moveBy(cam,step*(Math.cos(a)*dx+Math.sin(a)*dz),step*(Math.sin(a)*dx-Math.cos(a)*dz))
 }
 lastMove=now;before=true;stage=1;update()
 }
 if(cam.night!==targetNight){
 cam.night+=clamp(targetNight-cam.night,-dt*2.35,dt*2.35);
 if(Math.abs(cam.night-targetNight)<.003)cam.night=targetNight;before=true
 }
 if(before){
 const low=(moving||drag?.moved)&&window.innerWidth>1150;
 render(cam,low?.76:1);
 if(low){clearTimeout(frameTimer);frameTimer=setTimeout(mark,155)}
 }
 if(moving||cam.night!==targetNight)mark();
}
function zoom(v){cam.fov=clamp(cam.fov+v,.649,cam.eyeAdjust?1.646:1.405);mark()}
function bind(){
 initStyles();
 $$('#tabs button').forEach((b,i)=>b.onclick=()=>visit(homes[i]));
 $$('#mapTabs button').forEach((b,i)=>b.onclick=()=>mapPlan(i));
 $('#showMap').onclick=showMap;$('#day').onclick=()=>changeLight(0);$('#night').onclick=()=>changeLight(1);
 $('#helpButton').onclick=()=>{openStyles(false);turnOff();info.showModal()};
 for(const d of [explore,info]){
 d.querySelector('.close').onclick=()=>d.close();d.onclose=()=>canvas.focus({preventScroll:true});
 d.addEventListener('click',e=>{let r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()})
 }
 const full=$('#full');
 if(!document.fullscreenEnabled)full.style.display='none';
 full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
 document.addEventListener('fullscreenchange',()=>{full.querySelector('use').setAttribute('href',document.fullscreenElement?'#shrink':'#expand');mark()});
 window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.code;
 if(explore.open||info.open){if(k==='KeyM'&&explore.open)explore.close();return}
 if(k==='Escape'&&!stylesMenu.hidden){openStyles(false);styleButton.focus();return}
 if(k==='KeyV'&&!e.repeat){pickStyle((cam.theme+1)%4);return}
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyS','KeyD','KeyW','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(k)){
 e.preventDefault();if(!stylesMenu.hidden)openStyles(false);tap=null;keys.add(k);for(let b of pad)if(b.dataset.move===k)b.classList.add('down');mark();return}
 if(k==='Minus'||k==='Equal'||k==='NumpadAdd'||k==='NumpadSubtract'){zoom(k==='Minus'||k==='NumpadSubtract'?.05:-.05);return}
 if(e.repeat)return;
 if(k==='KeyM')showMap();else if(k==='KeyF')full.click();else if(k==='KeyN')changeLight(1-targetNight);else if(k==='Home'){e.preventDefault();visit(8)}
 else if(k==='Slash'||k==='F1'){$('#helpButton').click();e.preventDefault()}
 else if(/^Digit[123]$/.test(k))visit(homes[+k.at(-1)-1])
 });
 window.addEventListener('keyup',e=>{keys.delete(e.code);for(let b of pad)if(b.dataset.move===e.code)b.classList.remove('down');mark()});
 window.addEventListener('blur',turnOff);window.addEventListener('resize',mark);
 for(let b of pad){
 b.onpointerdown=e=>{e.preventDefault();tap=null;b.setPointerCapture(e.pointerId);b.classList.add('down');keys.add(b.dataset.move);mark()};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{b.classList.remove('down');keys.delete(b.dataset.move);mark()};
 b.oncontextmenu=e=>e.preventDefault()
 }
 canvas.onpointerdown=e=>{
 if(e.button!==0||drag)return;
 tap=null;canvas.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,a:cam.yaw,p:cam.pitch,id:e.pointerId,moved:false}
 };
 canvas.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<3.5)return;
 drag.moved=true;let k=cam.fov*1.66/Math.min(950,innerHeight);
 cam.yaw=drag.a-dx*k;cam.pitch=clamp(drag.p+dy*k,-1.39,1.39);
 stage=1;update();mark()
 };
 canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.moved){
 let a=cam.yaw+Math.atan((e.clientX*2-innerWidth)/innerHeight*Math.tan(cam.fov/2));
 tap={a,l:.79};stage=1
 }
 drag=null;mark()
 };
 canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;mark()};
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.sign(e.deltaY)*.049)},{passive:false});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();turnOff();issue('The graphics context was interrupted. Reload the page to continue.')})
}
function issue(e){let b=$('#loading');b.style.opacity=1;b.style.pointerEvents='auto';b.textContent=e.message||String(e)}
try{
 render=renderer(canvas);bind();
 let [index,night,map,style]=location.hash.slice(1).split(',');
 pickStyle(clamp(Math.floor(+style||0),0,3));
 visit(index!==''&&stops[+index]?+index:8,true);changeLight(+night===1?1:0,true);
 render(cam);
 if(map==='styles')openStyles(true);if(angles[selected]&&(map==='shower'||map==='basin'))focusBath(selected,map==='shower'?1:0);if(map==='map')showMap();if(map==='help')info.showModal();
 requestAnimationFrame(()=>{let l=$('#loading');l.style.opacity=0;l.style.pointerEvents='none'});
}catch(e){issue(e);console.error(e)}
