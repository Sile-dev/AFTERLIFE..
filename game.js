(() => {
const $=id=>document.getElementById(id);
const studio=$("studio"),intro=$("intro"),game=$("game"),bar=$("loadbar"),loadtext=$("loadtext");
setTimeout(()=>{studio.classList.add("hidden");intro.classList.remove("hidden");startLoading()},1900);
let ready=false,load=0;
function startLoading(){const timer=setInterval(()=>{load=Math.min(100,load+1);bar.style.width=load+"%";loadtext.textContent=`LOADING THE CITY · ${load}%`;if(load>=100){clearInterval(timer);ready=true;$("startNow").style.display="inline-block";loadtext.textContent="CITY READY · ENTER WHEN READY"}},200)}
$("startNow").onclick=()=>{intro.classList.add("hidden");game.classList.remove("hidden");try{init()}catch(err){console.error("AFTERLIFE startup error:",err);$("fatalMessage").textContent="The 3D engine failed to start: "+(err?.message||"unknown error")+". Check your internet connection, then reload.";$("fatalError").classList.remove("hidden")}};
let scene,camera,renderer,player,clock3,keys={},moving=false,paused=false,worldObjects=[],pedestrians=[],cars=[],gang=[],cash=2500,rep=0,mission=0,elapsed=0,toastTimer;
let health=100,ammo=24,vehicle=null,shots=0,missionStage=0,saveTimer=0;
const mapCanvas=$("map"),mctx=mapCanvas.getContext("2d");
function toast(t){$("toast").textContent=t;$("toast").style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").style.opacity=0,2600)}
function mat(color,rough=.8){return new THREE.MeshStandardMaterial({color,roughness:rough})}
function box(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);scene.add(o);return o}
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x8c9ba5);scene.fog=new THREE.Fog(0x8c9ba5,65,230);
 camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,400);
 renderer=new THREE.WebGLRenderer({canvas:$("world"),antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2.25));renderer.setSize(innerWidth,innerHeight);
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.info.autoReset=true;
 scene.add(new THREE.HemisphereLight(0xdbe8f0,0x34302a,1.55));
 const sun=new THREE.DirectionalLight(0xffe1bd,3.0);sun.position.set(-35,65,25);sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-100;sun.shadow.camera.right=100;sun.shadow.camera.top=100;sun.shadow.camera.bottom=-100;
 sun.shadow.bias=-0.00025;sun.shadow.normalBias=0.025;scene.add(sun);
 buildCity();buildPlayer();loadGame();updateHud();clock3=new THREE.Clock();camera.position.set(0,7,12);camera.lookAt(player.position);
 addEvents();animate();toast("Welcome to Port Harcourt. Find the gold marker to begin.");
}
function buildCity(){
 const ground=mat(0x51534c);const floor=new THREE.Mesh(new THREE.PlaneGeometry(260,260),ground);floor.rotation.x=-Math.PI/2;floor.position.y=-.08;floor.receiveShadow=true;scene.add(floor);
 // road grid
 const road=mat(0x25282b),line=mat(0xd6c9a1),side=mat(0x77766d);
 for(let i=-4;i<=4;i++){
  box(9,.04,250,road,i*28,.01,0);box(250,.04,9,road,0,.012,i*28);
  box(.12,.05,250,line,i*28,.04,0);box(250,.05,.12,line,0,.04,i*28);
 }
 // sidewalks and varied city blocks
 const colors=[0x77746c,0x9b8c78,0x5d6467,0x8b7765,0x6d7470,0xa08f78];
 for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){
  if(Math.abs(x)%2===0&&Math.abs(z)%2===0)continue;
  const bx=x*28+(Math.random()-.5)*7,bz=z*28+(Math.random()-.5)*7;
  const w=8+Math.random()*9,d=8+Math.random()*9,h=5+Math.random()*23;
  const b=box(w,h,d,mat(colors[Math.floor(Math.random()*colors.length)],.94),bx,h/2,bz);b.castShadow=true;b.receiveShadow=true;
  // roof details
  if(Math.random()>.45)box(w*.25,.6,d*.25,mat(0x383b3d),bx,h+.3,bz);
  // windows
  const win=mat(0x243b4a,.18);
  for(let yy=2.3;yy<h-1;yy+=2.6){for(let xx=-w/2+1.2;xx<w/2-1;xx+=2.4){box(.75,1.1,.08,win,bx+xx,yy,bz+d/2+.05)}}
  // roadside palms / trees
  if(Math.random()>.3){const tx=bx+(Math.random()-.5)*12,tz=bz+11;const trunk=box(.45,3,.45,mat(0x59432d),tx,1.5,tz);const crown=new THREE.Mesh(new THREE.SphereGeometry(1.8,7,6),mat(0x31543b));crown.position.set(tx,3.8,tz);scene.add(crown)}
 }
 // street lamps
 for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){const lx=x*28+5,lz=z*28+5;box(.16,4,.16,mat(0x252525),lx,2,lz);box(.8,.12,.3,mat(0xd4c08b),lx,4,lz)}
 // mission marker
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.5,.16,8,32),new THREE.MeshBasicMaterial({color:0xe5b65d}));ring.rotation.x=Math.PI/2;ring.position.set(7,.25,-12);scene.add(ring);ring.userData.pulse=true;worldObjects.push(ring);
 // landmark sign
 const sign=box(8,2,.25,mat(0x17191a),-13,5,-25);const label=makeText("PORT HARCOURT",0xc6a76f);label.position.set(-13,5,-24.8);scene.add(label);
 // pedestrians
 for(let i=0;i<34;i++)spawnPed();
 // vehicles
 for(let i=0;i<13;i++)spawnCar();
 for(let i=0;i<7;i++)spawnGangMember();
}
function makeText(text,color){const c=document.createElement("canvas");c.width=512;c.height=128;const x=c.getContext("2d");x.fillStyle="#101214";x.fillRect(0,0,512,128);x.fillStyle="#"+color.toString(16).padStart(6,"0");x.font="bold 48px Arial";x.textAlign="center";x.fillText(text,256,82);const t=new THREE.CanvasTexture(c);const m=new THREE.MeshBasicMaterial({map:t,transparent:true});const o=new THREE.Mesh(new THREE.PlaneGeometry(8,2),m);return o}

