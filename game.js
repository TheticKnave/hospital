// Hospital — lógica del juego (Three.js r128, sin build)
{
/* ---------- MAPA ----------
 # muro   . pasillo   S cuarto seguro   d puerta del cuarto seguro
 b baño   c clóset    A armario (para esconderse)   X salida
 G guía   R símbolo del ritual   P inicio   E villano */
const MAP=[
"#########################",
"#SSSSS#Accc#.....#bbbbbb#",
"#SGSSS#cccc.......bbbbbb#",
"#SSRSS#cccc#..A..#bbbbbb#",
"#SSPSS#cc.##.....##.#####",
"#SSSSSd.................#",
"#######.#####.#####.##.##",
"#ccccc#.#bbb#.#..A#.#..A#",
"#ccccc..#bbb......#.....#",
"#ccccc#.#bbb#.#...#.#...#",
"###.###.###.#.##.##.#####",
"#..................E....#",
"###.#####.#####.######.##",
"#bbbbb#ccccc..A...####.##",
"#bbbbb.ccccA#..........X#",
"#bbbbb#ccccc#.....#######",
"#########################"];
const PARTS=[
 {k:'head',n:'Cabeza'},{k:'arm',n:'Brazo izquierdo'},{k:'arm',n:'Brazo derecho'},
 {k:'leg',n:'Pierna izquierda'},{k:'leg',n:'Pierna derecha'}];
// muebles: tipo, celda x, celda z, pared contra la que está (t arriba, b abajo, l izq, r der)
const FURN={cama:{w:1,d:2,n:'debajo de la cama'},buro:{w:.55,d:.5,n:'en el buró'},excusado:{w:.45,d:.62,n:'en el excusado'},
 lavabo:{w:.6,d:.45,n:'bajo el lavabo'},estante:{w:1.4,d:.5,n:'en el estante'},cajas:{w:.7,d:.6,n:'entre las cajas'}};
const FL=[
 ['cama',12,1,'t'],['buro',13,1,'t'],['cama',14,1,'t'],['buro',15,1,'t'],['cama',16,1,'t'],
 ['cama',15,7,'t'],['buro',16,7,'t'],['cama',21,9,'b'],['buro',22,9,'b'],
 ['cama',13,15,'b'],['buro',14,15,'b'],['cama',16,15,'b'],['buro',17,15,'b'],
 ['excusado',19,1,'t'],['excusado',21,1,'t'],['excusado',23,1,'t'],['lavabo',22,3,'b'],
 ['excusado',9,7,'t'],['excusado',11,7,'t'],['lavabo',9,9,'b'],
 ['excusado',1,15,'b'],['excusado',3,15,'b'],['excusado',5,15,'b'],['lavabo',1,13,'t'],
 ['estante',9,1,'t'],['estante',10,3,'r'],['cajas',7,3,'l'],
 ['estante',1,7,'t'],['estante',3,7,'t'],['estante',2,9,'b'],['cajas',4,9,'b'],
 ['estante',7,15,'b'],['estante',9,15,'b'],['cajas',7,13,'t']];
const WALK=3.0,RUN=5.4,E_PATROL=2.0,E_CHASE=4.0,E_HUNT=4.3;

const H=MAP.length,W=MAP[0].length,CS=3,WH=3.2,D4=[[1,0],[-1,0],[0,1],[0,-1]];
const grid=[],spec={};
for(let z=0;z<H;z++){const row=[];for(let x=0;x<W;x++){let ch=MAP[z][x];
  if('GRPE'.includes(ch)){spec[ch]={x,z};ch=ch==='E'?'.':'S';}
  if(ch==='X')spec.X={x,z};
  row.push(ch);}grid.push(row);}
const cc=(x,z)=>({x:x*CS+CS/2,z:z*CS+CS/2});
const at=(x,z)=>(x<0||z<0||x>=W||z>=H)?'#':grid[z][x];
const cellOf=(x,z)=>({x:Math.floor(x/CS),z:Math.floor(z/CS)});
let exitOpen=false;
const solidP=ch=>ch==='#'||ch==='A'||(ch==='X'&&!exitOpen);
const passE=ch=>!(ch==='#'||ch==='A'||ch==='S'||ch==='d'||ch==='X');
const passDog=ch=>!(ch==='#'||ch==='A');
const furn=[];
function canStand(x,z,r){for(const[dx,dz]of[[-r,-r],[r,-r],[-r,r],[r,r]]){const c=cellOf(x+dx,z+dz);if(solidP(at(c.x,c.z)))return false;}
  for(const f of furn)if(Math.abs(x-f.x)<f.hx+r&&Math.abs(z-f.z)<f.hz+r)return false;return true;}
function bfs(sx,sz,tx,tz,pass){
  const s=sz*W+sx,prev=new Int32Array(W*H).fill(-1),q=[s];prev[s]=s;let h=0;
  while(h<q.length){const i=q[h++],x=i%W,z=(i/W)|0;
    if(x===tx&&z===tz){const p=[];let k=i;while(k!==s){p.push({x:k%W,z:(k/W)|0});k=prev[k];}return p.reverse();}
    for(const[dx,dz]of D4){const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=W||nz>=H)continue;const j=nz*W+nx;if(prev[j]!==-1||!pass(grid[nz][nx]))continue;prev[j]=i;q.push(j);}}
  return null;}
