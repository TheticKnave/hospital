// Hospital — introducción: el video media/intro.mp4 y, si no carga o falla, la cinemática hecha con Three.js. Se carga antes de game.js, que le pasa el motor y el audio en crearIntro(k)
/* k: renderer, aspect() proporción de pantalla, audio() {AC,master,noiseBuf,echo} o null, tone, noise, env, graznido(salida),
   gp(toque) pasa un toque a coordenadas del juego, aunque esté girado; wallTex y pisoTex (texturas del juego), calma (menos sacudida), fin() se llama una vez al terminar o saltar */
const INTRO_CLAVE='hospital_intro_vista';
function introVista(){try{return localStorage.getItem(INTRO_CLAVE)==='1';}catch(e){return false;}}
function crearIntro(k){
const $=i=>document.getElementById(i);
// segundo en que empieza cada escena: mensaje, camino, reja, vestíbulo, radio, fundido, fin
const T1=0,T2=5,T3=13,T4=19,T5=27,T6=32,FIN=35;
const RELOJ_FIN=7987; // 02:13:07, la hora a la que empieza el juego
const MENSAJE='Él sigue ahí. Ayúdalo a salir.',LUGAR='Ubicación: Hospital San Elías del Valle';
// subtítulos: inicio, fin, quién habla, texto. Entre corchetes van los sonidos
const SUBS=[
 [.3,2.2,'','Mensaje nuevo de un número desconocido.'],
 [2.2,5,'Mensaje','«Él sigue ahí. Ayúdalo a salir.»'],
 [5.4,8.1,'Tú','Grabo lugares abandonados para mi canal.'],
 [8.1,10.5,'Tú','Hospital San Elías del Valle. 30 años cerrado.'],
 [10.5,13.3,'Tú','Lo construyeron sobre un antiguo estudio de animación.'],
 [15.2,18.4,'Tú','Si alguien sigue ahí dentro, lo voy a encontrar.'],
 [21.2,22.9,'','[La puerta se azota]'],
 [23.6,25.1,'Tú','No abre.'],
 [25.2,26.9,'','[Un graznido a lo lejos]'],
 [27,27.7,'','[Estática de radio]'],
 [27.7,28.6,'Voz en la radio','«Por aquí.»'],
 [28.6,30.2,'Voz en la radio','«Por aquí. Ven al cuarto con luz.»'],
 [30.2,33.6,'Voz en la radio','«Por aquí. Ven al cuarto con luz. Aquí estás a salvo.»']];
const suave=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);};
const recta=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
const rnd=(a,b)=>a+Math.random()*(b-a);

let on=false,T=0,cue=0,cam,luz,ext,int,E,I,bob=0,ant=null,golpe=0,grillo=0,subI=-2,A=null;

/* ---------- ESCENARIOS ---------- */
const phong=(color,o)=>new THREE.MeshPhongMaterial({color,shininess:6,...o});
const basico=(color,o)=>new THREE.MeshBasicMaterial({color,...o});
// cajas de un mismo material en una sola llamada de dibujo: [ancho, alto, fondo, x, y, z, giro z, giro y]
function cajas(padre,mat,l){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,l.length),d=new THREE.Object3D();m.frustumCulled=false;
  l.forEach(([w,h,f,x,y,z,rz=0,ry=0],i)=>{d.position.set(x,y,z);d.scale.set(w,h,f);d.rotation.set(0,ry,rz);d.updateMatrix();m.setMatrixAt(i,d.matrix);});padre.add(m);return m;}
// plano con la textura repetida cada `paso` metros
function plano(padre,mat,w,h,x,y,z,rx=0,ry=0,paso=0,pasoV=paso){const g=new THREE.PlaneGeometry(w,h);
  if(paso){const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w/paso,u.getY(i)*h/pasoV);}
  const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,0);padre.add(m);return m;}
