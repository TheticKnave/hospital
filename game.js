// Hospital — lógica del juego (Three.js r128, sin build)
{
// El mapa, las salas y los muebles están en mapa.js
const PARTS=[
 {k:'head',n:'Cabeza'},{k:'arm',n:'Brazo izquierdo'},{k:'arm',n:'Brazo derecho'},
 {k:'leg',n:'Pierna izquierda'},{k:'leg',n:'Pierna derecha'}];
const WALK=3.0,RUN=5.4,E_PATROL=2.0,E_CHASE=4.0,E_HUNT=4.3;
// estamina: tiempos en segundos
const STAMINA_MAX_SEG=6; // corriendo sin parar, de llena a vacía
const STAMINA_ESPERA=1; // pausa al dejar de correr, antes de recargar
const STAMINA_RECARGA_CAMINANDO=8,STAMINA_RECARGA_QUIETO=5,STAMINA_RECARGA_REFUGIO=3; // de vacía a llena; refugio = armario o cuarto seguro
const STAMINA_MIN_AGOTADO=.35; // parte de la barra que hay que recuperar para volver a correr si llegó a cero
const STAMINA_RESPIRACION_VOL=1; // volumen de la respiración agitada
// tropiezos al correr: tiempos en segundos
const TROPIEZO_PROB_SEG=.05; // probabilidad de tropezar por cada segundo de carrera
const TROPIEZO_DURACION=2; // sin poder moverse, contando la caída
const TROPIEZO_PROTECCION=4; // sin volver a tropezar después de levantarse
const TROPIEZO_CAIDA=.25,TROPIEZO_SUBIDA=.4; // lo que tarda la cámara en llegar al piso y en volver a subir
const TROPIEZO_ALTURA=.4,TROPIEZO_LADEO=.22,TROPIEZO_INTERF=.7; // altura en el piso (m), inclinación lateral (radianes), duración de la interferencia

const H=MAP.length,W=MAP[0].length,CS=1,WH=3.2,DOORH=2.45,D4=[[1,0],[-1,0],[0,1],[0,-1]];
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
const isDoor=ch=>ch==='+'||ch==='d';
const furn=[];
// celdas ocupadas por muebles: el villano y el perro las rodean
const blocked=new Uint8Array(W*H),free=(x,z)=>!blocked[z*W+x];
const passE=(x,z)=>!'#ASdX'.includes(at(x,z))&&free(x,z);
const passDog=(x,z)=>!'#A'.includes(at(x,z))&&free(x,z);
function canStand(x,z,r){for(const[dx,dz]of[[-r,-r],[r,-r],[-r,r],[r,r]]){const c=cellOf(x+dx,z+dz);if(solidP(at(c.x,c.z)))return false;}
  for(const f of furn)if(Math.abs(x-f.x)<f.hx+r&&Math.abs(z-f.z)<f.hz+r)return false;return true;}
function bfs(sx,sz,tx,tz,pass){
  const s=sz*W+sx,prev=new Int32Array(W*H).fill(-1),q=[s];prev[s]=s;let h=0;
  while(h<q.length){const i=q[h++],x=i%W,z=(i/W)|0;
    if(x===tx&&z===tz){const p=[];let k=i;while(k!==s){p.push({x:k%W,z:(k/W)|0});k=prev[k];}return p.reverse();}
    for(const[dx,dz]of D4){const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=W||nz>=H)continue;const j=nz*W+nx;if(prev[j]!==-1||!pass(nx,nz))continue;prev[j]=i;q.push(j);}}
  return null;}
function los(ax,az,bx,bz){const dx=bx-ax,dz=bz-az,n=Math.ceil(Math.hypot(dx,dz)/0.4);
  for(let i=1;i<n;i++){const c=cellOf(ax+dx*i/n,az+dz*i/n),ch=at(c.x,c.z);if(ch==='#'||ch==='A')return false;}
  for(const f of furn)if(f.alto&&cruza(f,ax,az,dx,dz))return false;return true;}
// ¿el segmento cruza el rectángulo del mueble?
function cruza(f,ax,az,dx,dz){let a=0,b=1;for(const[p,d,c,h]of[[ax,dx,f.x,f.hx],[az,dz,f.z,f.hz]]){
  if(Math.abs(d)<1e-9){if(Math.abs(p-c)>h)return false;continue;}
  const u=(c-h-p)/d,v=(c+h-p)/d;a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v));}return a<=b;}
// línea recta que el villano puede caminar sin atravesar muros ni muebles
function walkable(ax,az,bx,bz){const dx=bx-ax,dz=bz-az,n=Math.ceil(Math.hypot(dx,dz)/.2);
  for(let i=1;i<=n;i++){const c=cellOf(ax+dx*i/n,az+dz*i/n);if(!passE(c.x,c.z))return false;}return true;}
// celda transitable más cercana (el jugador puede estar pegado a un mueble)
function nearFree(x,z,pass){let b=null,bd=1e9;for(let j=z-3;j<=z+3;j++)for(let i=x-3;i<=x+3;i++){const d=(i-x)**2+(j-z)**2;
  if(d<bd&&pass(i,j)&&los(x+.5,z+.5,i+.5,j+.5)){bd=d;b={x:i,z:j};}}return b;}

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
// caras planas agrupadas por material (solo las visibles): v son 4 esquinas, uv en metros
function quads(){const p=[],n=[],u=[],ix=[];return{add(v,nn,uv){const k=p.length/3;v.forEach((q,i)=>{p.push(...q);n.push(...nn);u.push(...uv[i]);});ix.push(k,k+1,k+2,k,k+2,k+3);},
  mesh(mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);const m=new THREE.Mesh(g,mat);scene.add(m);return m;}};}
// cara vertical en la orilla de la celda (x,z), viendo hacia (dx,dz), de y0 a y1
function face(q,x,z,dx,dz,y0,y1){const cx=x+.5+dx*.5,cz=z+.5+dz*.5,rx=dz*.5,rz=-dx*.5,a=dx?z:x,k=1/3;
  q.add([[cx-rx,y0,cz-rz],[cx+rx,y0,cz+rz],[cx+rx,y1,cz+rz],[cx-rx,y1,cz-rz]],[dx,0,dz],[[a*k,y0/WH],[(a+1)*k,y0/WH],[(a+1)*k,y1/WH],[a*k,y1/WH]]);}
// muros (azulejo en baños, cirugía y servicios) y dinteles de las puertas
const qWall=quads(),qTile=quads(),qFrame=quads();
for(let z=0;z<H;z++)for(let x=0;x<W;x++){const ch=grid[z][x];
  for(const[dx,dz]of D4){const c=at(x+dx,z+dz);if(x+dx<0||z+dz<0||x+dx>=W||z+dz>=H||c==='#')continue;const q='bqk'.includes(c)?qTile:qWall;
    if(ch==='#')isDoor(c)?face(qFrame,x,z,dx,dz,0,DOORH):face(q,x,z,dx,dz,0,WH);
    else if(isDoor(ch)&&!isDoor(c))face(q,x,z,dx,dz,DOORH,WH);}
  if(isDoor(ch))qFrame.add([[x,DOORH,z],[x+1,DOORH,z],[x+1,DOORH,z+1],[x,DOORH,z+1]],[0,-1,0],[[0,0],[1,0],[1,1],[0,1]]);}
qWall.mesh(new THREE.MeshPhongMaterial({map:wallTex,shininess:4}));
qTile.mesh(new THREE.MeshPhongMaterial({color:0xb9cfc8,map:t8,shininess:25}));
qFrame.mesh(new THREE.MeshPhongMaterial({color:0x4a5450,shininess:15}));
// pisos
const FLOOR={'.':[0x7a7d74,t4],l:[0x8a8474,t4],h:[0x7d8478,t4],o:[0x6e5a45,t4],u:[0x9aa8a4,t4],q:[0x9cc4b4,t8],k:[0xa8a596,t8],S:[0x5c6878,t4],b:[0xe2e6e3,t8],c:[0x6a5238,t4]};
FLOOR['+']=FLOOR.X=FLOOR['.'];FLOOR.d=FLOOR.S;FLOOR.A=FLOOR.o;
const qFloor={};for(let z=0;z<H;z++)for(let x=0;x<W;x++){const ch=grid[z][x];if(ch==='#')continue;const k=1/3;
  (qFloor[ch]=qFloor[ch]||quads()).add([[x,0,z+1],[x+1,0,z+1],[x+1,0,z],[x,0,z]],[0,1,0],[[x*k,-(z+1)*k],[(x+1)*k,-(z+1)*k],[(x+1)*k,-z*k],[x*k,-z*k]]);}
