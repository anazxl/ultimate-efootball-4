function update(dt){
timeLeft-=dt;

if(timeLeft<=0){
timeLeft=0;
finish();
return;
}

const human=players.find(p=>p.side===0&&p.index===selected);

let dx=(keys.d||keys.ArrowRight?1:0)-
(keys.a||keys.ArrowLeft?1:0);

let dy=(keys.s||keys.ArrowDown?1:0)-
(keys.w||keys.ArrowUp?1:0);

let mag=Math.hypot(dx,dy)||1;
let running=keys.l||touchRun;
let sp=human.speed*(running&&energy>0?1.38:1);

human.vx=dx/mag*sp;
human.vy=dy/mag*sp;

if(!dx&&!dy){
human.vx=0;
human.vy=0;
}

human.x+=human.vx*dt;
human.y+=human.vy*dt;
clampPlayer(human);

if(running&&(dx||dy)){
energy=Math.max(0,energy-19*dt);
}else{
energy=Math.min(100,energy+10*dt);
}

// Companheiros procuram espaços; adversários pressionam a bola.
players.filter(p=>p!==human).forEach(p=>{
let tx,ty;
let pace=p.side===1?108:92;
const attacking=ball.owner===p.side;

if(attacking){
tx=p.side===0?Math.min(820,ball.x+115):Math.max(140,ball.x-115);
ty=H/2+(p.index-2)*64;

if(p.index===2){
tx=p.side===0?Math.min(820,ball.x+65):Math.max(140,ball.x-65);
ty=ball.y;
}
}else{
tx=ball.x+(p.side===0?-48:48);
ty=ball.y+(p.index-2)*45;

if(p.side===1){
tx=ball.x+35;
ty=ball.y+(p.index-2)*38;
}
}

let vx=tx-p.x;
let vy=ty-p.y;
let d=Math.hypot(vx,vy)||1;

p.x+=vx/d*Math.min(d,pace*dt);
p.y+=vy/d*Math.min(d,pace*dt);
clampPlayer(p);
});

// Jogador que tem a bola mantém ela junto aos pés.
if(ball.owner!==null){
let owner=players.find(p=>
p.side===ball.owner&&p.index===ball.ownerIndex
);

if(!owner){
owner=players.find(p=>
p.side===ball.owner&&Math.hypot(p.x-ball.x,p.y-ball.y)<42
);
}

if(owner){
ball.ownerIndex=owner.index;
ball.x=owner.x+(owner.side===0?17:-17);
ball.y=owner.y+2;
}
}else{
ball.x+=ball.vx*dt;
ball.y+=ball.vy*dt;

ball.vx*=Math.pow(.986,dt*60);
ball.vy*=Math.pow(.986,dt*60);

if(ball.y<field.y+8){
ball.y=field.y+8;
ball.vy=Math.abs(ball.vy)*.72;
}

if(ball.y>field.y+field.h-8){
ball.y=field.y+field.h-8;
ball.vy=-Math.abs(ball.vy)*.72;
}

if(ball.x<field.x||ball.x>field.x+field.w){
if(ball.y>220&&ball.y<320){
let side=ball.x<field.x?1:0;
score[side]++;
goal(side);
}else{
ball.vx*=-.7;
ball.x=Math.max(field.x,Math.min(field.x+field.w,ball.x));
}
}
}

// Disputa pela bola.
if(ball.owner===null){
let nearest=null;
let near=34;

players.forEach(p=>{
let d=Math.hypot(p.x-ball.x,p.y-ball.y);
if(d<near){
near=d;
nearest=p;
}
});

if(nearest){
ball.owner=nearest.side;
ball.ownerIndex=nearest.index;
ball.vx=ball.vy=0;
}
}else{
let carrier=players.find(p=>
p.side===ball.owner&&p.index===ball.ownerIndex
);

if(carrier){
let opponent=players.filter(p=>
p.side!==carrier.side
).find(p=>
Math.hypot(p.x-carrier.x,p.y-carrier.y)<p.r+10
);

if(opponent&&Math.random()<dt*1.6){
ball.owner=opponent.side;
ball.ownerIndex=opponent.index;
}
}
}

// IA adversária tenta finalizar.
if(ball.owner===1){
let shooter=players.find(p=>p.side===1&&p.index===2);

if(shooter&&shooter.x<300&&Math.random()<dt*.85){
let tx=field.x-30;
let ty=H/2+(Math.random()-.5)*90;
kickVector(tx-shooter.x,ty-shooter.y,360);
}
}
}

function clampPlayer(p){
p.x=Math.max(field.x+15,Math.min(field.x+field.w-15,p.x));
p.y=Math.max(field.y+15,Math.min(field.y+field.h-15,p.y));
}

function kick(dir,spread,power){
kickVector(dir,spread,power);
}

function kickVector(dx,dy,power){
let d=Math.hypot(dx,dy)||1;

ball.owner=null;
ball.ownerIndex=null;
ball.vx=dx/d*power;
ball.vy=dy/d*power;
}