function spawnGangMember(){
 const g=new THREE.Group(),shirt=mat(0x34252a),skin=mat(0x704a38);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.7,3,7),shirt);body.position.y=1.12;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.24,9,8),skin);head.position.y=1.78;g.add(head);
 const band=new THREE.Mesh(new THREE.BoxGeometry(.48,.1,.42),mat(0x9b342b));band.position.y=1.98;g.add(band);
 g.position.set((Math.random()-.5)*95,0,(Math.random()-.5)*95);
 g.userData={hp:2,alert:false,attack:0,roam:Math.random()*6.28};
 scene.add(g);gang.push(g);
}
function saveGame(){
 try{localStorage.setItem("afterlife-save",JSON.stringify({cash,rep,mission,health,ammo,missionStage,player:{x:player.position.x,z:player.position.z}}))}catch(e){}
}
function loadGame(){
 try{const s=JSON.parse(localStorage.getItem("afterlife-save")||"null");if(s){cash=s.cash??cash;rep=s.rep??rep;mission=s.mission??mission;health=s.health??health;ammo=s.ammo??ammo;missionStage=s.missionStage??missionStage;if(s.player){player.position.set(s.player.x||0,0,s.player.z||0)}}}catch(e){}
}
function updateHud(){
 $("cash").textContent=cash.toLocaleString();$("rep").textContent=rep;$("health").textContent=Math.max(0,Math.ceil(health));
}
function fireWeapon(){
 if(paused||vehicle)return;
 if(ammo<=0){toast("OUT OF AMMO · FIND A SUPPLY");return}
 ammo--;shots++;
 // Target the closest hostile roughly in front of the player.
 let target=null,best=17;
 const facing=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));
 gang.forEach(g=>{if(g.userData.hp<=0)return;const delta=g.position.clone().sub(player.position);const d=delta.length();delta.y=0;if(d<best&&d>0.1&&facing.dot(delta.normalize())>.45){best=d;target=g}});
 if(target){
  target.userData.hp--;
  if(target.userData.hp<=0){scene.remove(target);cash+=350;rep+=5;toast("RIVAL CREW MEMBER DEFEATED · +₦350 · +5 REP");updateHud();if(gang.filter(g=>g.userData.hp>0).length===0){missionStage=2;setMission("DISTRICT SECURED","The rival crew has been pushed back. Return to your contact.");}}
  else toast("HIT CONFIRMED");
 }else toast("SHOT FIRED · NO TARGET IN SIGHT");
 $("ammoLabel") && ($("ammoLabel").textContent=ammo);
}
function setMission(title,desc){$("missionTitle").textContent=title;$("missionDesc").textContent=desc}
function nearestVehicle(){
 let found=null,dist=5;
 cars.forEach(c=>{const d=c.position.distanceTo(player.position);if(d<dist){found=c;dist=d}});
 return found;
}
function toggleVehicle(){
 if(vehicle){player.position.copy(vehicle.position);player.position.x+=2.5;vehicle=null;$("vehicleLabel").textContent="ON FOOT";toast("EXITED VEHICLE");return}
 const c=nearestVehicle();if(c){vehicle=c;$("vehicleLabel").textContent="DRIVING";toast("VEHICLE ENTERED · USE MOVEMENT CONTROLS TO DRIVE")}
}