function lienzo(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c;}
function textura(w,h,f){const t=new THREE.CanvasTexture(lienzo(w,h,f));t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function manchas(g,w,h,n,rgb,a,m){for(let i=0;i<n;i++){g.fillStyle=`rgba(${rgb},${Math.random()*a})`;g.fillRect(Math.random()*w,Math.random()*h,Math.random()*m,Math.random()*m*1.6);}}
function letrero(txt,fondo,tinta,w=1024,h=96){return textura(w,h,g=>{g.fillStyle=fondo;g.fillRect(0,0,w,h);g.fillStyle=tinta;g.textAlign='center';g.textBaseline='middle';
  let f=h*.62;do g.font=`700 ${f}px Arial,sans-serif`;while(g.measureText(txt).width>w*.92&&--f>12);g.fillText(txt,w/2,h*.54);manchas(g,w,h,160,'20,14,8',.45,14);});}
// foto del muñeco: perro de trapo provisional, de orejas cuadradas como el del juego
function foto(g,w,h){const s=w/200;g.save();g.scale(s,s);g.fillStyle='#6f6552';g.fillRect(0,0,200,200);g.fillStyle='#54492f';g.fillRect(0,150,200,50);
  g.lineWidth=4;g.strokeStyle='#2a2015';g.fillStyle='#c9b79c';const f=(...a)=>{g.beginPath();g.ellipse(...a,7);g.fill();g.stroke();};
  const caja=(x,y,r,a,b)=>{g.save();g.translate(x,y);g.rotate(r);g.beginPath();g.rect(-a/2,0,a,b);g.fill();g.stroke();g.restore();};
  caja(72,128,.75,17,44);caja(128,128,-.55,17,44);f(100,146,33,34,0,0);f(74,180,22,12,0,0);f(126,180,22,12,0,0);
  g.fillStyle='#a08a68';caja(58,46,.28,24,60);caja(142,46,-.12,24,60);g.fillStyle='#c9b79c';f(100,78,44,40,0,0);
  g.fillStyle='#ded0b6';f(100,95,23,15,0,0);g.fillStyle='#2a2015';g.fillRect(91,82,18,11);
  g.beginPath();g.arc(82,68,7,0,7);g.fill();g.lineWidth=3;g.beginPath();g.moveTo(111,61);g.lineTo(125,75);g.moveTo(125,61);g.lineTo(111,75);g.stroke();
  g.beginPath();g.moveTo(88,100);g.quadraticCurveTo(100,107,112,100);g.stroke();
  g.setLineDash([5,4]);g.beginPath();g.moveTo(100,118);g.lineTo(100,176);g.stroke();g.setLineDash([]);
  manchas(g,200,200,140,'30,20,5',.3,10);g.strokeStyle='rgba(240,230,200,.35)';g.lineWidth=1;g.beginPath();g.moveTo(0,40);g.lineTo(80,0);g.moveTo(150,200);g.lineTo(200,120);g.stroke();
  const v=g.createRadialGradient(100,100,60,100,100,145);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=v;g.fillRect(0,0,200,200);g.restore();}

// exterior: camino, reja en z=0 y fachada en z=-10. Se avanza hacia -z
function exterior(){const s=new THREE.Scene();s.background=new THREE.Color(0x0a101c);s.fog=new THREE.Fog(0x0a101c,8,58);
  s.add(new THREE.HemisphereLight(0x6f86b0,0x141210,.42));const luna=new THREE.DirectionalLight(0x9db4dc,.42);luna.position.set(-12,16,14);s.add(luna);
  const tierra=textura(128,128,(g,w,h)=>{g.fillStyle='#6b5a44';g.fillRect(0,0,w,h);manchas(g,w,h,300,'25,18,10',.4,9);manchas(g,w,h,120,'190,170,140',.3,4);});
  const pasto=textura(128,128,(g,w,h)=>{g.fillStyle='#333d2a';g.fillRect(0,0,w,h);manchas(g,w,h,500,'8,12,6',.5,5);manchas(g,w,h,160,'110,120,80',.3,3);});
  plano(s,phong(0xffffff,{map:pasto,shininess:0}),110,80,0,0,8,-Math.PI/2,0,3);plano(s,phong(0xffffff,{map:tierra,shininess:0}),3.4,52,0,.015,15.5,-Math.PI/2,0,3);
  // luna y estrellas
  const lu=new THREE.Mesh(new THREE.CircleGeometry(1.7,24),basico(0xc9d2dc,{fog:false}));lu.position.set(17,24,-46);s.add(lu);
  const p=[];for(let i=0;i<130;i++)p.push(rnd(-60,60),rnd(13,46),-52);const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  s.add(new THREE.Points(eg,new THREE.PointsMaterial({color:0x8d99b0,size:1.6,sizeAttenuation:false,fog:false})));
  // barda y reja oxidada
  const piedra=phong(0x6a665e),oxido=phong(0x7a4a30,{shininess:18}),madera=phong(0x4a3626);
  const b=[],r=[];for(const l of[-1,1]){b.push([.55,2.9,.55,l*1.95,1.45,0],[.75,.18,.75,l*1.95,2.95,0],[18,.9,.35,l*11.2,.45,0]);
    for(const y of[1.1,2.2])r.push([18,.06,.06,l*11.2,y,0]);for(let i=0;i<48;i++)r.push([.035,1.6,.035,l*(2.5+i*.37),1.7,0,rnd(-.04,.04)]);}
  cajas(s,piedra,b);cajas(s,oxido,r);
  const hojas=[-1,1].map(l=>{const g=new THREE.Group();g.position.set(l*1.66,0,0);const h=[];const m=-l;
    for(const y of[.18,1.25,2.35])h.push([1.6,.07,.06,m*.8,y,0]);for(let i=0;i<9;i++)h.push([i%8?.035:.07,2.3+.25*Math.sin(i/8*Math.PI),.04,m*(.03+i*.193),1.28+.12*Math.sin(i/8*Math.PI),0]);
    cajas(g,oxido,h);s.add(g);return g;});
  plano(hojas[1],phong(0xffffff,{map:letrero('PROHIBIDO EL PASO','#a89c80','#6a1812',512,160)}),.95,.3,-.85,1.55,.05);
  // fachada
  const muro=textura(256,256,(g,w,h)=>{g.fillStyle='#8d8c84';g.fillRect(0,0,w,h);manchas(g,w,h,260,'30,30,25',.22,26);for(let i=0;i<26;i++){g.fillStyle=`rgba(15,18,14,${rnd(.05,.25)})`;g.fillRect(rnd(0,w),0,rnd(2,8),rnd(40,h));}});
  const mm=phong(0xffffff,{map:muro,shininess:2}),Z=-10;
  for(const l of[-1,1])plano(s,mm,16,7.6,l*9.05,3.8,Z,0,0,6);plano(s,mm,2.1,5.1,0,5.05,Z,0,0,6);
  cajas(s,piedra,[[34.6,.4,.7,0,7.7,Z],[34.4,.2,.25,0,4.3,Z+.05],[7,.9,.5,0,8.25,Z],[5.4,.28,2.2,0,3.3,Z+1.1],[.4,3.2,.4,-2.4,1.6,Z+1.9],[.4,3.2,.4,2.4,1.6,Z+1.9]]);
  plano(s,phong(0xffffff,{map:letrero('HOSPITAL SAN ELÍAS DEL VALLE','#3c4a48','#d8dccc'),emissive:0x333333}),5.4,.6,0,3.75,Z+2.22);
  const marco=[],vid=[],tab=[];const LX=-5.2,LY=2.15;
  for(const y of[LY,5.8])for(let i=0;i<5;i++)for(const l of[-1,1]){const x=l*(5.2+i*2.7);marco.push([1.5,.1,.16,x,y-.8,Z+.06],[1.5,.1,.16,x,y+.8,Z+.06],[.09,1.6,.16,x-.72,y,Z+.06],[.09,1.6,.16,x+.72,y,Z+.06],[.06,1.6,.08,x,y,Z+.07],[1.4,.06,.08,x,y,Z+.07]);
    if(x===LX&&y===LY)continue;vid.push([1.4,1.6,.04,x,y,Z+.02]);if((i*7+(l>0?3:0)+(y>3?1:0))%4===0)for(let n=0;n<3;n++)tab.push([1.7,.2,.05,x,y-.45+n*.45,Z+.17,rnd(-.16,.16)]);}
  cajas(s,piedra,marco);cajas(s,phong(0x0a0e14,{shininess:80}),vid);cajas(s,madera,tab);
  // la única ventana con luz
  const vent=basico(0xffc878,{fog:false});plano(s,vent,1.4,1.6,LX,LY,Z+.04);const vl=new THREE.PointLight(0xffb865,1.1,9,1.4);vl.position.set(LX,LY,Z+1.2);s.add(vl);
  // entrada principal: dos hojas que se abren hacia adentro
  plano(s,basico(0x000000),2.1,2.5,0,1.25,Z-1.4);const pu=puertas(s,Z);
  // árboles secos
  const ar=[];for(const[x,z,h]of[[-4.6,13,6],[5.2,10,7],[-6.5,5,7.5],[4.4,3.6,5.5],[8.5,14,8],[-9.5,11,8],[-12,-5,6.5],[11.5,-5.5,7]]){ar.push([.26,h,.26,x,h/2,z,rnd(-.06,.06)]);
    for(let i=0;i<7;i++){const l=i%2?1:-1,y=h*(.42+i*.085),n=rnd(1.1,2.3)*(1-i*.08),a=rnd(.4,.9);ar.push([n,.08,.08,x+l*n*.42,y+Math.sin(a)*n*.42,z,l*a,rnd(-.3,.3)]);}}
  cajas(s,phong(0x2c2721,{shininess:1}),ar);
  return{s,hojas,pu,vent,vl};}
// puerta doble de metal y vidrio; hoja[i].rotation.y la abre
function puertas(s,z){const metal=phong(0x6b706c,{shininess:35}),vidrio=phong(0x101820,{shininess:90});
  cajas(s,metal,[[.1,2.5,.2,-1.02,1.25,z],[.1,2.5,.2,1.02,1.25,z],[2.14,.12,.2,0,2.5,z]]);
  return[-1,1].map(l=>{const g=new THREE.Group();g.position.set(l*.97,0,z);const m=-l;
    cajas(g,metal,[[.96,.3,.06,m*.48,.16,0],[.96,.12,.06,m*.48,2.36,0],[.1,2.4,.06,m*.05,1.2,0],[.1,2.4,.06,m*.91,1.2,0],[.8,.06,.14,m*.48,1.05,0]]);
    cajas(g,vidrio,[[.8,2,.03,m*.48,1.3,0]]);s.add(g);return g;});}

// vestíbulo: puerta en z=0, sala hasta z=-12 y pasillo hasta z=-27
function interior(){const s=new THREE.Scene();s.background=new THREE.Color(0);s.fog=new THREE.Fog(0,2,24);s.add(new THREE.AmbientLight(0xffffff,.1));
  const muro=phong(0xffffff,{map:k.wallTex,shininess:4}),piso=phong(0x8a8474,{map:k.pisoTex,shininess:12}),techo=phong(0x2c2c29),HP=Math.PI/2,AL=3.2;
  const pared=(w,x,z,ry,y=AL/2,h=AL)=>plano(s,muro,w,h,x,y,z,0,ry,3,AL);
  pared(12,-5.5,-6,HP);pared(12,5.5,-6,-HP);for(const l of[-1,1]){pared(4.45,l*3.275,0,Math.PI);pared(4,l*3.5,-12,0);pared(15,l*1.5,-19.5,-l*HP);}
  pared(2.1,0,0,Math.PI,2.85,.7);pared(3,0,-27,0);
  plano(s,piso,11,12,0,0,-6,-HP,0,3);plano(s,piso,3,15,0,0,-19.5,-HP,0,3);plano(s,techo,11,12,0,AL,-6,HP);plano(s,techo,3,15,0,AL,-19.5,HP);
  plano(s,basico(0x0a101c),5,4,0,1.5,2.5,0,Math.PI);const pu=puertas(s,0);
  // mostrador, sillas y papeles tirados
  const verde=phong(0x3f6f62),madera=phong(0x6b4a2f),metal=phong(0x8d9095,{shininess:40}),papel=phong(0xb9b5a4);
  cajas(s,verde,[[1,1,4,3.6,.5,-7.5]]);cajas(s,madera,[[1.15,.06,4.15,3.6,1.03,-7.5]]);
  const sv=[],sm=[];for(const z of[-3.4,-6.4])for(let i=0;i<4;i++){const a=z-i*.6;sv.push([.46,.05,.52,-4.9,.42,a],[.05,.45,.52,-5.15,.7,a]);sm.push([.06,.4,.06,-4.9,.2,a]);}
  sv.push([.05,.46,.52,-2.6,.28,-8.6,0,.5],[.45,.05,.52,-2.35,.05,-8.6,0,.5]);cajas(s,verde,sv);cajas(s,metal,sm);
  const pa=[];for(let i=0;i<22;i++)pa.push([.21,.006,.29,rnd(-4,3),.006+i*.0004,rnd(-11,-1.5),0,rnd(0,3)]);cajas(s,papel,pa);
  // letrero y retrato del muñeco, recuerdo del estudio de animación
  plano(s,phong(0xffffff,{map:letrero('RECEPCIÓN','#1d4a48','#eef4ee',512,90),emissive:0x1c1c1c}),2,.35,3.5,2.4,-11.97);
  cajas(s,madera,[[1.36,1.36,.05,-3.4,1.75,-11.97]]);plano(s,phong(0xffffff,{map:textura(256,256,foto)}),1.2,1.2,-3.4,1.75,-11.93);
  // luz al fondo del pasillo: se enciende cuando habla la radio
  const luzP=basico(0x000000,{fog:false});plano(s,luzP,1.1,2.3,0,1.15,-26.95);const lp=new THREE.PointLight(0xffc27a,0,16,1.1);lp.position.set(0,1.8,-25.6);s.add(lp);
  const lam=new THREE.PointLight(0xcfe8d8,.35,11,1.3);lam.position.set(0,2.9,-6);s.add(lam);
  return{s,pu,luzP,lp,lam};}

function construir(){cam=new THREE.PerspectiveCamera(82,k.aspect(),.05,120);cam.rotation.order='YXZ';
  luz=new THREE.SpotLight(0xfff0cc,0,22,.5,.6,1.1);luz.position.set(.18,-.18,0);cam.add(luz);luz.target.position.set(0,-.35,-4);cam.add(luz.target);
  E=exterior();I=interior();ext=E.s;int=I.s;
  // se preparan los dos escenarios durante la pantalla negra, para que no se trabe al cambiar de escena
  int.add(cam);k.renderer.compile(int,cam);ext.add(cam);k.renderer.compile(ext,cam);}
function destruir(){for(const s of[ext,int])s&&s.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();
    const m=o.material;if(m){if(m.map&&m.map!==k.wallTex&&m.map!==k.pisoTex)m.map.dispose();m.dispose();}});
  ext=int=E=I=cam=luz=null;}

