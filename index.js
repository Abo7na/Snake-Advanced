(()=>{"use strict";
const $=id=>document.getElementById(id),canvas=$("gameCanvas"),ctx=canvas.getContext("2d");
const ui={score:$("scoreValue"),best:$("bestValue"),length:$("lengthValue"),leaders:$("leaderList"),overlay:$("overlay"),title:$("overlayTitle"),copy:$("overlayCopy"),start:$("startBtn"),status:$("statusText"),toast:$("toast")};
const WORLD={w:2800,h:2100},TAU=Math.PI*2;let W=0,H=0,dpr=1,camera={x:0,y:0},snakes=[],foods=[],particles=[],player=null,state="ready",last=0,boost=false,sound=false,audio=null,mouse={x:0,y:0,active:false},joy={x:0,y:0,pointer:null},toastTimer=0;
let best=+(localStorage.getItem("snake-advanced-best")||0);ui.best.textContent=best;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angleDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const names=["Habibi","Milica","Capricorn","Nattmara","Rex","Luna","Player 84","Shadow","Ariel","Nova","SIX","Tetyana"];
const skins=["#ff9859","#f6c64e","#b58aff","#f47f9b","#52c6e8","#75d88d","#f0a2e8","#ffcf7a","#78a7ff"];
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
function makeSnake(name,x,y,color,isPlayer=false){let s={name,x,y,angle:rand(0,TAU),speed:isPlayer?205:rand(95,125),color,player:isPlayer,score:0,radius: isPlayer?13:rand(10,13),length:isPlayer?22:Math.floor(rand(12,27)),points:[],target:rand(0,TAU),think:0,alive:true};for(let i=0;i<s.length;i++)s.points.push({x:x-Math.cos(s.angle)*i*5.5,y:y-Math.sin(s.angle)*i*5.5});return s}
function reset(){snakes=[];foods=[];particles=[];player=makeSnake("أنت",WORLD.w/2,WORLD.h/2,"#ff9b32",true);camera.x=player.x-W/2;camera.y=player.y-H/2;player.angle=-Math.PI/2;player.target=player.angle;player.points=[];for(let i=0;i<player.length;i++)player.points.push({x:player.x,y:player.y+i*5.5});player.invulnerableUntil=performance.now()+8000;snakes.push(player);for(let i=0;i<13;i++){let x,y,tries=0;do{x=rand(120,WORLD.w-120);y=rand(120,WORLD.h-120);tries++}while(tries<80&&(dist({x,y},player)<650||snakes.some(s=>dist({x,y},s)<230)));snakes.push(makeSnake(names[i%names.length],x,y,skins[i%skins.length]));}for(let i=0;i<420;i++)spawnFood();ui.score.textContent="0";ui.length.textContent=player.length;ui.status.textContent="الساحة مباشرة";updateLeaders()}
function spawnFood(x=rand(35,WORLD.w-35),y=rand(35,WORLD.h-35),value=1){foods.push({x,y,r:rand(3.2,5.4),value,color:Math.random()<.12?"#ffe36b":["#ff68c7","#a96cff","#65e4db","#ff9958","#a5ef72"][Math.floor(Math.random()*5)]})}
function turn(s,target,dt){let d=angleDiff(s.angle,target),max=(s.player?3.6:2.1)*dt;s.angle+=clamp(d,-max,max)}
function steer(x,y){if(!player||state!=="playing")return;let a=Math.atan2(y,x);if(Math.hypot(x,y)>.12)player.target=a}
function update(dt,now){
 dt=Math.max(1/120,Math.min(.04,dt||1/60));
 if(player&&player.alive){
  turn(player,player.target,dt);
  const speed=player.speed*(boost?1.65:1);
  let nx=player.x+Math.cos(player.angle)*speed*dt;
  let ny=player.y+Math.sin(player.angle)*speed*dt;
  const margin=260;
  if(nx<margin||ny<margin||nx>WORLD.w-margin||ny>WORLD.h-margin){
   player.target=Math.atan2(WORLD.h/2-player.y,WORLD.w/2-player.x);
   turn(player,player.target,dt);
   nx=player.x+Math.cos(player.angle)*speed*dt;
   ny=player.y+Math.sin(player.angle)*speed*dt;
  }
  player.x=clamp(nx,25,WORLD.w-25);player.y=clamp(ny,25,WORLD.h-25);
  player.points.unshift({x:nx,y:ny});
  while(player.points.length>player.length)player.points.pop();
  if(boost&&player.length>10&&Math.random()<dt*4){player.length--;if(Math.random()<.3)spawnFood(player.x-Math.cos(player.angle)*14,player.y-Math.sin(player.angle)*14,.5)}
 }
 for(const s of snakes){
  if(!s.alive||s.player)continue;
  s.think-=dt;
  if(s.think<=0){
   s.think=rand(.45,1.3);
   let nearest=null,nd=1e9;
   for(const f of foods){const d=(f.x-s.x)**2+(f.y-s.y)**2;if(d<nd){nd=d;nearest=f}}
   if(nearest&&Math.random()<.78)s.target=Math.atan2(nearest.y-s.y,nearest.x-s.x);else s.target+=rand(-1.6,1.6);
   for(const other of snakes){if(other===s||!other.alive)continue;if(dist(s,other)<100)s.target=Math.atan2(s.y-other.y,s.x-other.x)+rand(-.4,.4)}
  }
  turn(s,s.target,dt);
  const speed=s.speed,nx=s.x+Math.cos(s.angle)*speed*dt,ny=s.y+Math.sin(s.angle)*speed*dt;
  if(nx<25||ny<25||nx>WORLD.w-25||ny>WORLD.h-25){s.target=Math.atan2(WORLD.h/2-s.y,WORLD.w/2-s.x);turn(s,s.target,dt)}
  s.x=clamp(s.x+Math.cos(s.angle)*speed*dt,25,WORLD.w-25);
  s.y=clamp(s.y+Math.sin(s.angle)*speed*dt,25,WORLD.h-25);
  s.points.unshift({x:s.x,y:s.y});while(s.points.length>s.length)s.points.pop();
 }
 for(let i=foods.length-1;i>=0;i--){
  const f=foods[i];
  for(const s of snakes){
   if(!s.alive)continue;
   if(Math.hypot(s.x-f.x,s.y-f.y)<s.radius+f.r+4){
    s.score+=f.value*10;s.length+=f.value>.8?1:.4;
    if(s.player){ui.score.textContent=Math.floor(s.score);ui.length.textContent=Math.floor(s.length);if(s.score>best){best=Math.floor(s.score);localStorage.setItem("snake-advanced-best",best);ui.best.textContent=best}if(f.value>1)showToast("مكافأة ذهبية +30")}
    burst(f.x,f.y,f.color,7);foods.splice(i,1);spawnFood();break;
   }
  }
 }
 for(const s of snakes){
  if(!s.alive)continue;
  for(const other of snakes){
   if(!other.alive)continue;
   const start=other===s?Math.floor(35):8;
   for(let j=start;j<other.points.length;j+=3){
    const p=other.points[j];
    if(Math.hypot(s.x-p.x,s.y-p.y)<s.radius+other.radius*.62){
     if(s.player){if(now<(player.invulnerableUntil||0))continue;endGame();return}else{killSnake(s);break}
    }
   }
  }
 }
 particles=particles.filter(p=>p.life>0);
 for(const p of particles){p.x+=p.vx*dt*60;p.y+=p.vy*dt*60;p.life-=dt*1.7}
 camera.x+=(player.x-W/2-camera.x)*Math.min(1,dt*2.4);
 camera.y+=(player.y-H/2-camera.y)*Math.min(1,dt*2.4);
}
function killSnake(s){s.alive=false;for(let i=0;i<s.points.length;i+=3){let p=s.points[i];spawnFood(p.x+rand(-8,8),p.y+rand(-8,8),1)}showToast(s.name+" خرج من المنافسة");}
function endGame(){if(state!=="playing")return;state="over";boost=false;ui.title.textContent="انتهت الجولة!";ui.copy.textContent="نتيجتك "+Math.floor(player.score)+" نقطة. أفضل نتيجة "+best+". هل تحاول من جديد؟";ui.start.innerHTML='العب مرة أخرى <span>←</span>';ui.overlay.classList.remove("hidden");ui.status.textContent="انتهت الجولة"}
function burst(x,y,color,n){for(let i=0;i<n;i++){let a=rand(0,TAU),v=rand(20,90);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,color})}}
function showToast(t){ui.toast.textContent=t;ui.toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.remove("show"),1100)}
function updateLeaders(){let sorted=snakes.filter(s=>s.alive).sort((a,b)=>b.length-a.length).slice(0,10);ui.leaders.innerHTML=sorted.map((s,i)=>'<li class="'+(s.player?'me':'')+'"><span class="rank">'+(i+1)+'.</span><span class="name">'+s.name+'</span><span class="points">'+Math.floor(s.length*10)+'</span></li>').join("")}
function drawBackground(){ctx.fillStyle="#a5dfe3";ctx.fillRect(0,0,W,H);let ox=-camera.x%90,oy=-camera.y%90;ctx.strokeStyle="rgba(255,255,255,.19)";ctx.lineWidth=1.2;for(let x=ox-90;x<W+90;x+=90)for(let y=oy-90;y<H+90;y+=90){ctx.beginPath();for(let k=0;k<6;k++){let a=Math.PI/3*k,px=x+Math.cos(a)*43,py=y+Math.sin(a)*43;k?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.stroke()}let g=ctx.createRadialGradient(W/2,H/2,80,W/2,H/2,Math.max(W,H)*.8);g.addColorStop(0,"rgba(255,255,255,.03)");g.addColorStop(1,"rgba(19,95,113,.12)");ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
function drawFood(f){let x=f.x-camera.x,y=f.y-camera.y;if(x<-20||y<-20||x>W+20||y>H+20)return;ctx.save();ctx.shadowColor=f.color;ctx.shadowBlur=12;let g=ctx.createRadialGradient(x-f.r*.3,y-f.r*.4,1,x,y,f.r*1.5);g.addColorStop(0,"#fff");g.addColorStop(.35,f.color);g.addColorStop(1,f.color);ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,f.r,0,TAU);ctx.fill();ctx.restore()}
function drawSnake(s){
 if(!s.alive)return;
 const pts=s.points&&s.points.length?s.points:[{x:s.x,y:s.y}];
 ctx.save();
 ctx.lineCap="round";ctx.lineJoin="round";
 if(pts.length>1){
  ctx.beginPath();
  ctx.moveTo(pts[0].x-camera.x,pts[0].y-camera.y);
  for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x-camera.x,pts[i].y-camera.y);
  ctx.strokeStyle=s.color;ctx.lineWidth=s.radius*1.85;ctx.shadowColor=s.color;ctx.shadowBlur=s.player?12:5;ctx.stroke();
 }
 const h=pts[0],x=h.x-camera.x,y=h.y-camera.y;
 ctx.shadowColor=s.color;ctx.shadowBlur=12;ctx.fillStyle=s.color;
 ctx.beginPath();ctx.arc(x,y,s.radius+1,0,TAU);ctx.fill();
 ctx.shadowBlur=0;
 const ex=x+Math.cos(s.angle)*s.radius*.38,ey=y+Math.sin(s.angle)*s.radius*.38,side=s.radius*.4;
 for(const q of [-1,1]){
  const px=ex-Math.sin(s.angle)*side*q,py=ey+Math.cos(s.angle)*side*q;
  ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(px,py,Math.max(3.2,s.radius*.29),0,TAU);ctx.fill();
  ctx.fillStyle="#163b42";ctx.beginPath();ctx.arc(px+Math.cos(s.angle)*1.5,py+Math.sin(s.angle)*1.5,Math.max(1.7,s.radius*.13),0,TAU);ctx.fill();
 }
 ctx.font="bold 13px system-ui";ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#226b79aa";
 ctx.strokeText(s.name,x,y-s.radius-12);ctx.fillStyle="#fff";ctx.fillText(s.name,x,y-s.radius-12);
 ctx.restore();
}
function draw(){drawBackground();ctx.save();for(const f of foods)drawFood(f);for(const s of snakes)drawSnake(s);for(const p of particles){ctx.globalAlpha=p.life;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x-camera.x,p.y-camera.y,2.7*p.life,0,TAU);ctx.fill()}ctx.globalAlpha=1;ctx.restore();if(player){ctx.strokeStyle="#fff8";ctx.lineWidth=2;ctx.strokeRect(25-camera.x,25-camera.y,WORLD.w-50,WORLD.h-50)}}
function frame(now){let dt=Math.min(.04,(now-last)/1000||0);last=now;if(state==="playing"){update(dt,now);if(Math.floor(now/500)!==Math.floor((now-dt*1000)/500))updateLeaders()}draw();requestAnimationFrame(frame)}
function start(){reset();state="playing";ui.overlay.classList.add("hidden");last=performance.now()}
function pause(){if(state==="playing"){state="paused";boost=false;ui.title.textContent="اللعبة متوقفة";ui.copy.textContent="استرح قليلاً، ساحتك بانتظارك.";ui.start.textContent="متابعة اللعب";ui.overlay.classList.remove("hidden");ui.status.textContent="متوقف مؤقتاً"}else if(state==="paused"){state="playing";ui.overlay.classList.add("hidden");last=performance.now()}}
ui.start.addEventListener("click",()=>state==="paused"?pause():start());$("pauseBtn").addEventListener("click",pause);
$("boostBtn").addEventListener("pointerdown",e=>{e.preventDefault();boost=true});["pointerup","pointercancel","pointerleave"].forEach(ev=>$("boostBtn").addEventListener(ev,()=>boost=false));
$("soundBtn").addEventListener("click",()=>{sound=!sound;$("soundBtn").style.opacity=sound?1:.6;if(sound){try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();let o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);g.gain.value=.025;o.start();o.stop(audio.currentTime+.06)}catch(e){}}});
function joyMove(e){let r=$("joystick").getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),m=r.width*.32,l=Math.hypot(dx,dy),sc=Math.min(1,m/(l||1));$("joyKnob").style.transform="translate("+dx*sc+"px,"+dy*sc+"px)";if(l>5)steer(dx,dy)}
$("joystick").addEventListener("pointerdown",e=>{e.preventDefault();joy.pointer=e.pointerId;try{$("joystick").setPointerCapture(e.pointerId)}catch(_){}joyMove(e)});$("joystick").addEventListener("pointermove",e=>{if(joy.pointer===e.pointerId)joyMove(e)});function joyEnd(){joy.pointer=null;$("joyKnob").style.transform="translate(0,0)"}$("joystick").addEventListener("pointerup",joyEnd);$("joystick").addEventListener("pointercancel",joyEnd);
canvas.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"&&state==="playing"){mouse.active=true;steer(e.clientX-W/2,e.clientY-H/2)}});canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&state==="playing")steer(e.clientX-W/2,e.clientY-H/2)});
window.addEventListener("keydown",e=>{let k=e.key.toLowerCase(),m={"arrowup":[0,-1],w:[0,-1],"arrowdown":[0,1],s:[0,1],"arrowleft":[-1,0],a:[-1,0],"arrowright":[1,0],d:[1,0]};if(m[k]){e.preventDefault();steer(...m[k])}if(k===" "){e.preventDefault();boost=true}if(k==="escape"||k==="p")pause()});window.addEventListener("keyup",e=>{if(e.key===" ")boost=false});window.addEventListener("blur",()=>{boost=false;if(state==="playing")pause()});window.addEventListener("resize",resize);resize();requestAnimationFrame(frame);
})();