function buildPlayer(){
 player=new THREE.Group();const skin=mat(0x8b6045),shirt=mat(0x242a2e),pants=mat(0x17191d),shoe=mat(0x090a0b);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.8,4,8),shirt);torso.position.y=1.35;player.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.32,12,10),skin);head.position.y=2.15;player.add(head);
 const legs=[];for(let s of [-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.19,.65,3,7),pants);leg.position.set(s*.23,.55,0);player.add(leg);legs.push(leg);const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.65,3,7),skin);arm.position.set(s*.57,1.35,0);player.add(arm)}
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.34,16,10,0,Math.PI*2,0,Math.PI/2),mat(0x111315));cap.position.y=2.38;player.add(cap);
 const brim=new THREE.Mesh(new THREE.BoxGeometry(.48,.06,.28),mat(0x090a0b));brim.position.set(0,2.31,.25);player.add(brim);
 const chain=new THREE.Mesh(new THREE.TorusGeometry(.22,.025,6,20),mat(0xc5a45e,.35));chain.position.set(0,1.66,.39);player.add(chain);
 player.position.set(0,0,0);scene.add(player);player.userData.legs=legs;
}
function spawnPed(){const g=new THREE.Group();const shirt=mat([0x873f32,0x314a58,0x5a5945,0x8c744c][Math.floor(Math.random()*4)]);const body=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.65,3,7),shirt);body.position.y=1.1;g.add(body);const h=new THREE.Mesh(new THREE.SphereGeometry(.23,8,7),mat(0x8b6045));h.position.y=1.75;g.add(h);g.position.set((Math.random()-.5)*210,0,(Math.random()-.5)*210);g.userData={a:Math.random()*6.28,s:.5+Math.random()*.6};scene.add(g);pedestrians.push(g)}
function spawnCar(){const g=new THREE.Group();const color=[0x992f26,0x252a30,0xd0c8b5,0x263f56,0x8b762e][Math.floor(Math.random()*5)];const body=new THREE.Mesh(new THREE.BoxGeometry(2.2,.75,4.3),mat(color,.45));body.position.y=.65;g.add(body);const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.65,.8,2.1),mat(0x26343b,.25));cabin.position.set(0,1.35,-.15);g.add(cabin);const wheelmat=mat(0x090909);for(let x of [-1,1])for(let z of [-1.35,1.35]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.22,12),wheelmat);w.rotation.z=Math.PI/2;w.position.set(x,.38,z);g.add(w)}g.position.set((Math.random()-.5)*200,0,(Math.random()-.5)*200);g.rotation.y=Math.random()*Math.PI*2;g.userData={speed:.6+Math.random()*1.4,angle:g.rotation.y};scene.add(g);cars.push(g)}
function addEvents(){
 addEventListener("resize",()=>{if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2.25))});
 addEventListener("keydown",e=>{keys[e.key.toLowerCase()]=true;if(e.key==="Escape")togglePause();if(e.key.toLowerCase()==="e")interact()});
 addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
 addEventListener("keydown",e=>{if(e.key.toLowerCase()==="f")fireWeapon();if(e.key.toLowerCase()==="e")toggleVehicle();});

 $("interact").onclick=interact;$("fire").onclick=fireWeapon;$("sprint").onpointerdown=()=>keys.shift=true;$("sprint").onpointerup=()=>keys.shift=false;
 $("resume").onclick=togglePause;$("restart").onclick=()=>location.reload();
 const stick=$("stick");let active=false,origin={x:0,y:0};stick.addEventListener("pointerdown",e=>{active=true;stick.setPointerCapture(e.pointerId);origin={x:e.clientX,y:e.clientY}});
 stick.addEventListener("pointermove",e=>{if(!active)return;const dx=e.clientX-origin.x,dy=e.clientY-origin.y;keys.jx=Math.max(-1,Math.min(1,dx/38));keys.jy=Math.max(-1,Math.min(1,dy/38));stick.querySelector("i").style.transform=`translate(${keys.jx*25}px,${keys.jy*25}px)`});
 const stop=()=>{active=false;keys.jx=keys.jy=0;stick.querySelector("i").style.transform=""};stick.addEventListener("pointerup",stop);stick.addEventListener("pointercancel",stop);
}
function togglePause(){paused=!paused;$("pause").classList.toggle("hidden",!paused)}
function interact(){
 if(paused)return;
 const dist=player.position.distanceTo(new THREE.Vector3(7,0,-12));
 if(dist<5){
 if(missionStage===0){missionStage=1;mission++;cash+=1500;rep+=10;setMission("PROVE YOURSELF","A rival crew is causing trouble nearby. Defeat the marked crew members.");toast("MISSION STARTED · +₦1,500 · +10 REP");}
 else if(missionStage===2){missionStage=3;mission++;cash+=2500;rep+=20;setMission("THE CITY KNOWS YOUR NAME","You have secured this block. Explore the district and build your reputation.");toast("MISSION COMPLETE · +₦2,500 · +20 REP");}
 else toast("OBJECTIVE IN PROGRESS · CLEAR THE RIVAL CREW");
 updateHud();saveGame();
 }
 else {const near=pedestrians.find(p=>p.position.distanceTo(player.position)<3);if(near){toast("Local: Keep your head down. This city has its own rules.");}else toast("No interaction nearby. Follow the gold marker.");}
}
function animate(){
 requestAnimationFrame(animate);if(paused)return;const dt=Math.min(clock3.getDelta(),.04);elapsed+=dt;
 const forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-(keys.jy||0);
 const side=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+(keys.jx||0);
 const speed=(keys.shift?10:6)*dt;const dir=new THREE.Vector3(side,0,forward);if(dir.length()>1)dir.normalize();
 if(dir.length()>.01){
 if(vehicle){vehicle.position.x+=dir.x*speed*2.2;vehicle.position.z-=dir.z*speed*2.2;vehicle.rotation.y=player.rotation.y;}
 else {player.position.x+=dir.x*speed;player.position.z-=dir.z*speed;}player.rotation.y=Math.atan2(dir.x,dir.z);player.userData.legs.forEach((l,i)=>l.rotation.x=Math.sin(elapsed*12+i*Math.PI)*.65)}else player.userData.legs.forEach(l=>l.rotation.x=0);
 if(vehicle){player.position.copy(vehicle.position);player.position.y=0;}
 player.position.x=THREE.MathUtils.clamp(player.position.x,-118,118);player.position.z=THREE.MathUtils.clamp(player.position.z,-118,118);
 gang.forEach(g=>{if(g.userData.hp<=0)return;const d=g.position.distanceTo(player.position);if(d<19){g.userData.alert=true;const v=player.position.clone().sub(g.position);v.y=0;if(d>1.8){v.normalize();g.position.addScaledVector(v,dt*1.4);g.rotation.y=Math.atan2(v.x,v.z)}else{g.userData.attack+=dt;if(g.userData.attack>1.5){health=Math.max(0,health-7);g.userData.attack=0;updateHud();if(health<=0){health=100;cash=Math.max(0,cash-500);player.position.set(0,0,0);toast("YOU WERE TAKEN DOWN · ₦500 LOST · RESPAWNED");updateHud();}}}}else{g.userData.roam+=dt*.15;g.position.x+=Math.cos(g.userData.roam)*dt*.3;g.position.z+=Math.sin(g.userData.roam)*dt*.3;}});
 saveTimer+=dt;if(saveTimer>8){saveTimer=0;saveGame();}
 pedestrians.forEach(p=>{p.userData.a+=Math.sin(elapsed+p.id)*.003;p.position.x+=Math.cos(p.userData.a)*p.userData.s*dt*.35;p.position.z+=Math.sin(p.userData.a)*p.userData.s*dt*.35;if(p.position.distanceTo(player.position)<1.2){p.userData.a+=Math.PI}});
 cars.forEach(c=>{c.position.x+=Math.sin(c.userData.angle)*c.userData.speed*dt;c.position.z+=Math.cos(c.userData.angle)*c.userData.speed*dt;if(Math.abs(c.position.x)>125||Math.abs(c.position.z)>125)c.userData.angle+=Math.PI});
 worldObjects.forEach(o=>{if(o.userData.pulse){o.position.y=.25+Math.sin(elapsed*2)*.18;o.rotation.z+=dt*.4}});
 const target=new THREE.Vector3(player.position.x,player.position.y+2,player.position.z);const offset=new THREE.Vector3(0,6.5,10).applyAxisAngle(new THREE.Vector3(0,1,0),player.rotation.y);camera.position.lerp(target.clone().add(offset),1-Math.pow(.001,dt));camera.lookAt(target);
 renderer.render(scene,camera);drawMap();const mins=Math.floor(elapsed/60),secs=Math.floor(elapsed%60);$("clock").textContent=`${String(8+mins%12).padStart(2,"0")}:${String(secs).padStart(2,"0")}`;
}
function drawMap(){const w=150,h=150;mctx.clearRect(0,0,w,h);mctx.fillStyle="#151b1c";mctx.fillRect(0,0,w,h);mctx.strokeStyle="#555b59";mctx.lineWidth=3;for(let i=0;i<9;i++){mctx.beginPath();mctx.moveTo(i*18,0);mctx.lineTo(i*18,150);mctx.stroke();mctx.beginPath();mctx.moveTo(0,i*18);mctx.lineTo(150,i*18);mctx.stroke()}const px=75+player.position.x*.45,pz=75+player.position.z*.45;mctx.fillStyle="#e8bb67";mctx.beginPath();mctx.arc(75+7*.45,75-12*.45,4,0,7);mctx.fill();mctx.fillStyle="#fff";mctx.beginPath();mctx.arc(px,pz,4,0,7);mctx.fill()}
})();