function los(ax,az,bx,bz){const dx=bx-ax,dz=bz-az,n=Math.ceil(Math.hypot(dx,dz)/0.4);
  for(let i=1;i<n;i++){const c=cellOf(ax+dx*i/n,az+dz*i/n),ch=at(c.x,c.z);if(ch==='#'||ch==='A')return false;}return true;}

/* ---------- ESCENA ---------- */
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
let VW=innerWidth,VH=innerHeight,rotMode=0,flipped=false; // rotMode 1: juego girado dentro de pantalla vertical
renderer.setSize(VW,VH);
const scene=new THREE.Scene();scene.background=new THREE.Color(0);scene.fog=new THREE.Fog(0,1.5,17);
const camera=new THREE.PerspectiveCamera(82,VW/VH,0.05,60);camera.rotation.order='YXZ';scene.add(camera);
scene.add(new THREE.AmbientLight(0xffffff,0.07));
const flash=new THREE.SpotLight(0xfff0cc,1.7,22,0.5,0.6,1.1);flash.position.set(0.18,-0.18,0);camera.add(flash);flash.target.position.set(0,-0.35,-4);camera.add(flash.target);

function tex(draw,s=128){const c=document.createElement('canvas');c.width=c.height=s;draw(c.getContext('2d'),s);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
const wallTex=tex((g,s)=>{g.fillStyle='#c4c6bd';g.fillRect(0,0,s,s);g.fillStyle='#5f7a6a';g.fillRect(0,s*.58,s,s*.42);g.fillStyle='#2b2b2b';g.fillRect(0,s*.56,s,3);
  for(let i=0;i<260;i++){g.fillStyle=`rgba(40,30,20,${Math.random()*.12})`;g.fillRect(Math.random()*s,Math.random()*s,Math.random()*8,Math.random()*14);}});
const tileTex=n=>tex((g,s)=>{g.fillStyle='#d8d8d4';g.fillRect(0,0,s,s);g.strokeStyle='#777';g.lineWidth=2;const k=s/n;for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*k,0);g.lineTo(i*k,s);g.moveTo(0,i*k);g.lineTo(s,i*k);g.stroke();}
  for(let i=0;i<120;i++){g.fillStyle=`rgba(30,25,15,${Math.random()*.15})`;g.fillRect(Math.random()*s,Math.random()*s,6,6);}});
const t4=tileTex(4),t8=tileTex(8);

const dummy=new THREE.Object3D();
// muros
const wallCells=[];
for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(grid[z][x]==='#'&&D4.some(([dx,dz])=>{const c=at(x+dx,z+dz);return c!=='#'}))wallCells.push([x,z]);
const walls=new THREE.InstancedMesh(new THREE.BoxGeometry(CS,WH,CS),new THREE.MeshPhongMaterial({map:wallTex,shininess:4}),wallCells.length);
wallCells.forEach(([x,z],i)=>{const p=cc(x,z);dummy.position.set(p.x,WH/2,p.z);dummy.updateMatrix();walls.setMatrixAt(i,dummy.matrix);});scene.add(walls);
// pisos
const FLOOR={'.':[0x7a7d74,t4],S:[0x5c6878,t4],d:[0x5c6878,t4],b:[0xe2e6e3,t8],c:[0x6a5238,t4],X:[0x7a7d74,t4],A:[0x6a5238,t4]};
const fgeo=new THREE.PlaneGeometry(CS,CS);fgeo.rotateX(-Math.PI/2);
for(const k in FLOOR){const cells=[];for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(grid[z][x]===k)cells.push([x,z]);if(!cells.length)continue;
  const m=new THREE.InstancedMesh(fgeo,new THREE.MeshPhongMaterial({color:FLOOR[k][0],map:FLOOR[k][1],shininess:12}),cells.length);
  cells.forEach(([x,z],i)=>{const p=cc(x,z);dummy.position.set(p.x,0,p.z);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});scene.add(m);}
const ceil=new THREE.Mesh(new THREE.PlaneGeometry(W*CS,H*CS),new THREE.MeshPhongMaterial({color:0x2c2c29}));ceil.rotation.x=Math.PI/2;ceil.position.set(W*CS/2,WH,H*CS/2);scene.add(ceil);
// armarios
const wardrobes=[];const wMat=new THREE.MeshPhongMaterial({color:0x4d3a29,shininess:20}),wLine=new THREE.MeshBasicMaterial({color:0x111111});
for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(grid[z][x]==='A'){const p=cc(x,z);const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.BoxGeometry(CS*.8,2.5,CS*.8),wMat);b.position.y=1.25;g.add(b);
  for(const r of[0,Math.PI/2]){const l=new THREE.Mesh(new THREE.BoxGeometry(0.04,2.3,CS*.81),wLine);l.position.y=1.2;l.rotation.y=r;g.add(l);}
  g.position.set(p.x,0,p.z);scene.add(g);wardrobes.push({x:p.x,z:p.z,cx:x,cz:z});}