for(const k in qFloor)qFloor[k].mesh(new THREE.MeshPhongMaterial({color:FLOOR[k][0],map:FLOOR[k][1],shininess:12}));
// letreros: cada puerta anuncia la sala que está del otro lado
const signMats={};
function signMat(txt){if(signMats[txt])return signMats[txt];const c=document.createElement('canvas');c.width=512;c.height=80;const g=c.getContext('2d');
  g.fillStyle='#1d4a48';g.fillRect(0,0,512,80);g.strokeStyle='#cfe0d8';g.lineWidth=4;g.strokeRect(5,5,502,70);
  g.fillStyle='#eef4ee';g.textAlign='center';g.textBaseline='middle';let f=46;do g.font=`700 ${f}px Arial,sans-serif`;while(g.measureText(txt).width>480&&--f>20);g.fillText(txt,256,42);
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return signMats[txt]=new THREE.MeshPhongMaterial({map:t,emissive:0x5a5a5a,emissiveMap:t});}
const roomAt=(x,z)=>ROOMS.find(r=>x>=r[1]&&z>=r[2]&&x<=r[3]&&z<=r[4]);
for(let z=0;z<H;z++)for(let x=0;x<W;x++){if(!isDoor(grid[z][x]))continue;
  for(const[ax,az]of[[1,0],[0,1]]){ // ax,az: sentido a lo largo de la puerta
    if(isDoor(at(x-ax,z-az)))continue;let n=1;while(isDoor(at(x+ax*n,z+az*n)))n++;
    if(at(x-ax,z-az)!=='#'||at(x+ax*n,z+az*n)!=='#')continue;
    for(const s of[-1,1]){const nx=az*s,nz=ax*s,to=roomAt(x-nx,z-nz);if(!to||(at(x-nx,z-nz)==='.'&&at(x+nx,z+nz)!=='.'))continue;
      const w=Math.min(1.9,n===1?1.3:1.9),m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*80/512*1.25),signMat(to[0]));
      m.position.set(x+.5+ax*(n-1)/2+nx*.52,DOORH+.28,z+.5+az*(n-1)/2+nz*.52);m.rotation.y=Math.atan2(nx,nz);scene.add(m);}}}
const ceil=new THREE.Mesh(new THREE.PlaneGeometry(W*CS,H*CS),new THREE.MeshPhongMaterial({color:0x2c2c29}));ceil.rotation.x=Math.PI/2;ceil.position.set(W*CS/2,WH,H*CS/2);scene.add(ceil);
// armarios
const wardrobes=[];const wMat=new THREE.MeshPhongMaterial({color:0x4d3a29,shininess:20}),wLine=new THREE.MeshBasicMaterial({color:0x111111});
for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(grid[z][x]==='A'){const p=cc(x,z);const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.BoxGeometry(CS*.8,2.5,CS*.8),wMat);b.position.y=1.25;g.add(b);
  for(const r of[0,Math.PI/2]){const l=new THREE.Mesh(new THREE.BoxGeometry(0.04,2.3,CS*.81),wLine);l.position.y=1.2;l.rotation.y=r;g.add(l);}
  g.position.set(p.x,0,p.z);scene.add(g);wardrobes.push({x:p.x,z:p.z,cx:x,cz:z});}
// luces
const safeC=cc(5,5);const safeL=new THREE.PointLight(0xffd29a,1.1,11,1.2);safeL.position.set(safeC.x,WH-.3,safeC.z);scene.add(safeL);
const flick=[[33,44],[62,12]].map(([x,z])=>{const p=cc(x,z),l=new THREE.PointLight(0xcfe8d8,.7,9,1.3);l.position.set(p.x,WH-.2,p.z);scene.add(l);return l;});
const exP=cc(spec.X.x,spec.X.z);const exitL=new THREE.PointLight(0xff2a1a,.9,7,1.2);exitL.position.set(exP.x-1,2.6,exP.z);scene.add(exitL);
// la salida mide 2 celdas: se centra entre ellas
const exitDoor=new THREE.Mesh(new THREE.BoxGeometry(0.2,WH,2),new THREE.MeshPhongMaterial({color:0x5a1a14}));exitDoor.position.set(exP.x+.35,WH/2,exP.z-.5);scene.add(exitDoor);
const sign=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.35,1.1),new THREE.MeshBasicMaterial({color:0xaa1a10}));sign.position.set(exP.x-.2,2.85,exP.z-.5);scene.add(sign);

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
Object.assign(M,{green:new THREE.MeshPhongMaterial({color:0x3f6f62,shininess:6}),screen:new THREE.MeshBasicMaterial({color:0x1f4a3c}),glass:new THREE.MeshPhongMaterial({color:0x2a3a44,shininess:90}),
 lamp:new THREE.MeshPhongMaterial({color:0xd8dcd8,emissive:0x222222,shininess:60})});
