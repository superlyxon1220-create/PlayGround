(()=>{'use strict';
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d'),$=s=>document.querySelector(s),T=32,WW=120,WH=100,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let vw=800,vh=500,cam={x:0,y:0},player,keys={},mouse={x:0,y:0,down:false},loot=[],zombies=[],bullets=[],pieces=[],flares=[],res={wood:12,scrap:8,cloth:3,ammo:24,med:2},paused=false,dead=false,build=null,slot=0,time=8.4,elapsed=0,last=0;
const buildings=[{x:45,y:43,w:6,h:5,type:'ranger'},{x:25,y:28,w:8,h:6,type:'house'},{x:33,y:31,w:7,h:5,type:'house'},{x:28,y:39,w:9,h:6,type:'market'},{x:75,y:27,w:9,h:7,type:'factory'},{x:81,y:39,w:7,h:6,type:'warehouse'},{x:55,y:72,w:6,h:5,type:'house'},{x:18,y:61,w:8,h:5,type:'house'}];
function size(){let r=canvas.getBoundingClientRect();vw=r.width;vh=r.height;let d=Math.min(devicePixelRatio||1,1.6);canvas.width=vw*d;canvas.height=vh*d;ctx.setTransform(d,0,0,d,0,0)}addEventListener('resize',size);size();
function biome(x,y){if(x>68&&y<48)return'industrial';if(x<41&&y>23&&y<49)return'town';if(y<31||x<18||x>94||x>50&&y>67)return'forest';return'grass'}
function inBuilding(x,y){return buildings.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)}
function trees(x,y){let out=[];for(let yy=(y/T|0)-1;yy<=(y/T|0)+1;yy++)for(let xx=(x/T|0)-1;xx<=(x/T|0)+1;xx++)if(biome(xx,yy)==='forest'&&hash(xx,yy)>.39&&hash(xx,yy)<.57&&!inBuilding(xx,yy))out.push({x:(xx+.5)*T,y:(yy+.5)*T});return out}
function solid(x,y){if(x<0||y<0||x>WW*T||y>WH*T)return true;let tx=x/T|0,ty=y/T|0;if(tx>49&&tx<54&&ty>60&&ty<68)return true;for(let b of buildings)if(x>b.x*T-5&&x<(b.x+b.w)*T+5&&y>b.y*T-5&&y<(b.y+b.h)*T+5){if(b.type==='ranger'&&Math.hypot(x-(b.x+b.w/2)*T,y-(b.y+b.h)*T)<22)continue;return true}for(let o of pieces)if(o.solid&&Math.abs(x-o.x)<14&&Math.abs(y-o.y)<14)return true;return trees(x,y).some(t=>Math.abs(x-t.x)<13&&Math.abs(y-t.y)<11)}
function move(o,dx,dy){if(!solid(o.x+dx,o.y))o.x+=dx;if(!solid(o.x,o.y+dy))o.y+=dy}
function spawn(x,y,type='walker'){zombies.push({x,y,type,hp:type==='mutant'?90:52,speed:type==='mutant'?47:32,dir:0,attack:0,hit:0,anim:Math.random()*8,alive:true})}
function init(){player={x:48*T,y:51*T,hp:100,stamina:100,speed:128,dir:{x:0,y:1},attack:0,hit:0,anim:0};loot=[];zombies=[];bullets=[];pieces=[];flares=[];time=8.4;elapsed=0;dead=paused=false;Object.assign(res,{wood:12,scrap:8,cloth:3,ammo:24,med:2});for(let i=0;i<38;i++){let bx=[45,25,33,28,75,81,55,18][i%8],by=[43,28,31,39,27,39,72,61][i%8];loot.push({x:(bx+(hash(i,4)*6|0))*T,y:(by+(hash(i,8)*5|0))*T,kind:i%4===0?'crate':'bag',opened:false})}for(let i=0;i<12;i++)spawn((35+hash(i,20)*55)*T,(24+hash(i,30)*50)*T,i%4===0?'mutant':'walker');ui();}
function toast(s){let e=$('#toast');e.textContent=s;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1800)}
function ui(){if(!player)return;$('#healthBar').style.width=player.hp+'%';$('#healthText').textContent=Math.ceil(player.hp);$('#staminaBar').style.width=player.stamina+'%';$('#staminaText').textContent=Math.ceil(player.stamina);for(let k of ['wood','scrap','cloth'])$('#'+k+'Count').textContent=res[k];$('#ammoCount').innerHTML=res.ammo+'<span>/36</span>';$('#medCount').textContent=res.med;$('#resourceTotal').textContent=(res.wood+res.scrap+res.cloth)+' ITEMS';$('#dayNum').textContent=String(1+elapsed/125|0).padStart(2,'0');$('#clockText').textContent=String(time|0).padStart(2,'0')+':'+String(time%1*60|0).padStart(2,'0');$('#phaseLabel').textContent=time<6||time>20?'NIGHT':time<10?'MORNING':time<17?'AFTERNOON':'DUSK';$('#dayTrack').style.width=time/24*100+'%';$('#threatLabel').innerHTML=`<i class="threat-dot" style="background:${zombies.length>7?'#d4775d':'#a8b879'}"></i> THREAT LEVEL: ${zombies.length>7?'ELEVATED':zombies.length>3?'MODERATE':'LOW'}`;let tx=player.x/T|0,ty=player.y/T|0;$('#coords').textContent=`X ${String(tx).padStart(3,'0')} · Y ${String(ty).padStart(3,'0')}`;$('#zoneLabel').textContent=biome(tx,ty)==='town'?'OLD PINEWARD':biome(tx,ty)==='industrial'?'IRONWORKS DISTRICT':biome(tx,ty)==='forest'?'NORTHWOOD FOREST':'PINEWARD OUTSKIRTS'}