// luces
const safeC=cc(3,3);const safeL=new THREE.PointLight(0xffd29a,1.1,11,1.2);safeL.position.set(safeC.x,WH-.3,safeC.z);scene.add(safeL);
const flick=[[15,5],[10,11]].map(([x,z])=>{const p=cc(x,z),l=new THREE.PointLight(0xcfe8d8,.7,9,1.3);l.position.set(p.x,WH-.2,p.z);scene.add(l);return l;});
const exP=cc(spec.X.x,spec.X.z);const exitL=new THREE.PointLight(0xff2a1a,.9,7,1.2);exitL.position.set(exP.x-1,2.6,exP.z);scene.add(exitL);
const exitDoor=new THREE.Mesh(new THREE.BoxGeometry(0.25,2.6,CS*.9),new THREE.MeshPhongMaterial({color:0x5a1a14}));exitDoor.position.set(exP.x+CS/2-.15,1.3,exP.z);scene.add(exitDoor);
const sign=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.35,1.1),new THREE.MeshBasicMaterial({color:0xaa1a10}));sign.position.set(exP.x+CS/2-.3,2.85,exP.z);scene.add(sign);

const beige=new THREE.MeshPhongMaterial({color:0xc9b79c,emissive:0x2a2010,shininess:6});
function partMesh(k){const g=new THREE.Group();
  if(k==='head'){const s=new THREE.Mesh(new THREE.SphereGeometry(.3,14,10),beige);g.add(s);for(const sx of[-1,1]){const e=new THREE.Mesh(new THREE.BoxGeometry(.1,.32,.18),beige);e.position.set(sx*.28,.05,0);e.rotation.z=sx*.3;g.add(e);}
    const n=new THREE.Mesh(new THREE.BoxGeometry(.16,.12,.2),beige);n.position.set(0,-.05,.28);g.add(n);}
  else{const len=k==='arm'?.65:.75,r=k==='arm'?.09:.12;const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.85,len,10),beige);c.rotation.z=Math.PI/2;g.add(c);
    const s=new THREE.Mesh(new THREE.SphereGeometry(r*1.3,8,6),beige);s.position.x=len/2;g.add(s);}
  return g;}
const parts=PARTS.map(p=>{const m=partMesh(p.k);m.visible=false;scene.add(m);return{...p,m,got:false,f:null};});

// muebles
const M={metal:new THREE.MeshPhongMaterial({color:0x8d9095,shininess:40}),sheet:new THREE.MeshPhongMaterial({color:0xd9d6cc,shininess:4}),
 wood:new THREE.MeshPhongMaterial({color:0x6b4a2f,shininess:10}),white:new THREE.MeshPhongMaterial({color:0xe8e8e2,shininess:60}),
 card:new THREE.MeshPhongMaterial({color:0x9a7a4c,shininess:2}),dark:new THREE.MeshBasicMaterial({color:0x151515})};
function bx(g,m,w,h,d,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;}
const BUILD={
 cama(g,s){bx(g,M.metal,s.w,.08,s.d,0,.38,0);for(const sx of[-1,1])for(const sz of[-1,1])bx(g,M.metal,.05,.38,.05,sx*(s.w/2-.04),.19,sz*(s.d/2-.04));
   bx(g,M.metal,s.w,.5,.05,0,.65,-s.d/2+.03);bx(g,M.sheet,s.w-.06,.14,s.d-.12,0,.49,.02);bx(g,M.sheet,s.w-.3,.1,.3,0,.61,-s.d/2+.3);},
 buro(g,s){bx(g,M.wood,s.w,.65,s.d,0,.325,0);bx(g,M.dark,s.w-.1,.02,.01,0,.42,s.d/2+.005);bx(g,M.dark,.12,.03,.02,0,.52,s.d/2+.01);},
 excusado(g,s){bx(g,M.white,.36,.4,.42,0,.2,.05);bx(g,M.white,.42,.06,.5,0,.43,.05);bx(g,M.white,.44,.38,.16,0,.62,-s.d/2+.08);},
 lavabo(g,s){bx(g,M.white,.14,.75,.14,0,.375,-.05);bx(g,M.white,s.w,.16,s.d,0,.82,0);bx(g,M.metal,.04,.18,.04,0,.98,-s.d/2+.06);},
 estante(g,s){for(const sx of[-1,1])bx(g,M.metal,.04,1.8,s.d,sx*(s.w/2-.02),.9,0);for(const y of[.1,.6,1.1,1.6])bx(g,M.metal,s.w,.03,s.d,0,y,0);
   bx(g,M.card,.4,.3,.35,-.35,.77,0);bx(g,M.card,.3,.25,.3,.3,1.25,.02);},
 cajas(g,s){bx(g,M.card,s.w,.4,s.d,0,.2,0);bx(g,M.card,s.w*.75,.32,s.d*.8,.05,.56,-.02);}};
const ROT={t:0,b:Math.PI,l:Math.PI/2,r:-Math.PI/2};
for(const[type,cx,cz,side]of FL){const s=FURN[type];let x=cx*CS+CS/2,z=cz*CS+CS/2;
  if(side==='t')z=cz*CS+s.d/2+.05;if(side==='b')z=(cz+1)*CS-s.d/2-.05;if(side==='l')x=cx*CS+s.d/2+.05;if(side==='r')x=(cx+1)*CS-s.d/2-.05;
  const tb=side==='t'||side==='b';const g=new THREE.Group();BUILD[type](g,s);g.position.set(x,0,z);g.rotation.y=ROT[side];scene.add(g);
  furn.push({type,n:s.n,x,z,hx:tb?s.w/2:s.d/2,hz:tb?s.d/2:s.w/2,searched:false,part:null});}