function action(act){
let p=players.find(p=>p.side===0&&p.index===selected);
if(!p)return;

if(act==='pass'&&ball.owner===0){
let target=players.filter(q=>q.side===0&&q!==p)
.sort((a,b)=>
Math.hypot(a.x-p.x,a.y-p.y)-
Math.hypot(b.x-p.x,b.y-p.y)
)[0];

if(target){
kickVector(target.x-p.x,target.y-p.y,285);
}
}

if(act==='shoot'&&ball.owner===0){
kickVector(
field.x+field.w+35-p.x,
H/2-p.y+(Math.random()-.5)*48,
430
);
}

if(act==='tackle'){
let rival=players.filter(q=>q.side===1)
.sort((a,b)=>
Math.hypot(a.x-p.x,a.y-p.y)-
Math.hypot(b.x-p.x,b.y-p.y)
)[0];

if(rival&&Math.hypot(rival.x-p.x,rival.y-p.y)<48){
ball.owner=0;
ball.ownerIndex=p.index;
ball.vx=ball.vy=0;
}
}

if(act==='dribble'&&ball.owner===0){
p.x=Math.min(field.x+field.w-20,p.x+42);
p.y=Math.max(field.y+18,Math.min(field.y+field.h-18,p.y));
ball.x=p.x+17;
ball.y=p.y+2;
}

if(act==='switch'){
let teammates=players.filter(q=>q.side===0);

let closest=teammates.sort((a,b)=>
Math.hypot(a.x-ball.x,a.y-ball.y)-
Math.hypot(b.x-ball.x,b.y-ball.y)
)[0];

selected=closest?closest.index:(selected+1)%5;
}
}

function goal(side){
ball.owner=null;
ball.x=480;
ball.y=270;
ball.vx=ball.vy=0;

players.forEach(p=>{
p.x=p.side===0?260+p.index*20:680-p.index*20;
p.y=140+p.index*60;
});

let overlay=side===0?
'GOOOOL DO '+teamData[0].name.toUpperCase()+'!':
'GOL DO '+teamData[1].name.toUpperCase()+'!';

ctx.fillStyle='#061522bb';
ctx.fillRect(0,0,W,H);
ctx.fillStyle='#ffe08a';
ctx.font='bold 34px system-ui';
ctx.textAlign='center';
ctx.fillText(overlay,W/2,H/2);

setTimeout(()=>{
if(loop&&!matchOver&&!paused)draw();
},850);
}

function finish(){
matchOver=true;
stopLoop();
draw();

ctx.fillStyle='#061522dd';
ctx.fillRect(0,0,W,H);
ctx.textAlign='center';
ctx.fillStyle='#ffe08a';
ctx.font='bold 42px system-ui';
ctx.fillText('FIM DE JOGO',W/2,220);

ctx.fillStyle='white';
ctx.font='bold 30px system-ui';
ctx.fillText(score[0]+' — '+score[1],W/2,275);

ctx.font='18px system-ui';
ctx.fillText(
score[0]>score[1]?teamData[0].name+' venceu!':
score[1]>score[0]?teamData[1].name+' venceu!':'Empate!',
W/2,315
);

ctx.fillText(
'Toque em “SAIR DA PARTIDA” para voltar ao menu.',
W/2,365
);

$('clock').textContent='00:00';
}

// Pausa a renderização quando a aba fica escondida.
document.addEventListener('visibilitychange',()=>{
if(document.hidden){
stopLoop();
}else if(
!$('gameArea').classList.contains('hidden')&&
!matchOver&&!paused
){
last=performance.now();
loop=requestAnimationFrame(tick);
}
});

// Teclado.
document.addEventListener('keydown',e=>{
keys[e.key.toLowerCase()]=true;
keys[e.key]=true;

if(e.key.toLowerCase()==='j')action('pass');
if(e.key.toLowerCase()==='k')action('shoot');
if(e.key.toLowerCase()==='i')action('dribble');
if(e.key.toLowerCase()==='q')action('switch');
if(e.code==='Space')action('tackle');
});

document.addEventListener('keyup',e=>{
keys[e.key.toLowerCase()]=false;
keys[e.key]=false;
});

// Controles de toque.
let touchRun=false;

document.querySelectorAll('[data-act]').forEach(b=>{
b.addEventListener('pointerdown',e=>{
e.preventDefault();

if(b.dataset.act==='run'){
touchRun=true;
}else{
action(b.dataset.act);
}
});

b.addEventListener('pointerup',()=>touchRun=false);
b.addEventListener('pointerleave',()=>touchRun=false);
});

const stick=$('stick');
const nub=$('nub');
let stickOn=false;

stick.addEventListener('pointerdown',e=>{
stickOn=true;
stick.setPointerCapture(e.pointerId);
moveStick(e);
});

stick.addEventListener('pointermove',e=>{
if(stickOn)moveStick(e);
});

stick.addEventListener('pointerup',resetStick);
stick.addEventListener('pointercancel',resetStick);

function moveStick(e){
let r=stick.getBoundingClientRect();
let cx=r.left+r.width/2;
let cy=r.top+r.height/2;
let dx=e.clientX-cx;
let dy=e.clientY-cy;
let d=Math.hypot(dx,dy);
let m=Math.min(34,d);
let a=Math.atan2(dy,dx);

nub.style.left=(33+Math.cos(a)*m)+'px';
nub.style.top=(33+Math.sin(a)*m)+'px';

keys.a=dx<-12;
keys.d=dx>12;
keys.w=dy<-12;
keys.s=dy>12;
}

function resetStick(){
stickOn=false;
nub.style.left='33px';
nub.style.top='33px';
keys.a=keys.d=keys.w=keys.s=false;
}
</script>
</body>
</html>