/* ---------- SONIDO ---------- */
// todo sale por A.o: al saltar se apaga de golpe sin tocar el sonido del juego
function abrirAudio(){const a=k.audio();if(!a){A=null;return;}const C=a.AC,o=C.createGain();o.connect(a.master);
  const eco=C.createConvolver();eco.buffer=a.echo.buffer;eco.connect(o);
  const n=C.createBufferSource();n.buffer=a.noiseBuf;n.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.frequency.value=420;f.Q.value=.7;const g=C.createGain();g.gain.value=0;n.connect(f);f.connect(g);g.connect(o);n.start();
  const e=C.createBufferSource();e.buffer=a.noiseBuf;e.loop=true;const ef=C.createBiquadFilter();ef.type='bandpass';ef.frequency.value=2200;ef.Q.value=.6;const eg=C.createGain();eg.gain.value=0;e.connect(ef);ef.connect(eg);eg.connect(o);e.start();
  A={C,o,eco,vf:f,vg:g,eg,src:[n,e]};}
function cerrarAudio(){if(!A)return;const a=A;A=null;a.o.gain.setTargetAtTime(0,a.C.currentTime,.03);
  setTimeout(()=>{a.src.forEach(s=>{try{s.stop();}catch(e){}});a.o.disconnect();},250);}