// ritual
const R=cc(spec.R.x,spec.R.z);const ritual=new THREE.Group();ritual.position.set(R.x,.02,R.z);scene.add(ritual);
const red=new THREE.MeshBasicMaterial({color:0x7a1212,side:THREE.DoubleSide});
const ring=new THREE.Mesh(new THREE.RingGeometry(1.05,1.13,48),red);ring.rotation.x=-Math.PI/2;ritual.add(ring);
const pv=[...Array(5)].map((_,i)=>{const a=-Math.PI/2+i*2*Math.PI/5;return new THREE.Vector3(Math.cos(a)*1.05,0,Math.sin(a)*1.05);});
const star=new THREE.BufferGeometry().setFromPoints([0,2,4,1,3,0].map(i=>pv[i]));ritual.add(new THREE.Line(star,new THREE.LineBasicMaterial({color:0x9a1a1a})));
const slots=pv.map(v=>{const d=new THREE.Mesh(new THREE.CircleGeometry(.17,16),red);d.rotation.x=-Math.PI/2;d.position.copy(v).y=.01;ritual.add(d);return v;});

// guía (silueta provisional)
const G=cc(spec.G.x,spec.G.z);const guide=new THREE.Group();
const gm=new THREE.MeshPhongMaterial({color:0xb8b0c8,shininess:10});
const gb=new THREE.Mesh(new THREE.CylinderGeometry(.28,.36,1.1,14),gm);gb.position.y=.55;guide.add(gb);
const gh=new THREE.Mesh(new THREE.SphereGeometry(.26,14,10),gm);gh.position.y=1.32;guide.add(gh);
guide.position.set(G.x,0,G.z);scene.add(guide);

// villano (silueta provisional)
const enemy=new THREE.Group();
const em=new THREE.MeshPhongMaterial({color:0x1b1b1b,shininess:30});
const eb=new THREE.Mesh(new THREE.CylinderGeometry(.3,.42,2.3,12),em);eb.position.y=1.15;enemy.add(eb);
const eh=new THREE.Mesh(new THREE.SphereGeometry(.34,14,10),em);eh.position.y=2.55;enemy.add(eh);
const eyeM=new THREE.MeshBasicMaterial({color:0xff2200});for(const sx of[-.12,.12]){const e=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),eyeM);e.position.set(sx,2.6,.3);enemy.add(e);}
const eyeL=new THREE.PointLight(0xff2200,.8,4.5,1.5);eyeL.position.set(0,2.6,.5);enemy.add(eyeL);scene.add(enemy);

// perro revivido (silueta provisional)
const dog=new THREE.Group();const db=new THREE.Mesh(new THREE.BoxGeometry(.4,.38,.85),beige);db.position.y=.45;dog.add(db);
const dh=partMesh('head');dh.position.set(0,.8,.45);dh.scale.setScalar(.8);dog.add(dh);
for(const[sx,sz]of[[-.15,-.3],[.15,-.3],[-.15,.3],[.15,.3]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.3,6),beige);l.position.set(sx,.15,sz);dog.add(l);}
dog.visible=false;scene.add(dog);

/* ---------- ESTADO ---------- */
const P0=cc(spec.P.x,spec.P.z),E0=cc(spec.E.x,spec.E.z);
const enemyCells=[];for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(passE(grid[z][x]))enemyCells.push({x,z});
let st,pl,en,dg;
function reset(){
  exitOpen=false;
  st={run:false,lives:3,placed:false,revived:false,hidden:false,hw:null,prev:null,inv:0,over:false,t:0,talk:0,hb:0,step:0,screechCd:0,toastT:0};
  pl={x:P0.x,z:P0.z,yaw:-Math.PI/2,pitch:0,bob:0};
  en={x:E0.x,z:E0.z,dir:0,state:'patrol',path:[],rep:0,lastSeen:-99,lk:null,linger:0,far:false,walk:0};
  dg={x:R.x,z:R.z,path:null,dir:0};running=false;$('run').classList.remove('on');$('run').textContent='CORRER';
  furn.forEach(f=>{f.searched=false;f.part=null;});
  const pool=[...furn].sort(()=>Math.random()-.5);
  parts.forEach((p,i)=>{p.got=false;p.f=pool[i];pool[i].part=p;p.m.visible=false;p.m.rotation.set(0,0,0);});
  dog.visible=false;enemy.visible=true;exitL.color.set(0xff2a1a);sign.material.color.set(0xaa1a10);exitDoor.visible=true;
  document.getElementById('hidev').style.display='none';
  updHud();
}