// todas las cajas de un mismo material se dibujan juntas (InstancedMesh) para que el celular no sufra
const boxes=new Map();
function bx(g,m,w,h,d,x,y,z){const c=Math.cos(g.r),s=Math.sin(g.r);if(!boxes.has(m))boxes.set(m,[]);boxes.get(m).push([g.x+x*c+z*s,y,g.z-x*s+z*c,w,h,d,g.r]);}
const patas=(g,m,w,d,h,t=.05)=>{for(const sx of[-1,1])for(const sz of[-1,1])bx(g,m,t,h,t,sx*(w/2-t),h/2,sz*(d/2-t));};
const BUILD={
 cama(g,s){bx(g,M.metal,s.w,.08,s.d,0,.38,0);for(const sx of[-1,1])for(const sz of[-1,1])bx(g,M.metal,.05,.38,.05,sx*(s.w/2-.04),.19,sz*(s.d/2-.04));
   bx(g,M.metal,s.w,.5,.05,0,.65,-s.d/2+.03);bx(g,M.sheet,s.w-.06,.14,s.d-.12,0,.49,.02);bx(g,M.sheet,s.w-.3,.1,.3,0,.61,-s.d/2+.3);},
 buro(g,s){bx(g,M.wood,s.w,.65,s.d,0,.325,0);bx(g,M.dark,s.w-.1,.02,.01,0,.42,s.d/2+.005);bx(g,M.dark,.12,.03,.02,0,.52,s.d/2+.01);},
 excusado(g,s){bx(g,M.white,.36,.4,.42,0,.2,.05);bx(g,M.white,.42,.06,.5,0,.43,.05);bx(g,M.white,.44,.38,.16,0,.62,-s.d/2+.08);},
 lavabo(g,s){bx(g,M.white,.14,.75,.14,0,.375,-.05);bx(g,M.white,s.w,.16,s.d,0,.82,0);bx(g,M.metal,.04,.18,.04,0,.98,-s.d/2+.06);},
 estante(g,s){for(const sx of[-1,1])bx(g,M.metal,.04,1.8,s.d,sx*(s.w/2-.02),.9,0);for(const y of[.1,.6,1.1,1.6])bx(g,M.metal,s.w,.03,s.d,0,y,0);
   bx(g,M.card,.4,.3,.35,-.35,.77,0);bx(g,M.card,.3,.25,.3,.3,1.25,.02);},
 cajas(g,s){bx(g,M.card,s.w,.4,s.d,0,.2,0);bx(g,M.card,s.w*.75,.32,s.d*.8,.05,.56,-.02);},
 escritorio(g,s){bx(g,M.wood,s.w,.05,s.d,0,.75,0);for(const sx of[-1,1])bx(g,M.wood,.35,.73,s.d-.08,sx*(s.w/2-.2),.365,0);bx(g,M.dark,.5,.34,.05,0,1.02,-.15);bx(g,M.dark,.08,.12,.08,0,.82,-.15);},
 archivero(g,s){bx(g,M.metal,s.w,1.35,s.d,0,.675,0);for(let i=0;i<4;i++){bx(g,M.dark,s.w-.06,.015,.01,0,.33*i+.05,s.d/2);bx(g,M.dark,.16,.03,.03,0,.33*i+.24,s.d/2);}},
 mostrador(g,s){bx(g,M.green,s.w,1,s.d-.1,0,.5,0);bx(g,M.wood,s.w,.06,s.d,0,1.03,0);for(const x of[-1,1]){bx(g,M.dark,.5,.34,.05,x,1.3,0);bx(g,M.dark,.08,.12,.08,x,1.1,0);}},
 sillas(g,s){bx(g,M.metal,s.w,.05,.08,0,.36,0);for(const x of[-1,1])bx(g,M.metal,.06,.36,.5,x,.18,0);for(let i=0;i<4;i++){const x=-.9+i*.6;bx(g,M.green,.52,.05,.46,x,.42,.04);bx(g,M.green,.52,.45,.05,x,.7,-.22);}},
 banca(g,s){bx(g,M.wood,s.w,.06,.42,0,.45,.05);bx(g,M.wood,s.w,.4,.05,0,.75,-.22);for(const x of[-1,1])bx(g,M.wood,.07,.45,.5,x,.225,0);},
 altar(g,s){bx(g,M.wood,s.w-.2,.9,s.d-.2,0,.45,0);bx(g,M.sheet,s.w,.06,s.d,0,.93,0);},
 mesa(g,s){bx(g,M.wood,s.w,.05,.7,0,.74,0);patas(g,M.metal,s.w-.1,.6,.72);for(const z of[-1,1])bx(g,M.metal,s.w-.2,.05,.2,0,.42,z*.4);},
 mesajuntas(g,s){bx(g,M.wood,s.w,.07,s.d,0,.75,0);for(const x of[-1,1])bx(g,M.dark,.3,.72,.6,x,.36,0);},
 mesalab(g,s){bx(g,M.white,s.w-.1,.86,s.d-.1,0,.43,0);bx(g,M.dark,s.w,.05,s.d,0,.89,0);for(const x of[-1.4,-.2,1]){bx(g,M.metal,.22,.08,.28,x,.95,.1);bx(g,M.metal,.1,.35,.1,x,1.15,.05);}bx(g,M.metal,s.w-.6,.04,.25,0,1.45,-.25);for(const x of[-1.6,1.6])bx(g,M.metal,.05,.55,.05,x,1.18,-.25);},
 mampara(g,s){bx(g,M.green,s.w,1.8,s.d,0,1.05,0);},
 cortina(g,s){bx(g,M.sheet,s.w,1.85,.04,0,1.2,0);for(let i=0;i<9;i++)bx(g,M.sheet,.06,1.85,s.d,-s.w/2+.1+i*.3,1.2,0);bx(g,M.metal,s.w,.04,.04,0,2.15,0);},
 monitor(g,s){bx(g,M.metal,.45,.05,.45,0,.08,0);bx(g,M.metal,.05,1.2,.05,0,.65,0);bx(g,M.white,.4,.32,.18,0,1.35,0);bx(g,M.screen,.32,.22,.01,0,1.36,.095);},
 mesaq(g,s){bx(g,M.metal,.5,.12,.8,0,.06,0);bx(g,M.metal,.25,.7,.35,0,.45,0);bx(g,M.green,s.w-.2,.12,s.d,0,.86,0);for(const x of[-1,1])bx(g,M.metal,.05,.05,s.d-.2,x*.36,.84,0);
   bx(g,M.metal,.06,.75,.06,0,2.83,0);bx(g,M.metal,1.1,.05,.05,0,2.45,0);for(const x of[-.55,.55]){bx(g,M.metal,.6,.1,.6,x,2.4,0);bx(g,M.lamp,.48,.04,.48,x,2.33,0);}},
 mesaacero(g,s){bx(g,M.metal,s.w,.06,s.d,0,.85,0);bx(g,M.metal,.3,.82,.8,0,.41,0);for(const x of[-1,1])bx(g,M.metal,.04,.08,s.d,x*(s.w/2-.02),.92,0);},
 rayosx(g,s){bx(g,M.white,.5,.6,1.3,.15,.3,0);bx(g,M.dark,.8,.08,s.d,.15,.72,0);bx(g,M.metal,.14,2.9,.14,-.56,1.45,0);bx(g,M.metal,.8,.1,.1,-.2,1.95,0);bx(g,M.white,.38,.3,.38,.15,1.85,0);bx(g,M.dark,.24,.12,.24,.15,1.64,0);},
 tomografo(g,s){for(const x of[-1,1])bx(g,M.white,.65,2.1,.8,x*.775,1.05,-.9);bx(g,M.white,.9,.6,.8,0,1.8,-.9);bx(g,M.white,.9,.6,.8,0,.3,-.9);bx(g,M.dark,.55,.08,2.6,0,.9,.05);bx(g,M.white,.45,.85,1.3,0,.43,.6);},
 lavadora(g,s){bx(g,M.white,s.w-.04,1.15,s.d,0,.575,0);bx(g,M.metal,.56,.56,.03,0,.55,s.d/2);bx(g,M.dark,.42,.42,.03,0,.55,s.d/2+.01);bx(g,M.dark,s.w-.15,.1,.01,0,1.03,s.d/2);},
 estufa(g,s){bx(g,M.metal,s.w,.88,s.d,0,.44,0);for(const x of[-.4,.4])for(const z of[-.17,.17])bx(g,M.dark,.26,.03,.26,x,.9,z);bx(g,M.dark,.9,.4,.02,0,.45,s.d/2);bx(g,M.metal,s.w,.35,.6,0,2,-.05);},
 gavetas(g,s){bx(g,M.metal,s.w,2,s.d,0,1,0);for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=-1.12+i*.75,y=.36+j*.63;bx(g,M.white,.66,.55,.03,x,y,s.d/2);bx(g,M.dark,.2,.04,.05,x,y,s.d/2+.02);}},
 entrada(g,s){bx(g,M.metal,s.w,.12,s.d,0,2.45,0);for(let i=0;i<4;i++){bx(g,M.glass,.9,2.3,.05,-1.5+i,1.2,0);bx(g,M.metal,.06,2.4,.12,-1.97+i,1.2,0);}bx(g,M.metal,.06,2.4,.12,1.97,1.2,0);for(const y of[.9,1.5])bx(g,M.wood,s.w,.2,.05,0,y,.06);}};
const ROT={t:0,b:Math.PI,l:Math.PI/2,r:-Math.PI/2};
for(const[type,cx,cz,side,ok=1]of FL){const s=FURN[type];let x=cx*CS+CS/2,z=cz*CS+CS/2;
  if(side==='t')z=cz*CS+s.d/2+.05;if(side==='b')z=(cz+1)*CS-s.d/2-.05;if(side==='l')x=cx*CS+s.d/2+.05;if(side==='r')x=(cx+1)*CS-s.d/2-.05;
  const tb=side==='t'||side==='b';BUILD[type]({x,z,r:ROT[side]},s);
  furn.push({type,n:s.n,x,z,hx:tb?s.w/2:s.d/2,hz:tb?s.d/2:s.w/2,alto:s.alto,busca:!!(s.n&&ok),searched:false,part:null});}
boxes.forEach((l,m)=>{const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),m,l.length);im.frustumCulled=false;
  l.forEach(([x,y,z,w,h,d,r],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=r;dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);});scene.add(im);});