const son=f=>()=>{if(A)f();};
const {tone,noise}=k;
const paso=()=>{if(!A)return;if(T<T4){noise(.2,.008,.13,650,.7,'lowpass',0,A.o);noise(.05,.01,.1,2600,.9,'bandpass',.02,A.o);}else{noise(.1,.005,.09,500,1.5,'bandpass',0,A.o);noise(.03,.005,.08,500,1.5,'bandpass',0,A.eco);}};
function rechinido(v,d,f0,out){const C=A.C,t=C.currentTime,s=C.createOscillator(),f=C.createBiquadFilter();s.type='sawtooth';s.frequency.setValueAtTime(f0,t);
  for(let i=1;i<=9;i++)s.frequency.linearRampToValueAtTime(f0*rnd(.75,1.9),t+d*i/9);f.type='bandpass';f.Q.value=9;f.frequency.setValueAtTime(900,t);f.frequency.linearRampToValueAtTime(1900,t+d*.6);f.frequency.linearRampToValueAtTime(1200,t+d);
  s.connect(f);k.env(f,v,d*.25,d*.75,t,out);s.start(t);s.stop(t+d+.05);}
const portazo=()=>{tone('sine',120,38,.9,.004,.5,0,A.o);noise(.8,.003,.22,500,.7,'lowpass',0,A.o);noise(.35,.003,.12,2100,1,'bandpass',0,A.o);noise(.6,.003,.3,700,.7,'lowpass',0,A.eco);noise(.12,.01,.4,3600,3,'bandpass',.05,A.o);golpe=1;};
const jalon=()=>{for(const d of[0,.13,.25]){noise(.35,.003,.07,1300,1.6,'bandpass',d,A.o);tone('triangle',210,120,.25,.004,.09,d,A.o);noise(.12,.003,.1,900,1,'bandpass',d,A.eco);}golpe=.45;};
// voz suave: vocales con formantes, filtradas como radio. Cada sílaba: segundo, consonante, vocal, duración
const VOCAL={a:[780,1300],e:[480,2050],i:[320,2400],o:[500,950],u:[350,800]};
const FRASE=[[0,'p','o',.2],[.2,'','a',.15],[.36,'k','i',.32],[.95,'','e',.22],[1.18,'','a',.18],[1.38,'k','a',.24],[1.64,'t','o',.18],[1.84,'k','o',.2],[2.06,'','u',.36],
 [2.72,'','a',.15],[2.89,'k','i',.24],[3.14,'','e',.14],[3.3,'t','a',.26],[3.58,'','a',.15],[3.75,'s','a',.28],[4.04,'','o',.38]];