function setSlot(n){slot=(n+0)%5;document.querySelectorAll('.slot').forEach((e,i)=>e.classList.toggle('active',i===slot));if(slot===4)openBuild();else if(build)closeBuild()}
function openBuild(){build=build||'wall';$('#buildPanel').classList.remove('hidden');toast('Build mode · choose a structure')}
function closeBuild(){build=null;$('#buildPanel').classList.add('hidden')}
const costs={wall:{wood:4},window:{wood:3,scrap:1},door:{wood:3,scrap:1},chest:{wood:5,scrap:2},campfire:{wood:4,cloth:2},spikes:{wood:3,scrap:2}};
function placeBuild(type){let c=costs[type];for(let k in c)if(res[k]<c[k])return toast('Not enough '+k);let r=canvas.getBoundingClientRect(),sx=mouse.x-r.left,sy=mouse.y-r.top,x=Math.round((cam.x+sx)/T)*T,y=Math.round((cam.y+sy)/T)*T;if(solid(x,y)&&type!=='campfire')return toast('Cannot place here');for(let k in c)res[k]-=c[k];pieces.push({x,y,type,solid:type==='wall'||type==='window'||type==='door'||type==='spikes'||type==='chest',hp:100,life:0});toast(type+' placed');ui()}
function shoot(){if(res.ammo<=0)return toast('Magazine empty');res.ammo--;let r=canvas.getBoundingClientRect(),mx=mouse.x-r.left,my=mouse.y-r.top,wx=cam.x+mx,wy=cam.y+my,a=Math.atan2(wy-player.y,wx-player.x),dx=Math.cos(a),dy=Math.sin(a);player.dir={x:dx,y:dy};bullets.push({x:player.x+dx*18,y:player.y+dy*18,vx:dx*520,vy:dy*520,life:.75,damage:34});player.attack=.16;ui()}
function useItem(){if(slot===1){let target=zombies.filter(z=>z.alive&&dist(player,z)<42).sort((a,b)=>dist(player,a)-dist(player,b))[0];if(target){target.hp-=28;target.hit=.14;player.attack=.18;toast('Knife hit')}return}if(slot===2){if(res.med&&player.hp<100){res.med--;player.hp=Math.min(100,player.hp+38);toast('Dressing applied');ui()}else toast(res.med?'Health already full':'No dressings')}else if(slot===3){flares.push({x:player.x,y:player.y,life:18,pulse:0});toast('Flare dropped')}else if(slot===4)openBuild()}
function search(){let item=loot.find(l=>!l.opened&&dist(player,l)<48);if(item){item.opened=true;let r=Math.random();if(r<.35)res.wood+=4+Math.floor(Math.random()*5);else if(r<.65)res.scrap+=3+Math.floor(Math.random()*4);else if(r<.85)res.cloth+=2+Math.floor(Math.random()*3);else res.ammo+=8+Math.floor(Math.random()*12);toast(item.kind==='crate'?'Crate searched':'Bag searched');ui();return}for(let z of pieces){if(z.type==='chest'&&dist(player,z)<42){res.wood+=2;res.scrap+=1;toast('Checked storage');ui();return}}toast('Nothing useful nearby')}