const lugares=furn.filter(f=>f.busca); // muebles donde puede haber una parte
for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(furn.some(f=>Math.abs(x+.5-f.x)<f.hx+.32&&Math.abs(z+.5-f.z)<f.hz+.32))blocked[z*W+x]=1;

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
// cara de cerca (provisional): solo se ve en el susto al atraparte
const cara=new THREE.Group(),boca=new THREE.Group();cara.visible=false;enemy.add(cara);
{const ojo=new THREE.MeshPhongMaterial({color:0xcfc8b0,emissive:0x6a6452,shininess:60}),diente=new THREE.MeshPhongMaterial({color:0xb8ad8a,emissive:0x38331f}),negro=new THREE.MeshBasicMaterial({color:0x000000});
 for(const[x,r]of[[-.125,.105],[.125,.08]]){const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),ojo);o.position.set(x,2.6,.325-r);cara.add(o);}
 boca.position.set(0,2.4,.22);cara.add(boca);
 const hueco=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),negro);hueco.scale.set(.23,.1,.1);boca.add(hueco);
 for(let i=0;i<8;i++)for(const s of[1,-1]){const u=(i-3.5)/4,l=.05+.02*((i*3+(s>0?0:1))%3),d=new THREE.Mesh(new THREE.ConeGeometry(.024,l,6),diente);
   d.position.set(u*.21,s*(.095*Math.sqrt(1-u*u)-l*.35),.1*Math.sqrt(1-u*u*.8));if(s>0)d.rotation.x=Math.PI;d.rotation.z=((i*7)%5-2)*.07;boca.add(d);}}

// perro revivido (silueta provisional)
const dog=new THREE.Group();const db=new THREE.Mesh(new THREE.BoxGeometry(.4,.38,.85),beige);db.position.y=.45;dog.add(db);
const dh=partMesh('head');dh.position.set(0,.8,.45);dh.scale.setScalar(.8);dog.add(dh);
for(const[sx,sz]of[[-.15,-.3],[.15,-.3],[-.15,.3],[.15,.3]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.3,6),beige);l.position.set(sx,.15,sz);dog.add(l);}
dog.visible=false;scene.add(dog);

/* ---------- ESTADO ---------- */
const P0=cc(spec.P.x,spec.P.z),E0=cc(spec.E.x,spec.E.z);
const enemyCells=[];for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(passE(x,z))enemyCells.push({x,z});
let st,pl,en,dg;
function reset(){
  exitOpen=false;
  st={run:false,stam:1,stamEsp:0,agotado:false,resp:0,caida:null,prot:0,susto:null,lives:3,placed:false,revived:false,hidden:false,hw:null,prev:null,inv:0,over:false,t:0,talk:0,hb:0,step:0,screechCd:0,toastT:0,drip:2,far:rnd(AMB_MIN,AMB_MAX)};
  pl={x:P0.x,z:P0.z,yaw:Math.PI,pitch:0,bob:0};
  en={x:E0.x,z:E0.z,dir:0,state:'patrol',path:[],rep:0,lastSeen:-99,lk:null,linger:0,far:false,walk:0,voz:0,vozK:null,grito:-99};
  dg={x:R.x,z:R.z,path:null,dir:0};setRun(false);updStamHud(false);
  furn.forEach(f=>{f.searched=false;f.part=null;});
  const pool=[...lugares].sort(()=>Math.random()-.5);
  parts.forEach((p,i)=>{p.got=false;p.f=pool[i];pool[i].part=p;p.m.visible=false;p.m.rotation.set(0,0,0);});
  finSusto();dog.visible=false;enemy.visible=true;exitL.color.set(0xff2a1a);sign.material.color.set(0xaa1a10);exitDoor.visible=true;
  document.getElementById('hidev').style.display='none';
  updHud();
}

/* ---------- AUDIO ---------- */
let AC=null,master,noiseBuf;
function initAudio(){try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.8;master.connect(AC.destination);
  noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const o=AC.createOscillator();o.frequency.value=41;const g=AC.createGain();g.gain.value=.05;o.connect(g);g.connect(master);o.start();
  const n=AC.createBufferSource();n.buffer=noiseBuf;n.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=260;const ng=AC.createGain();ng.gain.value=.05;n.connect(f);f.connect(ng);ng.connect(master);n.start();
  initAmb();initVoz();respG=AC.createGain();respG.gain.value=0;respG.connect(master);
}catch(e){AC=null;}}
function env(node,vol,a,d,t0,out=master){const g=AC.createGain();const t=t0??AC.currentTime;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);node.connect(g);g.connect(out);return t;}
function tone(type,f1,f2,vol,a,d,delay=0,out=master){if(!AC)return;const o=AC.createOscillator();o.type=type;const t=AC.currentTime+delay;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+a+d);env(o,vol,a,d,t,out);o.start(t);o.stop(t+a+d+.05);}
function noise(vol,a,d,freq,q=1,type='bandpass',delay=0,out=master){if(!AC)return;const n=AC.createBufferSource();n.buffer=noiseBuf;const f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;n.connect(f);const t=env(f,vol,a,d,AC.currentTime+delay,out);n.start(t);n.stop(t+a+d+.05);}
const sfx={
  beat(v){tone('sine',62,45,v,.01,.16);tone('sine',58,42,v*.7,.01,.14,.2);},
  chime(){tone('triangle',660,660,.15,.01,.3);tone('triangle',990,990,.12,.01,.4,.12);},
  scream(){noise(.6,.01,.9,900,.7);tone('sawtooth',220,90,.3,.01,.9);},
  // grito al atraparte: dura lo mismo que el susto, con la estática de la cámara encima
  grito(){tone('sawtooth',520,1250,.3,.04,.4);tone('sawtooth',1250,240,.34,.25,1.15,.12);tone('square',930,190,.12,.2,1.15,.14);
    noise(.55,.02,1.35,1900,1.4);noise(.3,.01,1.4,700,.8);for(let i=0;i<7;i++)noise(.22,.004,rnd(.04,.12),rnd(2500,5000),.7,'bandpass',i*.2+rnd(0,.1));},
  // golpe contra el piso y quejido corto; t es la espera hasta que la cámara toca el piso
  caida(t){if(!AC)return;tone('sine',170,55,.6,.004,.22,t);noise(.6,.003,.15,480,.8,'lowpass',t);noise(.2,.003,.07,1700,1,'bandpass',t);noise(.12,.03,.25,900,.8,'bandpass',t+.1);
    const t0=AC.currentTime+t+.12,o=AC.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(175,t0);o.frequency.linearRampToValueAtTime(215,t0+.08);o.frequency.exponentialRampToValueAtTime(115,t0+.42);
    for(const[f,q,v]of[[620,4,.5],[1150,6,.25]]){const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;o.connect(b);env(b,v,.05,.35,t0);}
    o.start(t0);o.stop(t0+.45);noise(.1,.05,.3,1500,1.2,'bandpass',t+.14);},
  step(){noise(.05,.005,.08,500,1.5);},
  estep(v){tone('triangle',120,52,v*.7,.006,.17);noise(v,.004,.13,420,.8,'lowpass');noise(v*.3,.004,.05,1400,1.2);}, // paso pesado del villano
  door(){tone('sine',180,120,.15,.02,.25);noise(.12,.01,.2,400,2);},
  rummage(){noise(.14,.01,.12,1200,1.2);noise(.1,.01,.14,700,1.5);},
  ritual(){tone('sine',110,220,.2,.4,1.6);tone('sine',165,330,.15,.4,1.6,.2);}};