function voz(){const C=A.C,t0=C.currentTime+.05,o=C.createOscillator(),v=C.createOscillator(),vg=C.createGain(),am=C.createGain(),hp=C.createBiquadFilter(),lp=C.createBiquadFilter(),g=C.createGain();
  o.type='sawtooth';v.frequency.value=5;vg.gain.value=3;v.connect(vg);vg.connect(o.frequency);am.gain.setValueAtTime(0,t0);
  hp.type='highpass';hp.frequency.value=280;lp.type='lowpass';lp.frequency.value=3000;hp.connect(lp);lp.connect(g);g.gain.value=1.1;g.connect(A.o);
  const F=[0,1].map(i=>{const f=C.createBiquadFilter(),q=C.createGain();f.type='bandpass';f.Q.value=i?11:6;q.gain.value=i?.7:1;o.connect(f);f.connect(q);q.connect(am);return f;});am.connect(hp);
  for(const[s,c,w,d]of FRASE){const t=t0+s,ini=t+(c?.045:0);VOCAL[w].forEach((f,i)=>F[i].frequency.setTargetAtTime(f,t,.025));
    // la voz baja al final de cada frase
    const fin=d>.3;o.frequency.setTargetAtTime(fin?178:rnd(205,232),t,.05);
    am.gain.setTargetAtTime(.75,ini,.025);am.gain.setTargetAtTime(0,t+d-.05,fin?.06:.02);
    if(c)noise(c==='s'?.16:.13,.006,c==='s'?.09:.03,{p:700,k:1700,t:3000,s:4200}[c],1.2,'bandpass',s+.05,c==='s'?A.o:hp);}
  const f=t0+4.7;o.start(t0);v.start(t0);o.stop(f);v.stop(f);}