addEventListener('keydown',e=>{let k=e.key.toLowerCase();keys[k]=true;if(k==='m')toggleMap();if(k==='escape')togglePause();if(k==='b')openBuild();if(k==='e')search();if(/^[1-5]$/.test(k))setSlot(+k-1)});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
canvas.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;let r=canvas.getBoundingClientRect();$('#crosshair').style.left=(e.clientX-r.left)+'px';$('#crosshair').style.top=(e.clientY-r.top)+'px'});
canvas.addEventListener('mousedown',e=>{mouse.down=true;if(e.button===0){if(build)placeBuild(build);else if(slot===0)shoot();else useItem()}});addEventListener('mouseup',()=>mouse.down=false);canvas.addEventListener('contextmenu',e=>e.preventDefault());
function togglePause(){if(dead)return;paused=!paused;$('#pauseOverlay').classList.toggle('hidden',!paused)}function toggleMap(){if(dead||paused)return;$('#mapOverlay').classList.toggle('hidden');if(!$('#mapOverlay').classList.contains('hidden'))drawMap()}
$('#mapBtn').onclick=toggleMap;$('#closeMap').onclick=()=>$('#mapOverlay').classList.add('hidden');$('#pauseBtn').onclick=togglePause;$('#resumeBtn').onclick=togglePause;$('#restartBtn').onclick=()=>{init();$('#deathOverlay').classList.add('hidden')};$('#buildBtn').onclick=openBuild;$('#closeBuild').onclick=closeBuild;document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>setSlot(+b.dataset.slot));document.querySelectorAll('[data-build]').forEach(b=>b.onclick=()=>{build=b.dataset.build;openBuild();toast(b.querySelector('b').textContent+' selected')});

function update(dt){
  if(paused||dead)return;
  elapsed+=dt;time=(time+dt*.012)%24;
  let dx=(keys.d?1:0)-(keys.a?1:0),dy=(keys.s?1:0)-(keys.w?1:0),len=Math.hypot(dx,dy)||1;
  dx/=len;dy/=len;
  if(dx||dy){
    let sprint=keys.shift&&player.stamina>5,speed=player.speed*(sprint?1.55:1);
    if(sprint)player.stamina-=20*dt;else player.stamina=Math.min(100,player.stamina+10*dt);
    move(player,dx*speed*dt,dy*speed*dt);player.dir={x:dx,y:dy};player.anim+=dt*(sprint?12:8);
  }else player.stamina=Math.min(100,player.stamina+14*dt);
  player.attack=Math.max(0,player.attack-dt);player.hit=Math.max(0,player.hit-dt);
  let r=canvas.getBoundingClientRect(),sx=mouse.x-r.left||vw*.5,sy=mouse.y-r.top||vh*.5;
  if(sx||sy){let wx=cam.x+sx,wy=cam.y+sy;player.dir={x:wx-player.x,y:wy-player.y};let m=Math.hypot(player.dir.x,player.dir.y)||1;player.dir.x/=m;player.dir.y/=m}
  for(let z of zombies){
    if(!z.alive)continue;
    z.anim+=dt*5;z.attack=Math.max(0,z.attack-dt);z.hit=Math.max(0,z.hit-dt);
    let d=dist(z,player);
    if(d<360){
      let a=Math.atan2(player.y-z.y,player.x-z.x);move(z,Math.cos(a)*z.speed*dt,Math.sin(a)*z.speed*dt);z.dir=a;
      if(d<26&&z.attack<=0){
        player.hp-=z.type==='mutant'?14:8;player.hit=.25;z.attack=z.type==='mutant'?1.1:1.35;
        if(player.hp<=0){dead=true;$('#finalDay').textContent=1+elapsed/125|0;$('#deathOverlay').classList.remove('hidden')}
      }
    }
  }
  for(let b of pieces){b.life+=dt;if(b.type==='campfire'&&dist(player,b)<55&&Math.sin(elapsed*2)>-.2)player.hp=Math.min(100,player.hp+dt*1.2)}
  for(let q of bullets){
    q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(solid(q.x,q.y))q.life=0;
    for(let z of zombies)if(z.alive&&q.life>0&&dist(q,z)<18){z.hp-=q.damage;z.hit=.12;q.life=0;if(z.hp<=0){z.alive=false;res.wood+=Math.random()<.25?1:0;toast(z.type==='mutant'?'Mutant neutralized':'Hostile neutralized')}}
  }
  bullets=bullets.filter(q=>q.life>0);zombies=zombies.filter(z=>z.alive);
  for(let f of flares){f.life-=dt;f.pulse+=dt*5}flares=flares.filter(f=>f.life>0);
  if(elapsed>300&&!zombies.some(z=>z.type==='mutant'))spawn(48*T,26*T,'mutant');
  if(Math.random()<dt*.025&&zombies.length<18){let a=Math.random()*Math.PI*2,d=420;spawn(clamp(player.x+Math.cos(a)*d,32,WW*T-32),clamp(player.y+Math.sin(a)*d,32,WH*T-32))}
  cam.x=clamp(player.x-vw/2,0,WW*T-vw);cam.y=clamp(player.y-vh/2,0,WH*T-vh);ui();
}