/* ---------- SONIDO AMBIENTAL ---------- */
const AMB_MIN=10,AMB_MAX=40; // segundos entre crujidos y golpes lejanos
const HUM_VOL=.035,DRIP_VOL=.16,FAR_VOL=2; // volumen de lámparas, goteo y ruidos lejanos
const rnd=(a,b)=>a+Math.random()*(b-a);
let humG,echo;
function initAmb(){
  // eco de pasillo vacío: ruido que se apaga en 2.2 s
  const len=AC.sampleRate*2.2|0,ir=AC.createBuffer(2,len,AC.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);}
  echo=AC.createConvolver();echo.buffer=ir;echo.connect(master);
  // zumbido de lámparas: 120 Hz y sus armónicos, que sí se oyen en la bocina del celular
  humG=AC.createGain();humG.gain.value=0;humG.connect(master);
  const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=480;f.Q.value=.6;f.connect(humG);
  for(const[type,fr,v]of[['sawtooth',120,.6],['sawtooth',120.7,.4],['square',240.3,.25]]){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=fr;g.gain.value=v;o.connect(g);g.connect(f);o.start();}
}
// salida con dirección (-1 izquierda, 1 derecha): una parte directa y otra con eco
function lugarSon(pan,dry,wet){const i=AC.createGain(),a=AC.createGain(),b=AC.createGain();a.gain.value=dry;b.gain.value=wet;
  let o=i;if(AC.createStereoPanner){o=AC.createStereoPanner();o.pan.value=pan;i.connect(o);}
  o.connect(a);a.connect(master);o.connect(b);b.connect(echo);return i;}
const amb={
  drip(v,pan){const o=lugarSon(pan,.8,.35),f=rnd(850,1300);tone('sine',f,f*1.7,v,.003,.07,0,o);tone('sine',f*.6,f*.9,v*.4,.003,.05,.09,o);},
  creak(v,pan){const o=lugarSon(pan,.25,.5),t=AC.currentTime,d=rnd(.8,1.7),s=AC.createOscillator(),f=AC.createBiquadFilter();
    s.type='sawtooth';s.frequency.setValueAtTime(rnd(28,45),t);for(let i=1;i<=6;i++)s.frequency.linearRampToValueAtTime(rnd(30,95),t+d*i/6);
    f.type='bandpass';f.Q.value=7;f.frequency.setValueAtTime(rnd(450,700),t);f.frequency.linearRampToValueAtTime(rnd(700,1200),t+d);
    s.connect(f);env(f,v*2,d*.4,d*.6,t,o);s.start(t);s.stop(t+d+.05);},
  // golpes sueltos y con mucho eco, para no confundirlos con los pasos del villano
  thud(v,pan){const o=lugarSon(pan,.12,.6),n=1+(Math.random()*3|0);let t=0;
    for(let i=0;i<n;i++){const k=v*rnd(.6,1);tone('sine',rnd(130,170),55,k,.006,.3,t,o);noise(k*.8,.004,.16,380,.8,'lowpass',t,o);tone('triangle',rnd(300,420),260,k*.15,.004,.4,t,o);t+=rnd(.35,1.1);}}};
const lavabos=furn.filter(f=>f.type==='lavabo');
function near(list){let b=null,bd=1e9;for(const o of list){const d=Math.hypot(o.x-pl.x,o.z-pl.z);if(d<bd){bd=d;b=o;}}return{o:b,d:bd};}
function updAmb(dt){if(!AC)return;
  // más fuerte junto a las lámparas que parpadean
  const l=near(flick.map(f=>f.position)).d;humG.gain.setTargetAtTime(HUM_VOL*(1+1.5*Math.max(0,1-l/10)),AC.currentTime,.3);
  // gotea el lavabo más cercano; de lejos queda apenas un eco
  st.drip-=dt;if(st.drip<=0){st.drip=rnd(1.6,5);const{o,d}=near(lavabos),k=Math.max(0,1-d/14);
    const pan=d<.1?0:((o.x-pl.x)*Math.cos(pl.yaw)-(o.z-pl.z)*Math.sin(pl.yaw))/d;amb.drip(DRIP_VOL*(.2+.8*k*k),pan*.8);}
  st.far-=dt;if(st.far<=0){st.far=rnd(AMB_MIN,AMB_MAX);amb[Math.random()<.5?'creak':'thud'](FAR_VOL*rnd(.6,1),rnd(-.9,.9));}}
function hushAmb(){if(!AC)return;humG.gain.setTargetAtTime(0,AC.currentTime,.4);hushVoz();respG.gain.setTargetAtTime(0,AC.currentTime,.08);}

/* ---------- VOZ DEL VILLANO ---------- */
// por estado: v volumen al tenerlo encima, r metros a los que deja de oírse, c segundos entre un sonido y otro, i espera al entrar al estado
const VOZ={
  breath:{v:2.4,r:22,c:[3.1,3.9],i:.6},
  growl:{v:1.1,r:28,c:[2.6,4.2],i:.15},
  screech:{v:3,r:45,c:[4,7],i:0}};
const VOZ_DE={patrol:'breath',search:'growl',linger:'growl',chase:'screech'},GRITO_MIN=3; // segundos mínimos entre gritos
let vozPan=null;
function initVoz(){let o=master;if(AC.createStereoPanner){vozPan=AC.createStereoPanner();vozPan.connect(master);o=vozPan;}
  for(const k in VOZ){const g=VOZ[k].g=AC.createGain();g.gain.value=0;g.connect(o);}}
const voz={
  breath(o){noise(.3,.55,.4,1150,1.6,'bandpass',0,o);noise(.5,.3,1.2,520,1.3,'bandpass',1.05,o);tone('sawtooth',78,52,.05,.3,1.1,1.05,o);},
  // tono grave que vibra, filtrado para que se oiga también en la bocina del celular
  growl(o){const t=AC.currentTime,d=rnd(1.2,1.8),s=AC.createOscillator(),l=AC.createOscillator(),lg=AC.createGain(),am=AC.createGain(),f=AC.createBiquadFilter();
    s.type='sawtooth';s.frequency.setValueAtTime(rnd(75,90),t);s.frequency.linearRampToValueAtTime(rnd(95,115),t+d*.4);s.frequency.linearRampToValueAtTime(55,t+d);
    l.frequency.value=rnd(22,30);lg.gain.value=.45;am.gain.value=.55;l.connect(lg);lg.connect(am.gain);
    f.type='bandpass';f.frequency.value=420;f.Q.value=1.1;s.connect(am);am.connect(f);env(f,.8,d*.35,d*.65,t,o);
    s.start(t);l.start(t);s.stop(t+d+.05);l.stop(t+d+.05);noise(.2,d*.35,d*.6,650,1.2,'bandpass',0,o);},
  screech(o){tone('sawtooth',1150,330,.22,.03,.75,0,o);tone('square',900,260,.08,.03,.7,0,o);noise(.25,.02,.7,1800,3,'bandpass',0,o);}};
function hushVoz(){for(const k in VOZ)VOZ[k].g.gain.setTargetAtTime(0,AC.currentTime,.12);}
function updVoz(dt){if(!AC)return;if(st.gone){hushVoz();return;}
  const k=VOZ_DE[en.state],V=VOZ[k],now=AC.currentTime,nuevo=k!==en.vozK;
  // se oye desde donde está la cámara: dentro del armario si está escondido
  const L=st.hidden?st.hw:pl,dx=en.x-L.x,dz=en.z-L.z,d=Math.hypot(dx,dz),c=Math.max(0,1-d/V.r);
  // volumen y lado se actualizan en cada cuadro, así que cambian aunque el sonido ya haya empezado
  for(const q in VOZ)VOZ[q].g.gain.setTargetAtTime(q===k?V.v*c*c:0,now,q!==k?.12:nuevo?.005:.06);
  if(vozPan)vozPan.pan.setTargetAtTime((dx*Math.cos(pl.yaw)-dz*Math.sin(pl.yaw))/Math.max(d,1.5)*.9,now,nuevo?.005:.06);
  if(nuevo){en.vozK=k;en.voz=k==='screech'?Math.max(0,GRITO_MIN-(st.t-en.grito)):V.i;}
  else en.voz-=dt;
  if(en.voz<=0){en.voz=rnd(...V.c);if(k==='screech')en.grito=st.t;if(c>0)voz[k](V.g);}}