// momento de cada sonido
const CUES=[
 [.3,son(()=>{tone('sine',1046,1046,.22,.006,.22,0,A.o);tone('sine',1568,1568,.2,.006,.4,.13,A.o);for(const d of[0,.12])tone('square',150,150,.05,.01,.08,d,A.o);})],
 [T2-.3,son(()=>viento(.34,1.2))],
 [T3+.35,son(()=>{noise(.3,.004,.09,1500,2,'bandpass',0,A.o);tone('triangle',330,250,.16,.004,.25,0,A.o);rechinido(1.1,1.9,120,A.o);})],
 [T3+2.25,son(()=>{noise(.22,.004,.1,1200,2,'bandpass',0,A.o);tone('triangle',280,210,.14,.004,.4,0,A.o);})],
 [T3+3.1,son(()=>{noise(.3,.002,.03,2600,1.5,'bandpass',0,A.o);noise(.2,.002,.03,1500,1.5,'bandpass',.05,A.o);})],
 [T3+5,son(()=>rechinido(.45,.9,75,A.o))],
 [T4,son(()=>viento(.16,.3))],
 [T4+2.2,()=>{golpe=1;if(A){portazo();viento(.03,.1);}}],
 [T4+4.6,()=>{golpe=.45;if(A)jalon();}],[T4+5.25,()=>{golpe=.45;if(A)jalon();}],
 [T4+6.2,son(()=>{const g=A.C.createGain();g.gain.value=4;g.connect(A.eco);const d=A.C.createGain();d.gain.value=.35;d.connect(A.o);k.graznido(g);k.graznido(d);})],
 [T5,son(()=>{estatica(.16,.03);noise(.3,.003,.05,1800,1,'bandpass',0,A.o);})],
 [T5+.6,son(()=>{estatica(.045,.1);voz();})],
 [T5+5.2,son(()=>{noise(.2,.003,.08,2000,1,'bandpass',0,A.o);estatica(0,.05);tone('sine',60,44,.35,.6,2,0,A.o);})],
];
function viento(v,s){A.vg.gain.setTargetAtTime(v,A.C.currentTime,s);}
function estatica(v,s){A.eg.gain.setTargetAtTime(v,A.C.currentTime,s);}
// tecleo del mensaje, ráfagas de viento y grillos
let letras=0;
function ambiente(dt){if(!A)return;
  if(T>T2-.3&&T<T4){A.vf.frequency.setTargetAtTime(400+170*Math.sin(T*.9)+90*Math.sin(T*2.3),A.C.currentTime,.2);
    grillo-=dt;if(grillo<=0){grillo=rnd(.35,.8);const f=rnd(3900,4700),v=rnd(.02,.05);for(let i=0;i<3;i++)tone('sine',f,f*1.01,v,.008,.03,i*.055,A.o);}}}

/* ---------- PANTALLA ---------- */
function escribe(){const a=Math.floor(recta(T,.7,2.2)*MENSAJE.length),b=Math.floor(recta(T,2.3,3.3)*LUGAR.length);
  if(a+b!==letras){letras=a+b;$('celm').textContent=MENSAJE.slice(0,a);$('cell').textContent=LUGAR.slice(0,b);if(A&&letras%2)noise(.05,.002,.02,3000,2,'bandpass',0,A.o);}
  $('cel').style.opacity=recta(T,.25,.45)*(1-recta(T,4.7,5));$('celf').style.opacity=recta(T,3.3,3.7);}