function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x-cam.x),Math.round(y-cam.y),w,h)}function screen(x,y){return{x:x-cam.x,y:y-cam.y}}
function drawGround(){let x0=Math.floor(cam.x/T)-1,y0=Math.floor(cam.y/T)-1,x1=x0+Math.ceil(vw/T)+3,y1=y0+Math.ceil(vh/T)+3;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){if(x<0||y<0||x>=WW||y>=WH)continue;let b=biome(x,y),h=hash(x,y),c=b==='forest'?['#384c3a','#40533d','#334938'] [h*3|0]:b==='town'?'#596052':b==='industrial'?'#51564e':'#4b5f43';rect(x*T,y*T,T,T,c);if(h>.72){ctx.fillStyle=b==='forest'?'#77835d':'#68785a';ctx.fillRect(x*T-cam.x+(h*18|0),y*T-cam.y+(hash(y,x)*20|0),2,2)}if(b==='town'||b==='industrial'){if((x+y)%9===0){ctx.fillStyle='#77705a';ctx.fillRect(x*T-cam.x,y*T-cam.y,T,T)}}}}
function drawBuilding(b){let x=b.x*T-cam.x,y=b.y*T-cam.y,w=b.w*T,h=b.h*T;ctx.fillStyle=b.type==='factory'||b.type==='warehouse'?'#454941':'#6a6554';ctx.fillRect(x,y,w,h);ctx.fillStyle='rgba(20,26,22,.5)';ctx.fillRect(x+5,y+5,w-10,h-10);ctx.fillStyle=b.type==='ranger'?'#7b8066':'#6a654f';ctx.fillRect(x+8,y+8,w-16,h-16);ctx.strokeStyle='#2d332c';ctx.lineWidth=2;ctx.strokeRect(x+8,y+8,w-16,h-16);ctx.fillStyle='#303a32';ctx.fillRect(x+w/2-10,y+h-8,20,10);for(let i=18;i<w-10;i+=24){ctx.fillStyle='#1d2925';ctx.fillRect(x+i,y+17,13,10);ctx.fillStyle='#a79a67';ctx.fillRect(x+i+3,y+20,7,4)}}
function drawWorld(){
  ctx.clearRect(0,0,vw,vh);
  drawGround();
  for(let b of buildings) drawBuilding(b);
  let tx=Math.floor(cam.x/T)-1, ty=Math.floor(cam.y/T)-1;
  let tx2=tx+Math.ceil(vw/T)+3, ty2=ty+Math.ceil(vh/T)+3;
  for(let y=ty;y<ty2;y++){
    for(let x=tx;x<tx2;x++){
      if(biome(x,y)==='forest' && hash(x,y)>.39 && hash(x,y)<.57 && !inBuilding(x,y)){
        let p=screen((x+.5)*T,(y+.5)*T), h=hash(y,x);
        ctx.fillStyle='#26372b'; ctx.beginPath(); ctx.arc(p.x,p.y+5,11,0,7); ctx.fill();
        ctx.fillStyle=h>.7?'#56704a':'#49633f'; ctx.beginPath(); ctx.moveTo(p.x,p.y-13); ctx.lineTo(p.x-12,p.y+8); ctx.lineTo(p.x+12,p.y+8); ctx.fill();
        ctx.fillStyle='#4a3d2d'; ctx.fillRect(p.x-2,p.y+6,4,8);
      }
    }
  }
  for(let l of loot){
    let p=screen(l.x,l.y);
    ctx.fillStyle=l.opened?'#363a34':'#857b58'; ctx.fillRect(p.x-8,p.y-5,16,10);
    ctx.strokeStyle='#b2a777'; ctx.strokeRect(p.x-8,p.y-5,16,10);
  }
  for(let p of pieces){
    let s=screen(p.x,p.y); ctx.save(); ctx.translate(s.x,s.y);
    if(p.type==='wall'||p.type==='window'||p.type==='door'){
      ctx.fillStyle=p.type==='window'?'#6f7655':'#806c49'; ctx.fillRect(-16,-7,32,14); ctx.strokeStyle='#b0a176'; ctx.strokeRect(-16,-7,32,14);
    }else if(p.type==='chest'){ctx.fillStyle='#786548';ctx.fillRect(-12,-9,24,18);ctx.fillStyle='#b09a64';ctx.fillRect(-12,-9,24,4)}
    else if(p.type==='spikes'){ctx.fillStyle='#8a7a58';for(let i=-12;i<13;i+=8){ctx.beginPath();ctx.moveTo(i,-7);ctx.lineTo(i+4,9);ctx.lineTo(i+8,-7);ctx.fill()}}
    else{ctx.fillStyle='#2b3029';ctx.beginPath();ctx.arc(0,4,12,0,7);ctx.fill();ctx.fillStyle='#d69d50';ctx.beginPath();ctx.arc(0,2,6,0,7);ctx.fill()}
    ctx.restore();
  }
  for(let z of zombies){
    if(!z.alive)continue;
    let p=screen(z.x,z.y); ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(z.dir||0);
    ctx.fillStyle=z.hit>0?'#d39a88':z.type==='mutant'?'#58754e':'#77836b'; ctx.beginPath(); ctx.arc(0,0,z.type==='mutant'?12:9,0,7); ctx.fill();
    ctx.fillStyle='#313731'; ctx.fillRect(-4,-3,12,5); ctx.restore();
    ctx.fillStyle='#6a2d25';ctx.fillRect(p.x-10,p.y-16,20,3);ctx.fillStyle='#a95849';ctx.fillRect(p.x-10,p.y-16,20*Math.max(0,z.hp/(z.type==='mutant'?90:52)),3);
  }
  for(let q of bullets){let p=screen(q.x,q.y);ctx.fillStyle='#d8bf72';ctx.fillRect(p.x-2,p.y-1,4,2)}
  for(let f of flares){let p=screen(f.x,f.y);ctx.fillStyle='#e0b96b';ctx.beginPath();ctx.arc(p.x,p.y,3+Math.sin(f.pulse)*2,0,7);ctx.fill();}
  let p=screen(player.x,player.y);
  ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(Math.atan2(player.dir.y,player.dir.x)+Math.PI/2);
  ctx.fillStyle=player.hit>0?'#e4b3a0':'#d3c1a2';ctx.beginPath();ctx.arc(0,-5,7,0,7);ctx.fill();
  ctx.fillStyle='#536051';ctx.fillRect(-8,-1,16,17);ctx.fillStyle='#202824';ctx.fillRect(-9,11,7,8);ctx.fillRect(3,11,7,8);ctx.restore();
  if(build){
    let r=canvas.getBoundingClientRect(), wx=cam.x+(mouse.x-r.left), wy=cam.y+(mouse.y-r.top);
    let q=screen(Math.round(wx/T)*T,Math.round(wy/T)*T);
    ctx.fillStyle='rgba(210,180,112,.25)';ctx.fillRect(q.x-16,q.y-16,32,32);ctx.strokeStyle='#d6ba78';ctx.strokeRect(q.x-16,q.y-16,32,32);
  }
}


function drawMap(){let m=$('#minimap'),x=m.getContext('2d');x.clearRect(0,0,m.width,m.height);for(let ty=0;ty<260;ty+=4)for(let tx=0;tx<360;tx+=4){let bx=tx/360*WW,by=ty/260*WH;x.fillStyle=biome(bx|0,by|0)==='forest'?'#42533e':biome(bx|0,by|0)==='town'?'#686958':biome(bx|0,by|0)==='industrial'?'#555a55':'#59684d';x.fillRect(tx,ty,4,4)}for(let b of buildings){x.fillStyle='#aaa17a';x.fillRect(b.x/WW*m.width,b.y/WH*m.height,b.w/WW*m.width,b.h/WH*m.height)}x.fillStyle='#e2c17d';x.beginPath();x.arc(player.x/WW*m.width,player.y/WH*m.height,4,0,7);x.fill();x.strokeStyle='#d6c9a5';x.strokeRect(cam.x/WW*m.width,cam.y/WH*m.height,vw/WW*m.width,vh/WH*m.height)}

function frame(now){let dt=Math.min(.033,(now-last)/1000||0);last=now;if(!dead&&!paused)update(dt);drawWorld();requestAnimationFrame(frame)}
init();requestAnimationFrame(frame);
})();