/* ---------- RESPIRACIÓN DEL JUGADOR ---------- */
// jadeo rápido, agudo y al centro, para no confundirlo con la respiración lenta y grave del villano
let respG;
function updResp(dt){if(!AC)return;respG.gain.setTargetAtTime(st.agotado?STAMINA_RESPIRACION_VOL:0,AC.currentTime,st.agotado?.02:.25);
  if(!st.agotado){st.resp=0;return;}
  st.resp-=dt;if(st.resp<=0){st.resp=rnd(.72,.86);noise(.2,.14,.14,2300,1.5,'bandpass',0,respG);noise(.32,.08,.3,1350,1.3,'bandpass',.34,respG);}}
// al salir de la app o cambiar de pestaña se calla todo
document.addEventListener('visibilitychange',()=>{if(!AC)return;const p=document.hidden?AC.suspend():AC.resume();p&&p.catch&&p.catch(()=>{});});

/* ---------- HUD ---------- */
const $=i=>document.getElementById(i);
function updHud(){
  $('lives').textContent='VIDAS '+'■'.repeat(st.lives)+'□'.repeat(3-st.lives);
  const n=parts.filter(p=>p.got).length;
  $('objt').textContent=st.revived?'Sigue al perro hasta la salida':n<5?`Encuentra las partes: ${n}/5`:'Vuelve al cuarto seguro y colócalas en el símbolo';
  $('parts').innerHTML=st.revived?'':parts.map(p=>`<div class="${p.got?'ok':''}">${p.got?'✓':'·'} ${p.n}</div>`).join('');
}
function toast(msg,secs=2.6,who){const t=$('toast');t.innerHTML=(who?`<b>${who}:</b> `:'')+msg;t.style.opacity=1;st.toastT=secs;}
const GUIDE=["Aquí estás a salvo. Él no puede entrar a este cuarto.","Busca las 5 partes del perro: la cabeza, los dos brazos y las dos piernas. Revisa camas, baños, escritorios, archiveros, estantes y cajas.","Si escuchas el graznido, corre. Si te escondes en un armario, quédate quieto hasta que se vaya.","Cuando tengas las 5, colócalas en el símbolo del piso."];

/* ---------- ESTAMINA ---------- */
function updStam(dt,corre,mueve){
  if(corre){st.stam-=dt/STAMINA_MAX_SEG;st.stamEsp=STAMINA_ESPERA;
    // al agotarse se apaga el botón y se suelta Shift: hay que volver a pulsar para correr
    if(st.stam<=0){st.stam=0;st.agotado=true;setRun(false);keys.ShiftLeft=keys.ShiftRight=false;}}
  else if(st.stamEsp>0)st.stamEsp-=dt;
  else{st.stam=Math.min(1,st.stam+dt/(st.hidden||inSafe()?STAMINA_RECARGA_REFUGIO:mueve?STAMINA_RECARGA_CAMINANDO:STAMINA_RECARGA_QUIETO));
    if(st.agotado&&st.stam>=STAMINA_MIN_AGOTADO)st.agotado=false;}
  updStamHud(corre);}
function updStamHud(corre){const b=$('stam');b.classList.toggle('on',corre||st.stam<1);b.classList.toggle('bad',st.agotado);
  $('stamf').style.transform=`scaleX(${st.stam})`;$('run').classList.toggle('off',!puedeCorrer());}

/* ---------- TROPIEZOS ---------- */
const enPiso=()=>!!st.caida&&st.caida.t<TROPIEZO_DURACION,puedeCorrer=()=>!st.agotado&&!enPiso();
const interf=()=>!!st.caida&&st.caida.t<TROPIEZO_INTERF;
function tropezar(){st.caida={t:0,lado:Math.random()<.5?-1:1};sfx.caida(TROPIEZO_CAIDA);
  // igual que al agotarse: hay que volver a pulsar para correr
  setRun(false);keys.ShiftLeft=keys.ShiftRight=false;}
function updTropiezo(dt,corre){
  if(st.caida){st.caida.t+=dt;if(st.caida.t>=TROPIEZO_DURACION+TROPIEZO_SUBIDA){st.caida=null;st.prot=TROPIEZO_PROTECCION;}}
  else if(st.prot>0)st.prot-=dt;
  // por cuadro según dt, para que dé lo mismo a cualquier cantidad de cuadros por segundo
  else if(corre&&!inSafe()&&Math.random()<1-Math.pow(1-TROPIEZO_PROB_SEG,dt))tropezar();
  const q=calma?.15:1,on=interf();
  $('grain').style.opacity=on?.4:'';canvas.style.transform=on&&Math.random()<.4*q?`translate(${(Math.random()-.5)*5}%,${(Math.random()-.5)*3}%)`:'';}
// baja la cámara, la ladea y la sacude al tocar el piso
function camCaida(){const{t,lado}=st.caida,k=Math.min(1,t/TROPIEZO_CAIDA),u=Math.max(0,Math.min(1,(t-TROPIEZO_DURACION)/TROPIEZO_SUBIDA));
  const e=k*k*(1-u*u*(3-2*u)),g=t<TROPIEZO_CAIDA?.3:Math.max(0,1-(t-TROPIEZO_CAIDA)/.45),j=v=>(Math.random()-.5)*v*g*(calma?.15:1);
  camera.position.y+=(TROPIEZO_ALTURA-camera.position.y)*e+j(.06);
  camera.rotation.x+=j(.09);camera.rotation.y+=j(.07);camera.rotation.z+=lado*TROPIEZO_LADEO*e+j(.08);}

/* ---------- INTERACCIÓN ---------- */
const d2=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
function inSafe(x=pl.x,z=pl.z){const c=cellOf(x,z),ch=at(c.x,c.z);return ch==='S'||ch==='d';}
function action(){
  if(st.susto||enPiso())return null;
  if(st.hidden)return{l:'SALIR',f:unhide};
  const all=parts.every(p=>p.got);
  if(!all){let bf=null,bd=.85;for(const f of lugares){if(f.searched)continue;const d=Math.hypot(Math.max(Math.abs(pl.x-f.x)-f.hx,0),Math.max(Math.abs(pl.z-f.z)-f.hz,0));if(d<bd){bd=d;bf=f;}}
    if(bf)return{l:'REVISAR',f:()=>search(bf)};}
  if(all&&!st.placed&&d2(pl.x,pl.z,R.x,R.z)<1.9)return{l:'COLOCAR',f:place};
  if(d2(pl.x,pl.z,G.x,G.z)<1.9)return{l:'HABLAR',f:talk};
  let best=null,bd=1.5;for(const w of wardrobes){const d=d2(pl.x,pl.z,w.x,w.z);if(d<bd){bd=d;best=w;}}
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
    let best=null,bd=1e9;for(const[dx,dz]of D4){const nx=w.cx+dx,nz=w.cz+dz;if(!passE(nx,nz))continue;const p=cc(nx,nz),d=d2(p.x,p.z,st.prev.x,st.prev.z);if(d<bd){bd=d;best={x:nx,z:nz};}}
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
addEventListener('keydown',e=>{if(!e.repeat&&(puedeCorrer()||!e.code.startsWith('Shift')))keys[e.code]=true;if((e.code==='KeyE'||e.code==='Space')&&st.run){const a=action();a&&a.f();}});
addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('click',()=>{if(st.run&&canvas.requestPointerLock&&!('ontouchstart' in window)){try{canvas.requestPointerLock();}catch(e){}}});
addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){pl.yaw-=e.movementX*.0025;pl.pitch=Math.max(-1.2,Math.min(1.2,pl.pitch-e.movementY*.0025));}});
const joyEl=$('joy'),knob=$('knob'),actEl=$('act'),runEl=$('run');let running=false;
function toggleRun(e){e.preventDefault();e.stopPropagation();if(puedeCorrer())setRun(!running);}
function setRun(v){running=v;runEl.classList.toggle('on',v);runEl.textContent=v?'CORRIENDO':'CORRER';}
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
function follow(ent,speed,dt){let s=speed*dt; // lo que sobra al llegar a una celda se usa en la siguiente
  while(ent.path&&ent.path.length){const n=ent.path[0],t=cc(n.x,n.z),dx=t.x-ent.x,dz=t.z-ent.z,d=Math.hypot(dx,dz);
    if(d>1e-4)ent.dir=Math.atan2(dx,dz);
    if(d>s){ent.x+=dx/d*s;ent.z+=dz/d*s;return false;}
    ent.x=t.x;ent.z=t.z;s-=d;ent.path.shift();}
  return true;}