function subtitulo(){const i=SUBS.findIndex(s=>T>=s[0]&&T<s[1]);if(i===subI)return;subI=i;const e=$('sub');e.textContent='';e.style.opacity=i<0?0:1;if(i<0)return;
  const[,,q,t]=SUBS[i];if(q){const b=document.createElement('b');b.textContent=q+': ';e.append(b);}e.append(t);}
const reloj=()=>{const s=T<T2?70930+Math.floor(T):RELOJ_FIN-FIN+Math.floor(T),p=n=>String(n).padStart(2,'0');
  $('time').textContent=`${T<T2?21:22}/12/2026 ${p(Math.floor(s/3600))}:${p(Math.floor(s/60)%60)}:${p(s%60)}`;};
function negro(){return T<T2?1:Math.max(1-recta(T,T2,T2+1),recta(T,T4-.35,T4)*(T<T4?1:0),T>=T4?1-recta(T,T4,T4+.4):0,recta(T,T6,T6+2.2));}

/* ---------- CÁMARA ---------- */
function camara(dt){let x=0,z,yaw=0,pitch=0;
  if(T<T3){const t=Math.max(0,T-T2);z=17-15.4*(t/8*.85+.15*suave(t,0,8));x=.22*Math.sin(t*.7);yaw=.2*suave(t,2.6,4)-.2*suave(t,6,7.6)+.03*Math.sin(t*1.3);pitch=.05+.03*Math.sin(t*.8);}
  else if(T<T4){const t=T-T3;z=1.6-1.5*suave(t,.5,2.4)-8.3*recta(t,2.2,6);yaw=.05*Math.sin(t*1.4);pitch=.03+.07*suave(t,2.4,3.4)-.08*suave(t,4,5.4);
    const a=1.28*suave(t,.4,2.4);E.hojas[0].rotation.y=a;E.hojas[1].rotation.y=-a*.94;const p=1.2*suave(t,4.9,5.9);E.pu[0].rotation.y=p;E.pu[1].rotation.y=-p;}
  else{const t=T-T4,u=T-T5;
    z=.35-3.95*(recta(t,0,2.3)*.8+.2*suave(t,0,2.3))+2.35*suave(t,3.3,4.5)-3.4*Math.pow(recta(T,T6,FIN),1.5);
    yaw=.12*Math.sin(t*1.5)*(1-recta(t,1.6,2.2))+Math.PI*suave(t,2.45,3.15)+Math.PI*suave(t,6.45,7.5)+(u>0?.05*Math.sin(u*.9):0);pitch=-.03+.05*suave(t,0,1.5)-.12*suave(t,4.1,4.6)+.1*suave(t,6.3,7.3);
    let a=1.25*(1-Math.pow(recta(t,2.08,2.2),2));if((t>4.6&&t<5)||(t>5.25&&t<5.65))a+=.028*Math.abs(Math.sin(t*26));I.pu[0].rotation.y=a;I.pu[1].rotation.y=-a;
    const l=suave(u,2.2,4);I.luzP.color.setRGB(l,.78*l,.47*l);I.lp.intensity=1.5*l;I.lam.intensity=Math.random()<.07?.05:.35;}
  // pasos según la distancia recorrida, con el mismo vaivén que en el juego
  const s=T<T4?0:1;if(ant&&ant.s===s){const p=bob;bob+=Math.min(.6,Math.hypot(x-ant.x,z-ant.z))*3.4;if(Math.floor(p/Math.PI)!==Math.floor(bob/Math.PI))paso();}ant={x,z,s};
  golpe=Math.max(0,golpe-dt*2.4);const q=k.calma?.15:1,j=v=>(Math.random()-.5)*v*golpe*q;
  cam.position.set(x+Math.sin(bob)*.025*q,1.6+Math.sin(bob*2)*.05*q+.01*Math.sin(T*1.7),z);
  cam.rotation.set(pitch+Math.sin(bob*2+1)*.008*q+j(.12),yaw+j(.09),Math.sin(bob)*.014*q+j(.1));
  // linterna: se enciende tras pasar la reja y falla con la estática
  const enc=T>=T3+3.1;luz.intensity=!enc?0:T>T5&&T<T5+.7&&Math.random()<.4?.5:T<T3+3.35&&Math.random()<.5?.3:1.7;
  if(cam.aspect!==k.aspect()){cam.aspect=k.aspect();cam.updateProjectionMatrix();}}