/* ---------- AUDIO ---------- */
let AC=null,master,noiseBuf;
function initAudio(){try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.8;master.connect(AC.destination);
  noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const o=AC.createOscillator();o.frequency.value=41;const g=AC.createGain();g.gain.value=.05;o.connect(g);g.connect(master);o.start();
  const n=AC.createBufferSource();n.buffer=noiseBuf;n.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=260;const ng=AC.createGain();ng.gain.value=.05;n.connect(f);f.connect(ng);ng.connect(master);n.start();
}catch(e){AC=null;}}
function env(node,vol,a,d,t0){const g=AC.createGain();const t=t0??AC.currentTime;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);node.connect(g);g.connect(master);return t;}
function tone(type,f1,f2,vol,a,d,delay=0){if(!AC)return;const o=AC.createOscillator();o.type=type;const t=AC.currentTime+delay;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+a+d);env(o,vol,a,d,t);o.start(t);o.stop(t+a+d+.05);}
function noise(vol,a,d,freq,q=1,type='bandpass'){if(!AC)return;const n=AC.createBufferSource();n.buffer=noiseBuf;const f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;n.connect(f);const t=env(f,vol,a,d);n.start(t);n.stop(t+a+d+.05);}
const sfx={
  beat(v){tone('sine',62,45,v,.01,.16);tone('sine',58,42,v*.7,.01,.14,.2);},
  screech(){tone('sawtooth',1150,330,.22,.03,.75);tone('square',900,260,.08,.03,.7);noise(.25,.02,.7,1800,3);},
  chime(){tone('triangle',660,660,.15,.01,.3);tone('triangle',990,990,.12,.01,.4,.12);},
  scream(){noise(.6,.01,.9,900,.7);tone('sawtooth',220,90,.3,.01,.9);},
  step(){noise(.05,.005,.08,500,1.5);},
  estep(v){tone('triangle',120,52,v*.7,.006,.17);noise(v,.004,.13,420,.8,'lowpass');noise(v*.3,.004,.05,1400,1.2);}, // paso pesado del villano
  door(){tone('sine',180,120,.15,.02,.25);noise(.12,.01,.2,400,2);},
  rummage(){noise(.14,.01,.12,1200,1.2);noise(.1,.01,.14,700,1.5);},
  ritual(){tone('sine',110,220,.2,.4,1.6);tone('sine',165,330,.15,.4,1.6,.2);}};

/* ---------- HUD ---------- */
const $=i=>document.getElementById(i);
function updHud(){
  $('lives').textContent='VIDAS '+'■'.repeat(st.lives)+'□'.repeat(3-st.lives);
  const n=parts.filter(p=>p.got).length;
  $('objt').textContent=st.revived?'Sigue al perro hasta la salida':n<5?`Encuentra las partes: ${n}/5`:'Vuelve al cuarto seguro y colócalas en el símbolo';
  $('parts').innerHTML=st.revived?'':parts.map(p=>`<div class="${p.got?'ok':''}">${p.got?'✓':'·'} ${p.n}</div>`).join('');
}
function toast(msg,secs=2.6,who){const t=$('toast');t.innerHTML=(who?`<b>${who}:</b> `:'')+msg;t.style.opacity=1;st.toastT=secs;}
const GUIDE=["Aquí estás a salvo. Él no puede entrar a este cuarto.","Busca las 5 partes del perro: la cabeza, los dos brazos y las dos piernas. Revisa camas, burós, excusados, lavabos, estantes y cajas.","Si escuchas el graznido, corre. Si te escondes en un armario, quédate quieto hasta que se vaya.","Cuando tengas las 5, colócalas en el símbolo del piso."];

/* ---------- INTERACCIÓN ---------- */
const d2=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
function inSafe(x=pl.x,z=pl.z){const c=cellOf(x,z),ch=at(c.x,c.z);return ch==='S'||ch==='d';}
function action(){
  if(st.hidden)return{l:'SALIR',f:unhide};
  const all=parts.every(p=>p.got);
  if(!all){let bf=null,bd=.85;for(const f of furn){if(f.searched)continue;const d=Math.hypot(Math.max(Math.abs(pl.x-f.x)-f.hx,0),Math.max(Math.abs(pl.z-f.z)-f.hz,0));if(d<bd){bd=d;bf=f;}}
    if(bf)return{l:'REVISAR',f:()=>search(bf)};}
  if(all&&!st.placed&&d2(pl.x,pl.z,R.x,R.z)<1.9)return{l:'COLOCAR',f:place};
  if(d2(pl.x,pl.z,G.x,G.z)<1.9)return{l:'HABLAR',f:talk};
  let best=null,bd=2.3;for(const w of wardrobes){const d=d2(pl.x,pl.z,w.x,w.z);if(d<bd){bd=d;best=w;}}
  if(best)return{l:'ESCONDERSE',f:()=>hide(best)};
  return null;}
function search(f){f.searched=true;sfx.rummage();if(f.part)take(f.part,f);else toast(`Nada ${f.n}.`,1.2);}
function take(p,f){p.got=true;sfx.chime();const n=parts.filter(q=>q.got).length;toast(`Encontraste ${p.n.toLowerCase()} ${f.n} (${n}/5)`,2.6);
  if(n===5)setTimeout(()=>toast('¡Las tienes todas! Regresa al cuarto seguro.',3,'Guía (radio)'),1200);updHud();}
function talk(){const all=parts.every(p=>p.got);toast(all&&!st.placed?GUIDE[3]:GUIDE[st.talk%3],4,'Guía');if(!all)st.talk++;}
// mira hacia afuera del armario, por el lado libre desde donde entró el jugador
function faceOut(){const w=st.hw;let b=null,bd=-1e9;for(const[dx,dz]of D4){if(solidP(at(w.cx+dx,w.cz+dz)))continue;
    const d=dx*(st.prev.x-w.x)+dz*(st.prev.z-w.z);if(d>bd){bd=d;b=[dx,dz];}}
  if(b){pl.yaw=Math.atan2(-b[0],-b[1]);pl.pitch=0;}}