function sees(){if(st.hidden||inSafe())return false;const d=d2(en.x,en.z,pl.x,pl.z);if(d>16)return false;
  if(d>3.5){const a=Math.atan2(pl.x-en.x,pl.z-en.z);let df=Math.abs(((a-en.dir+Math.PI*3)%(Math.PI*2))-Math.PI);if(df>1.3)return false;}
  return los(en.x,en.z,pl.x,pl.z);}
function goTo(tx,tz){const c=cellOf(en.x,en.z),t=passE(tx,tz)?{x:tx,z:tz}:nearFree(tx,tz,passE);en.path=t&&bfs(c.x,c.z,t.x,t.z,passE)||[];}
const STEP_LEN=1.25,STEP_HEAR=30,STEP_VOL=1.3; // metros entre pasos del villano y distancia máxima a la que se oyen, volumen al tenerlo encima
function updEnemy(dt){if(st.gone)return;const ox=en.x,oz=en.z;
  const hunt=st.revived;const ec=cellOf(en.x,en.z);
  if(sees()||(hunt&&!inSafe()&&!st.hidden)){if(en.state!=='chase'&&st.screechCd<=0&&!hunt){st.screechCd=8;toast('¡Te vio! Corre o escóndete.',2);}en.state='chase';en.lastSeen=st.t;en.lk=cellOf(pl.x,pl.z);}
  const cs=hunt?E_HUNT:E_CHASE;
  if(en.state==='patrol'){if(!en.path||!en.path.length){const t=enemyCells[(Math.random()*enemyCells.length)|0];if(Math.abs(t.x-ec.x)+Math.abs(t.z-ec.z)>(en.far?36:15)){goTo(t.x,t.z);en.far=false;}}follow(en,E_PATROL,dt);}
  else if(en.state==='linger'){ // espera junto al armario y luego se va lejos
    if(follow(en,cs*.8,dt)){en.linger-=dt;if(st.hw)en.dir=Math.atan2(st.hw.x-en.x,st.hw.z-en.z);
      if(en.linger<=0){en.state='patrol';en.path=[];en.far=true;}}}
  else if(en.state==='chase'){
    if(inSafe()||st.hidden){en.state='search';en.path=null;}
    else{const pc=cellOf(pl.x,pl.z);const pd=d2(en.x,en.z,pl.x,pl.z),close=pd<3.3&&los(en.x,en.z,pl.x,pl.z)&&(pd<1.8||walkable(en.x,en.z,pl.x,pl.z));
      if(close){const dx=pl.x-en.x,dz=pl.z-en.z,d=Math.hypot(dx,dz),s=Math.min(d,cs*dt);en.x+=dx/d*s;en.z+=dz/d*s;en.dir=Math.atan2(dx,dz);en.path=[];}
      else{en.rep-=dt;if(en.rep<=0){goTo(pc.x,pc.z);en.rep=.3;}follow(en,cs,dt);}
      if(!hunt&&st.t-en.lastSeen>4){en.state='search';en.path=null;}}}
  else if(en.state==='search'){if(en.path===null){if(en.lk)goTo(en.lk.x,en.lk.z);else en.path=[];}
    if(follow(en,2.6,dt)){en.state='patrol';en.path=[];en.far=st.hidden;}}
  enemy.position.set(en.x,0,en.z);enemy.rotation.y=en.dir;
  // se agacha al pasar por las puertas
  const nx=en.path&&en.path[0],low=isDoor(at(ec.x,ec.z))||(nx&&isDoor(at(nx.x,nx.z)));enemy.scale.y+=((low?.8:1)-enemy.scale.y)*Math.min(1,dt*10);
  // pasos: siguen la distancia recorrida (al perseguir suenan más rápido) y suben de volumen al acercarse
  en.walk+=d2(ox,oz,en.x,en.z);
  if(en.walk>=STEP_LEN){en.walk%=STEP_LEN;const k=1-d2(en.x,en.z,pl.x,pl.z)/STEP_HEAR;if(k>0)sfx.estep(STEP_VOL*k*k);}
  // atrapar
  if(st.inv<=0){const d=d2(en.x,en.z,pl.x,pl.z);
    if(!st.hidden&&!inSafe()&&d<.95)caught();}
}
/* ---------- SUSTO AL ATRAPARTE ---------- */
const SUSTO=1.5,SUSTO_GIRO=.35,CARA_Y=1.66; // segundos que dura, segundos que tarda el giro, altura a la que baja la cara
const calma=matchMedia('(prefers-reduced-motion:reduce)').matches; // menos sacudida si el celular pide reducir movimiento
function caught(){st.lives--;updHud();sfx.grito();hushAmb();$('toast').style.opacity=0;st.toastT=0;actEl.textContent='—';actEl.classList.remove('on');
  // la cara queda del lado del villano, o en el hueco libre más cercano para que ningún muro la tape
  const a0=Math.atan2(en.x-pl.x,en.z-pl.z);let a=a0;
  for(const o of[0,.4,-.4,.8,-.8,1.2,-1.2,1.6,-1.6,2.2,-2.2,3.1])if(canStand(pl.x+Math.sin(a0+o)*.7,pl.z+Math.cos(a0+o)*.7,.3)){a=a0+o;break;}
  let g=(a+Math.PI-pl.yaw)%(Math.PI*2);if(g>Math.PI)g-=Math.PI*2;if(g<-Math.PI)g+=Math.PI*2; // gira por el lado más corto
  st.susto={t:0,a,yaw:pl.yaw,g,pitch:pl.pitch,roll:camera.rotation.z,y:camera.position.y};st.caida=null;cara.visible=true;em.emissive.set(0x2b2723);eyeL.intensity=.2;}
function updSusto(dt){const s=st.susto;s.t+=dt;st.t+=dt;
  if(s.t>=SUSTO){respawn();return;}
  const k=Math.min(1,s.t/SUSTO_GIRO),e=k*k*(3-2*k),z=Math.max(0,(s.t-SUSTO_GIRO)/(SUSTO-SUSTO_GIRO)),q=calma?.15:1,j=v=>(Math.random()-.5)*v*q;
  // el villano se agacha y acerca la cara
  const d=.9-.12*e-.16*z;enemy.visible=true;enemy.scale.y=1;enemy.position.set(pl.x+Math.sin(s.a)*d,CARA_Y-2.52,pl.z+Math.cos(s.a)*d);
  enemy.rotation.set(0,s.a+Math.PI+j(.05),0);boca.scale.y=.45+.65*Math.min(1,z*4)+j(.15);
  camera.position.set(pl.x,s.y+(CARA_Y-s.y)*e,pl.z);
  camera.rotation.set(s.pitch*(1-e)+j(.035),s.yaw+s.g*e+j(.035),s.roll*(1-e)+j(.07));
  camera.fov+=(68-camera.fov)*Math.min(1,dt*8);camera.updateProjectionMatrix();flash.intensity=1.5+j(.5);
  // interferencia: estática, franjas y saltos de imagen, sin destellos de pantalla completa
  $('grain').style.opacity=.34+.12*Math.sin(s.t*9)*q;canvas.style.transform=Math.random()<.35*q?`translate(${j(5)}%,${j(3)}%)`:'';}
function finSusto(){st.susto=null;cara.visible=false;em.emissive.set(0);eyeL.intensity=.8;enemy.rotation.set(0,en.dir,0);$('grain').style.opacity='';canvas.style.transform='';}
function desdeNegro(){const f=$('flash');f.style.transition='none';f.style.opacity=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition='';f.style.opacity=0;}));}
function respawn(){finSusto();enemy.visible=!st.gone;
  if(st.lives<=0){end(false);return;}
  // la imagen vuelve desde negro
  desdeNegro();
  pl.x=P0.x;pl.z=P0.z;pl.yaw=Math.PI;pl.pitch=0;en.x=E0.x;en.z=E0.z;en.state=st.revived?'chase':'patrol';en.path=[];en.linger=0;st.inv=2.5;
  toast(`Te atrapó. Te quedan ${st.lives} ${st.lives===1?'vida':'vidas'}.`,3);}