/* ---------- CONTROL ---------- */
function iniciar(){if(on)return;on=true;$('app').classList.add('intro');abrirVideo();}
function iniciarCine(){T=0;cue=0;bob=0;ant=null;golpe=0;grillo=0;subI=-2;letras=-1;
  try{const c=$('celf');foto(c.getContext('2d'),c.width,c.height);escribe();subtitulo();$('negro').style.opacity=1;construir();abrirAudio();}catch(e){console.warn('Introducción no disponible',e);terminar();}}
function terminar(){if(!on)return;on=false;try{localStorage.setItem(INTRO_CLAVE,'1');}catch(e){}
  cerrarVideo();cerrarAudio();destruir();$('app').classList.remove('intro');$('grain').style.opacity='';$('sub').style.opacity=0;k.fin();}

/* ---------- VIDEO ---------- */
const VIDEO='media/intro.mp4',ESPERA=10; // segundos sin avanzar antes de pasar al respaldo
const vd=$('video');let enVideo=false,quieto=0,vt=0,volumen=null;
// la primera vez se va descargando desde la pantalla de inicio
if(!introVista()){vd.preload='auto';vd.src=VIDEO;}
function abrirVideo(){enVideo=true;quieto=0;vt=0;$('app').classList.add('video');
  // el sonido de fondo del juego calla mientras dura el video
  const a=k.audio();if(a){volumen=a.master.gain.value;a.master.gain.value=0;}
  if(!vd.getAttribute('src'))vd.src=VIDEO;else if(vd.error)vd.load();
  vd.muted=false;vd.volume=1;reproducir();}
// AbortError es una pausa (llamada, cambio de app): no es un fallo del video
function reproducir(){const p=vd.play();p&&p.catch&&p.catch(e=>{if(e.name!=='AbortError'&&!vt)respaldo(e);});}
function cerrarVideo(){if(!enVideo)return;enVideo=false;vd.pause();vd.removeAttribute('src');vd.load();$('app').classList.remove('video');aviso('');
  const a=k.audio();if(a&&volumen!==null)a.master.gain.value=volumen;volumen=null;}
function respaldo(e){if(!enVideo)return;console.warn('Video de introducción no disponible, se usa la cinemática',e);cerrarVideo();iniciarCine();}
function aviso(t){const e=$('sub');if(e.textContent!==t)e.textContent=t;e.style.opacity=t?1:0;}
function cuadroVideo(dt){if(vd.currentTime!==vt){vt=vd.currentTime;quieto=0;aviso('');return;}
  if(vd.ended)return;
  if(vd.paused&&vt){aviso('Toca la pantalla para continuar');return;}
  quieto+=dt;if(quieto>ESPERA)respaldo('no avanza');else if(quieto>1)aviso('Cargando…');}
vd.addEventListener('ended',()=>{if(enVideo)terminar();});
vd.addEventListener('error',()=>{if(enVideo)respaldo(vd.error&&vd.error.message);});
document.addEventListener('visibilitychange',()=>{if(!enVideo)return;if(document.hidden)vd.pause();else reproducir();});

function cuadro(dt){if(enVideo){cuadroVideo(dt);return;}
  try{T+=dt;while(cue<CUES.length&&T>=CUES[cue][0])CUES[cue++][1]();
    if(T>=FIN){terminar();return;}
    escribe();subtitulo();reloj();ambiente(dt);$('negro').style.opacity=negro();
    $('grain').style.opacity=T>=T5&&T<T5+.6?.32:T>=T5&&T<T6?.17:'';
    camara(dt);const s=T<T4?ext:int;if(cam.parent!==s)s.add(cam);k.renderer.render(s,cam);
  }catch(e){console.warn('Introducción interrumpida',e);terminar();}}
function saltar(e){e.preventDefault();e.stopPropagation();terminar();}
// toque sobre SALTAR, con 10 px de margen, en coordenadas del juego
function enSaltar(t){const p=k.gp(t),b=$('skip'),x=p.x-b.offsetLeft,y=p.y-b.offsetTop;return x>-10&&y>-10&&x<b.offsetWidth+10&&y<b.offsetHeight+10;}
document.addEventListener('touchstart',e=>{if(on&&[...e.changedTouches].some(enSaltar))saltar(e);},{passive:false,capture:true});
$('skip').addEventListener('click',saltar);
// si el sistema pausó el video, un toque lo reanuda
document.addEventListener('click',()=>{if(enVideo&&vd.paused&&vt&&!vd.ended)reproducir();});
addEventListener('keydown',e=>{if(on&&e.code==='Escape')terminar();});
return{iniciar,cuadro,get activa(){return on;}};
}