function hide(w){st.hidden=true;st.hw=w;st.prev={x:pl.x,z:pl.z};faceOut();sfx.door();$('hidev').style.display='block';
  if(en.state!=='chase')return;
  const sawYou=d2(en.x,en.z,pl.x,pl.z)<9&&st.t-en.lastSeen<1.2;
  if(sawYou){ // se acerca al armario, husmea unos segundos y se va
    let best=null,bd=1e9;for(const[dx,dz]of D4){const nx=w.cx+dx,nz=w.cz+dz;if(!passE(at(nx,nz)))continue;const p=cc(nx,nz),d=d2(p.x,p.z,st.prev.x,st.prev.z);if(d<bd){bd=d;best={x:nx,z:nz};}}
    en.state='linger';en.linger=3.5+Math.random()*1.5;if(best)goTo(best.x,best.z);else en.path=[];
  }else{en.state='search';en.path=null;}}
function unhide(){faceOut();st.hidden=false;pl.x=st.prev.x;pl.z=st.prev.z;st.hw=null;sfx.door();$('hidev').style.display='none';}
function place(){st.placed=true;sfx.ritual();
  parts.forEach((p,i)=>{const s=slots[i];p.m.visible=true;p.m.position.set(R.x+s.x,.25,R.z+s.z);});
  toast('Colocas las partes en el símbolo…',2);
  setTimeout(()=>{if(st.over)return;parts.forEach(p=>p.m.visible=false);dog.visible=true;st.revived=true;exitOpen=true;
    exitL.color.set(0x22ff55);sign.material.color.set(0x18c040);exitDoor.visible=false;
    const c=cellOf(R.x,R.z);dg.path=bfs(c.x,c.z,spec.X.x,spec.X.z,passDog);
    toast('¡El perro revivió y el villano desapareció! Sigue al perro a la salida.',4);sfx.scream();
    st.gone=true;enemy.visible=false;st.hidden&&unhide();updHud();},2200);}

/* ---------- CONTROLES ---------- */
const keys={};let joy={id:null,ox:0,oy:0,vx:0,vy:0},look={id:null,x:0,y:0};
addEventListener('keydown',e=>{keys[e.code]=true;if((e.code==='KeyE'||e.code==='Space')&&st.run){const a=action();a&&a.f();}});
addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('click',()=>{if(st.run&&canvas.requestPointerLock&&!('ontouchstart' in window)){try{canvas.requestPointerLock();}catch(e){}}});
addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){pl.yaw-=e.movementX*.0025;pl.pitch=Math.max(-1.2,Math.min(1.2,pl.pitch-e.movementY*.0025));}});
const joyEl=$('joy'),knob=$('knob'),actEl=$('act'),runEl=$('run');let running=false;
function toggleRun(e){e.preventDefault();e.stopPropagation();running=!running;runEl.classList.toggle('on',running);runEl.textContent=running?'CORRIENDO':'CORRER';}
runEl.addEventListener('touchstart',toggleRun,{passive:false});runEl.addEventListener('mousedown',toggleRun);
document.addEventListener('touchstart',e=>{if(!st.run)return;for(const t of e.changedTouches){if(t.target===actEl||t.target===runEl||t.target===flipEl)continue;
  const g=gp(t);if(g.x<VW/2&&joy.id===null){joy={id:t.identifier,ox:g.x,oy:g.y,vx:0,vy:0};joyEl.style.display='block';joyEl.style.left=g.x+'px';joyEl.style.top=g.y+'px';knob.style.transform='';}
  else if(look.id===null){look={id:t.identifier,x:g.x,y:g.y};}}},{passive:false});
document.addEventListener('touchmove',e=>{if(!st.run)return;e.preventDefault();for(const t of e.changedTouches){
  const g=gp(t);if(t.identifier===joy.id){let dx=g.x-joy.ox,dy=g.y-joy.oy;const m=Math.hypot(dx,dy),R0=50;if(m>R0){dx*=R0/m;dy*=R0/m;}joy.vx=dx/R0;joy.vy=dy/R0;knob.style.transform=`translate(${dx}px,${dy}px)`;}
  else if(t.identifier===look.id){pl.yaw-=(g.x-look.x)*.006;pl.pitch=Math.max(-1.2,Math.min(1.2,pl.pitch-(g.y-look.y)*.006));look.x=g.x;look.y=g.y;}}},{passive:false});
function tend(e){for(const t of e.changedTouches){if(t.identifier===joy.id){joy={id:null,vx:0,vy:0};joyEl.style.display='none';}if(t.identifier===look.id)look.id=null;}}
document.addEventListener('touchend',tend);document.addEventListener('touchcancel',tend);
function press(e){e.preventDefault();e.stopPropagation();if(!st.run)return;const a=action();a&&a.f();}
actEl.addEventListener('touchstart',press,{passive:false});actEl.addEventListener('mousedown',press);

/* ---------- IA ---------- */
function follow(ent,speed,dt){if(!ent.path||!ent.path.length)return true;const n=ent.path[0],t=cc(n.x,n.z),dx=t.x-ent.x,dz=t.z-ent.z,d=Math.hypot(dx,dz);
  if(d<.08){ent.path.shift();return!ent.path.length;}const s=Math.min(d,speed*dt);ent.x+=dx/d*s;ent.z+=dz/d*s;ent.dir=Math.atan2(dx,dz);return false;}