function updDog(dt){if(!st.revived)return;const near=d2(dg.x,dg.z,pl.x,pl.z)<5;
  if(near)follow(dg,3.0,dt);else dg.dir=Math.atan2(pl.x-dg.x,pl.z-dg.z);
  dog.position.set(dg.x,0,dg.z);dog.rotation.y=dg.dir;
  const c=cellOf(pl.x,pl.z);if(at(c.x,c.z)==='X')end(true);}

function end(win){st.run=false;st.over=true;hushAmb();$('endt').textContent=win?'ESCAPASTE':'TE ATRAPÓ';
  $('endp').textContent=win?`Saliste del hospital con el perro. Vidas restantes: ${st.lives}. Tiempo: ${fmt(st.t)}.`:'Te quedaste sin vidas dentro del hospital.';
  $('end').style.display='flex';if(document.exitPointerLock)document.exitPointerLock();}
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

/* ---------- BUCLE ---------- */
const gctx=$('grain').getContext('2d'),gimg=gctx.createImageData(160,90);let gf=0;
function grain(){const d=gimg.data;for(let i=0;i<d.length;i+=4){const v=Math.random()*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;}
  // en el susto y al tropezar, franjas horizontales de señal perdida
  if(st.susto||interf())for(let n=0;n<6;n++){const y=Math.random()*88|0,h=1+(Math.random()*6|0),c=Math.random()<.5?0:200;
    for(let i=y*640;i<Math.min(90,y+h)*640;i+=4)d[i]=d[i+1]=d[i+2]=c+Math.random()*55;}
  gctx.putImageData(gimg,0,0);}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const real=(now-last)/1000,dt=Math.min(.05,real);last=now;
  if(st.run&&st.susto)updSusto(Math.min(.25,real));
  else if(st.run){st.t+=dt;st.inv-=dt;st.screechCd-=dt;
    // movimiento
    let mx=0,mz=0;if(keys.KeyW||keys.ArrowUp)mz+=1;if(keys.KeyS||keys.ArrowDown)mz-=1;if(keys.KeyA||keys.ArrowLeft)mx-=1;if(keys.KeyD||keys.ArrowRight)mx+=1;
    if(joy.id!==null){mx+=joy.vx;mz-=joy.vy;}const mm=Math.min(1,Math.hypot(mx,mz));
    const mueve=!st.hidden&&!enPiso()&&mm>.05,corre=mueve&&!st.agotado&&!!(running||keys.ShiftLeft||keys.ShiftRight);
    if(mueve){const n=Math.hypot(mx,mz),sp=(corre?RUN:WALK)*mm*dt,fx=-Math.sin(pl.yaw),fz=-Math.cos(pl.yaw),rx=Math.cos(pl.yaw),rz=-Math.sin(pl.yaw);
      const vx=(fx*mz+rx*mx)/n*sp,vz=(fz*mz+rz*mx)/n*sp;if(canStand(pl.x+vx,pl.z,.3))pl.x+=vx;if(canStand(pl.x,pl.z+vz,.3))pl.z+=vz;
      const pb=pl.bob;pl.bob+=dt*(corre?13:9)*mm;if(Math.floor(pb/Math.PI)!==Math.floor(pl.bob/Math.PI))sfx.step();}
    updTropiezo(dt,corre);updStam(dt,corre,mueve);updEnemy(dt);if(!st.susto){updResp(dt);updVoz(dt);updDog(dt);updAmb(dt);}
    // sonido de cercanía
    const ed=st.gone?99:d2(en.x,en.z,pl.x,pl.z);st.hb-=dt;if(ed<14&&st.hb<=0){sfx.beat(.35*(1-ed/14)+.08);st.hb=.32+(ed/14)*.9;}
    flash.intensity=ed<7&&Math.random()<.12?.4+Math.random()*.8:1.7;
    flick.forEach(l=>l.intensity=Math.random()<.06?0:.7);
    // cámara
    if(!st.susto){if(st.hidden){camera.position.set(st.hw.x,1.5,st.hw.z);}else{camera.position.set(pl.x,1.6+Math.sin(pl.bob*2)*.05,pl.z);}
      camera.rotation.set(pl.pitch,pl.yaw,Math.sin(pl.bob)*.012);if(st.caida&&!st.hidden)camCaida();}
    const tf=corre?90:82;if(Math.abs(camera.fov-tf)>.1){camera.fov+=(tf-camera.fov)*Math.min(1,dt*6);camera.updateProjectionMatrix();}
    // HUD
    const a=action();actEl.textContent=a?a.l:'—';actEl.classList.toggle('on',!!a);
    if(st.toastT>0){st.toastT-=dt;if(st.toastT<=0)$('toast').style.opacity=0;}
    const s=7987+Math.floor(st.t);$('time').textContent=`22/12/2026 ${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  }else if(!st.run){camera.position.set(pl.x,1.6,pl.z);camera.rotation.set(pl.pitch,pl.yaw,0);}
  if(++gf%2===0)grain();
  if(intro.activa){intro.cuadro(Math.min(.25,real));return;}
  renderer.render(scene,camera);}
// Si la pantalla está en vertical (la app no gira), el juego se dibuja girado 90° para jugarlo con el celular de lado
const appEl=$('app'),flipEl=$('flip');
function layout(){const w=innerWidth,h=innerHeight;rotMode=(h>w&&matchMedia('(pointer:coarse)').matches)?1:0;
  if(rotMode){VW=h;VH=w;appEl.style.transform=flipped?'rotate(-90deg) translateX(-100%)':'rotate(90deg) translateY(-100%)';}
  else{VW=w;VH=h;appEl.style.transform='';}
  appEl.style.width=VW+'px';appEl.style.height=VH+'px';appEl.style.setProperty('--alto',VH+'px');flipEl.style.display=rotMode?'block':'none';
  renderer.setSize(VW,VH);camera.aspect=VW/VH;camera.updateProjectionMatrix();}
function gp(t){const x=t.clientX,y=t.clientY;if(!rotMode)return{x,y};return flipped?{x:innerHeight-y,y:x}:{x:y,y:innerWidth-x};}
function doFlip(e){e.preventDefault();e.stopPropagation();flipped=!flipped;layout();}
flipEl.addEventListener('touchstart',doFlip,{passive:false});flipEl.addEventListener('mousedown',doFlip);
addEventListener('resize',()=>setTimeout(layout,60));layout();

// introducción (intro.js): sale sola la primera vez; al terminar o saltarla empieza el juego
const intro=crearIntro({renderer,gp,aspect:()=>camera.aspect,audio:()=>AC&&{AC,master,noiseBuf,echo},tone,noise,env,graznido:voz.screech,wallTex,pisoTex:t4,calma,fin(){desdeNegro();jugar();}});
reset();requestAnimationFrame(loop);
function jugar(){st.run=true;last=performance.now();setTimeout(()=>toast(GUIDE[0]+' '+GUIDE[1],6,'Guía'),400);st.talk=2;}
function empezar(conIntro){try{const de=document.documentElement;const fs=de.requestFullscreen||de.webkitRequestFullscreen;if(fs&&matchMedia('(pointer:coarse)').matches){const pr=fs.call(de);pr&&pr.then&&pr.then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{});}}catch(e){}
  if(!AC)initAudio();else AC.resume&&AC.resume();$('start').style.display='none';$('app').classList.remove('inicio');if(conIntro)intro.iniciar();else jugar();}
$('go').addEventListener('click',()=>empezar(!introVista()));
$('verintro').addEventListener('click',()=>empezar(true));
$('again').addEventListener('click',()=>{$('end').style.display='none';reset();st.run=true;last=performance.now();if(AC&&AC.resume)AC.resume();toast(GUIDE[1],4,'Guía');});
}