function sees(){if(st.hidden||inSafe())return false;const d=d2(en.x,en.z,pl.x,pl.z);if(d>16)return false;
  if(d>3.5){const a=Math.atan2(pl.x-en.x,pl.z-en.z);let df=Math.abs(((a-en.dir+Math.PI*3)%(Math.PI*2))-Math.PI);if(df>1.3)return false;}
  return los(en.x,en.z,pl.x,pl.z);}
function goTo(tx,tz){const c=cellOf(en.x,en.z);en.path=bfs(c.x,c.z,tx,tz,passE)||[];}
const STEP_LEN=1.25,STEP_HEAR=30,STEP_VOL=1.3; // metros entre pasos del villano y distancia máxima a la que se oyen, volumen al tenerlo encima
function updEnemy(dt){if(st.gone)return;const ox=en.x,oz=en.z;
  const hunt=st.revived;const ec=cellOf(en.x,en.z);
  if(sees()||(hunt&&!inSafe()&&!st.hidden)){if(en.state!=='chase'&&st.screechCd<=0&&!hunt){sfx.screech();st.screechCd=8;toast('¡Te vio! Corre o escóndete.',2);}en.state='chase';en.lastSeen=st.t;en.lk=cellOf(pl.x,pl.z);}
  const cs=hunt?E_HUNT:E_CHASE;
  if(en.state==='patrol'){if(!en.path||!en.path.length){const t=enemyCells[(Math.random()*enemyCells.length)|0];if(Math.abs(t.x-ec.x)+Math.abs(t.z-ec.z)>(en.far?12:5)){goTo(t.x,t.z);en.far=false;}}follow(en,E_PATROL,dt);}
  else if(en.state==='linger'){ // espera junto al armario y luego se va lejos
    if(follow(en,cs*.8,dt)){en.linger-=dt;if(st.hw)en.dir=Math.atan2(st.hw.x-en.x,st.hw.z-en.z);
      if(en.linger<=0){en.state='patrol';en.path=[];en.far=true;}}}
  else if(en.state==='chase'){
    if(inSafe()||st.hidden){en.state='search';en.path=null;}
    else{const pc=cellOf(pl.x,pl.z);const close=d2(en.x,en.z,pl.x,pl.z)<CS*1.1&&los(en.x,en.z,pl.x,pl.z);
      if(close){const dx=pl.x-en.x,dz=pl.z-en.z,d=Math.hypot(dx,dz),s=Math.min(d,cs*dt);en.x+=dx/d*s;en.z+=dz/d*s;en.dir=Math.atan2(dx,dz);en.path=[];}
      else{en.rep-=dt;if(en.rep<=0){goTo(pc.x,pc.z);en.rep=.3;}follow(en,cs,dt);}
      if(!hunt&&st.t-en.lastSeen>4){en.state='search';en.path=null;}}}
  else if(en.state==='search'){if(en.path===null){if(en.lk&&passE(at(en.lk.x,en.lk.z)))goTo(en.lk.x,en.lk.z);else en.path=[];}
    if(follow(en,2.6,dt)){en.state='patrol';en.path=[];en.far=st.hidden;}}
  enemy.position.set(en.x,0,en.z);enemy.rotation.y=en.dir;
  // pasos: siguen la distancia recorrida (al perseguir suenan más rápido) y suben de volumen al acercarse
  en.walk+=d2(ox,oz,en.x,en.z);
  if(en.walk>=STEP_LEN){en.walk%=STEP_LEN;const k=1-d2(en.x,en.z,pl.x,pl.z)/STEP_HEAR;if(k>0)sfx.estep(STEP_VOL*k*k);}
  // atrapar
  if(st.inv<=0){const d=d2(en.x,en.z,pl.x,pl.z);
    if(!st.hidden&&!inSafe()&&d<.95)caught();}
}
function caught(){st.lives--;sfx.scream();const f=$('flash');f.style.transition='none';f.style.opacity=.85;requestAnimationFrame(()=>{f.style.transition='opacity .9s';f.style.opacity=0;});
  if(st.hidden){st.hidden=false;$('hidev').style.display='none';}
  updHud();
  if(st.lives<=0){end(false);return;}
  pl.x=P0.x;pl.z=P0.z;pl.yaw=-Math.PI/2;pl.pitch=0;en.x=E0.x;en.z=E0.z;en.state=st.revived?'chase':'patrol';en.path=[];en.linger=0;st.inv=2.5;
  toast(`Te atrapó. Te quedan ${st.lives} ${st.lives===1?'vida':'vidas'}.`,3);}
function updDog(dt){if(!st.revived)return;const near=d2(dg.x,dg.z,pl.x,pl.z)<5;
  if(near)follow(dg,3.0,dt);else dg.dir=Math.atan2(pl.x-dg.x,pl.z-dg.z);
  dog.position.set(dg.x,0,dg.z);dog.rotation.y=dg.dir;
  const c=cellOf(pl.x,pl.z);if(c.x===spec.X.x&&c.z===spec.X.z)end(true);}

function end(win){st.run=false;st.over=true;$('endt').textContent=win?'ESCAPASTE':'TE ATRAPÓ';
  $('endp').textContent=win?`Saliste del hospital con el perro. Vidas restantes: ${st.lives}. Tiempo: ${fmt(st.t)}.`:'Te quedaste sin vidas dentro del hospital.';
  $('end').style.display='flex';if(document.exitPointerLock)document.exitPointerLock();}
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

/* ---------- BUCLE ---------- */
const gctx=$('grain').getContext('2d'),gimg=gctx.createImageData(160,90);let gf=0;
function grain(){const d=gimg.data;for(let i=0;i<d.length;i+=4){const v=Math.random()*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;}gctx.putImageData(gimg,0,0);}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;
  if(st.run){st.t+=dt;st.inv-=dt;st.screechCd-=dt;
    // movimiento
    let mx=0,mz=0;if(keys.KeyW||keys.ArrowUp)mz+=1;if(keys.KeyS||keys.ArrowDown)mz-=1;if(keys.KeyA||keys.ArrowLeft)mx-=1;if(keys.KeyD||keys.ArrowRight)mx+=1;
    if(joy.id!==null){mx+=joy.vx;mz-=joy.vy;}const mm=Math.min(1,Math.hypot(mx,mz));
    if(!st.hidden&&mm>.05){const n=Math.hypot(mx,mz),sp=((running||keys.ShiftLeft||keys.ShiftRight)?RUN:WALK)*mm*dt,fx=-Math.sin(pl.yaw),fz=-Math.cos(pl.yaw),rx=Math.cos(pl.yaw),rz=-Math.sin(pl.yaw);
      const vx=(fx*mz+rx*mx)/n*sp,vz=(fz*mz+rz*mx)/n*sp;if(canStand(pl.x+vx,pl.z,.3))pl.x+=vx;if(canStand(pl.x,pl.z+vz,.3))pl.z+=vz;
      const fast=running||keys.ShiftLeft||keys.ShiftRight;const pb=pl.bob;pl.bob+=dt*(fast?13:9)*mm;if(Math.floor(pb/Math.PI)!==Math.floor(pl.bob/Math.PI))sfx.step();}
    updEnemy(dt);updDog(dt);
    // sonido de cercanía
    const ed=st.gone?99:d2(en.x,en.z,pl.x,pl.z);st.hb-=dt;if(ed<14&&st.hb<=0){sfx.beat(.35*(1-ed/14)+.08);st.hb=.32+(ed/14)*.9;}
    flash.intensity=ed<7&&Math.random()<.12?.4+Math.random()*.8:1.7;
    flick.forEach(l=>l.intensity=Math.random()<.06?0:.7);
    // cámara
    if(st.hidden){camera.position.set(st.hw.x,1.5,st.hw.z);}else{camera.position.set(pl.x,1.6+Math.sin(pl.bob*2)*.05,pl.z);}
    camera.rotation.set(pl.pitch,pl.yaw,Math.sin(pl.bob)*.012);
    const tf=(running||keys.ShiftLeft)&&mm>.05&&!st.hidden?90:82;if(Math.abs(camera.fov-tf)>.1){camera.fov+=(tf-camera.fov)*Math.min(1,dt*6);camera.updateProjectionMatrix();}
    // HUD
    const a=action();actEl.textContent=a?a.l:'—';actEl.classList.toggle('on',!!a);
    if(st.toastT>0){st.toastT-=dt;if(st.toastT<=0)$('toast').style.opacity=0;}
    const s=7987+Math.floor(st.t);$('time').textContent=`22/12/2026 ${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  }else if(!st.run){camera.position.set(pl.x,1.6,pl.z);camera.rotation.set(pl.pitch,pl.yaw,0);}
  if(++gf%2===0)grain();
  renderer.render(scene,camera);}
// Si la pantalla está en vertical (la app no gira), el juego se dibuja girado 90° para jugarlo con el celular de lado
const appEl=$('app'),flipEl=$('flip');
function layout(){const w=innerWidth,h=innerHeight;rotMode=(h>w&&matchMedia('(pointer:coarse)').matches)?1:0;
  if(rotMode){VW=h;VH=w;appEl.style.transform=flipped?'rotate(-90deg) translateX(-100%)':'rotate(90deg) translateY(-100%)';}
  else{VW=w;VH=h;appEl.style.transform='';}
  appEl.style.width=VW+'px';appEl.style.height=VH+'px';flipEl.style.display=rotMode?'block':'none';
  renderer.setSize(VW,VH);camera.aspect=VW/VH;camera.updateProjectionMatrix();}
function gp(t){const x=t.clientX,y=t.clientY;if(!rotMode)return{x,y};return flipped?{x:innerHeight-y,y:x}:{x:y,y:innerWidth-x};}
function doFlip(e){e.preventDefault();e.stopPropagation();flipped=!flipped;layout();}
flipEl.addEventListener('touchstart',doFlip,{passive:false});flipEl.addEventListener('mousedown',doFlip);
addEventListener('resize',()=>setTimeout(layout,60));layout();

reset();requestAnimationFrame(loop);
$('go').addEventListener('click',()=>{try{const de=document.documentElement;const fs=de.requestFullscreen||de.webkitRequestFullscreen;if(fs&&matchMedia('(pointer:coarse)').matches){const pr=fs.call(de);pr&&pr.then&&pr.then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{});}}catch(e){}
  if(!AC)initAudio();else AC.resume&&AC.resume();$('start').style.display='none';st.run=true;last=performance.now();setTimeout(()=>toast(GUIDE[0]+' '+GUIDE[1],6,'Guía'),400);st.talk=2;});
$('again').addEventListener('click',()=>{$('end').style.display='none';reset();st.run=true;last=performance.now();if(AC&&AC.resume)AC.resume();toast(GUIDE[1],4,'Guía');});
}
