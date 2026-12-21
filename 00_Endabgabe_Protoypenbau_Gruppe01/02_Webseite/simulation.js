import {reuseLayer} from './reuseteile.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const el=id=>document.getElementById(id);
const scene=new T.Scene();
scene.background=new T.Color(0xe8eee8);
const camera=new T.PerspectiveCamera(36,1,.1,2400);
const stages=[
  [0,'Bestand','Haus 1 im Ausgangszustand. Links liegt der Bestand, rechts das neue Baufeld.'],
  [.24,'Rückbau','Das Gebäudemodell wird geschossweise ausgeblendet. Die farbigen Ersatzkörper zeigen zwei getrennte Bauteilgruppen.'],
  [.50,'Verladung','Acht Profilträger liegen auf dem orangefarbenen LKW. Acht Flächenelemente liegen separat auf dem grünen LKW.'],
  [.60,'Transport','Beide Fahrzeuge erreichen das neue Baufeld. Die Bauteile behalten ihre Zuordnung zum Fahrzeug.'],
  [1,'Wiederaufbau','Dieselben acht Träger und acht Flächenelemente bilden den Zielentwurf. Die dunklen Stützen sind ergänzte Bauteile.']
];
let renderer,controls,ready=false,playing=false,time=0,last=0;
const clip=new T.Plane(new T.Vector3(0,-1,0),30);
const mat=color=>new T.MeshStandardMaterial({color,roughness:.83});
const material={steel:mat(0xc66724),slab:mat(0x5c907a),support:mat(0x3e5551),rubber:mat(0x263531),bed:mat(0x515e58),glass:mat(0x9dc6ce)};
function block(parent,x,y,z,w,h,d,m){
 const obj=new T.Mesh(new T.BoxGeometry(w,h,d),m);obj.position.set(x,y,z);parent.add(obj);return obj;
}
function vec(x,y,z){return new T.Vector3(x,y,z)}
function truck(z,paint){
 const g=new T.Group();scene.add(g);g.position.set(-7,0,z);
 block(g,0,1.08,0,7.3,.28,2.1,material.bed);
 block(g,4.27,1.66,0,1.65,1.7,2.15,paint);
 block(g,4.65,1.99,0,.94,.59,2.18,material.glass);
 for(const x of [-2.7,-1.6,3.98])for(const side of [-1,1]){
 const wheel=new T.Mesh(new T.CylinderGeometry(.56,.56,.27,14),material.rubber);
 wheel.rotation.x=Math.PI/2;wheel.position.set(x,.59,side);g.add(wheel);}
 return g;
}
const trucks=[truck(5.5,material.steel),truck(8.7,material.slab)];
const parts=[],posts=[];
for(let i=0;i<8;i++){
 const beam=new T.Group();scene.add(beam);
 for(const y of [-.135,.135])block(beam,0,y,0,5,.06,.27,material.steel);
 block(beam,0,0,0,5,.22,.07,material.steel);
 parts.push({obj:beam,i,type:0});
 parts.push({obj:block(scene,0,0,0,5,.15,1.12,material.slab),i,type:1});
}
for(let i=0;i<16;i++)posts.push(block(scene,0,0,0,.22,1,.22,material.support));
const floor=mat(0xcfdace);
block(scene,0,-.18,0,58,.28,34,floor);
block(scene,0,-.015,7.1,54,.08,6.9,mat(0xb3bab4));
function sign(x,z,label){
 const c=document.createElement('canvas');c.width=640;c.height=100;
 const ctx=c.getContext('2d');ctx.fillStyle='#23473e';ctx.fillRect(0,0,640,100);ctx.fillStyle='white';ctx.textAlign='center';ctx.font='42px Segoe UI';ctx.fillText(label,320,65);
 const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));s.scale.set(6.4,1,1);s.position.set(x,.7,z);scene.add(s);
}
sign(12,-9,'Neues Baufeld');
scene.add(new T.HemisphereLight(0xfffaf0,0x899e92,2.1));
const sun=new T.DirectionalLight(0xfff1de,2.2);sun.position.set(-14,28,17);scene.add(sun);
const unit=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
function target(i,type){
 const upper=el('variant').value==='haus';
 const bay=upper?0:Math.floor(i/4),row=i%4,level=upper?Math.floor(i/4):0;
 return vec(12+(bay-(upper?0:.5))*5,2.65+level*2.7+(type?.24:0),-4.1+row*1.12);
}
function lift(obj,a,b,f,height){
 obj.position.lerpVectors(a,b,f);obj.position.y+=Math.sin(Math.PI*f)*height;
}
function display(t){
 time=t;el('time').value=Math.round(t*1000);
 const pav=el("variant").value==="pavillon";
 const route=unit(t,.50,.69);trucks.forEach(g=>g.position.x=-7+19*route);
 clip.constant=modelHeight*(1-unit(t,.035,.28))-.03;
 if(building)building.visible=layer.active||t<.28;
 if(building&&building.userData.inspect!==layer.active){
 building.userData.inspect=layer.active;
 building.traverse(o=>{if(!o.isMesh)return;const m=o.material;m.transparent=layer.active||o.userData.baseOpacity<1;m.opacity=layer.active?.23:o.userData.baseOpacity;m.depthWrite=!layer.active;m.needsUpdate=true});
 }
 if(layer.active)clip.constant=modelHeight;
 layer.update(t,pav,trucks);
 for(const {obj,i,type} of parts){
  const k=7-i,emerge=.035+k*.014;
  const a=vec(-12,1+Math.floor(i/2)*1.12+type*.25,-4+(i%2)*1.2);
  const stack=vec(trucks[type].position.x,1.45+Math.floor(i/(type?1:4))*(type?.16:.34),trucks[type].position.z+(type?0:(i%4-1.5)*.37));
  const start=.23+k*.020+type*.006,end=start+.12;
  const unload=.69+i*.021+type*.065;
  obj.visible=!pav&&!layer.active&&t>=emerge;
  if(t<start)obj.position.copy(a);
  else if(t<end)lift(obj,a,stack,unit(t,start,end),3.6);
  else if(t<unload)obj.position.copy(stack);
  else lift(obj,stack,target(i,type),unit(t,unload,unload+.095),3.2);
 }
 const growth=unit(t,.67,.75);
 posts.forEach((p,j)=>{const i=Math.floor(j/2),dest=target(i,0),height=dest.y-.16;
 p.visible=!pav&&!layer.active&&growth>0 && (el('variant').value!=='haus'||i>=4);
 p.scale.y=Math.max(.001,height*growth);p.position.set(dest.x+(j%2?2.36:-2.36),p.scale.y/2,dest.z)});
 const idx=t<.035?0:t<.29?1:t<.501?2:t<.69?3:4;
 const text=t>.29&&t<.50?'Die Träger und Flächenelemente werden nacheinander auf getrennte Ladeflächen gehoben.':t>.50&&t<.69?'Beide beladenen LKW fahren zum neuen Baufeld.':t>=.69&&t<.999?'Am neuen Standort werden die Träger und Flächen vom jeweiligen Fahrzeug in den gewählten Entwurf gehoben.':stages[idx][2];
 const narrative=layer.active?'Klinikmodell mit schematischen Bauteilpositionen. Die gewählte Länge ist ein Szenariowert; Achsabstand und tatsächliche Trägerlänge können abweichen.':pav?(t<.12?'Haus 1 und schematische Entnahmepositionen der Grundplattenbauteile.':t<.72?'Fünf Transportpaare bringen Klinikprofile und Plattenfelder getrennt zum Baufeld.':t<.82?'Montage der maßstäblichen Grundplatte.':t<1?'Die formgefertigten Rippen werden in der gewählten Materialvariante aufgebaut.':'Gina-Pavillon mit 29 Rippen. Das Materialkonzept lässt sich am fertigen Modell wechseln.'):text;
 if(el('status').textContent!==narrative)el('status').textContent=narrative;
 for(const b of document.querySelectorAll('.phase button'))b.setAttribute('aria-pressed',String(Number(b.dataset.phase)===idx));
}
let building,modelHeight=12,inspectionPaint;
const layer=reuseLayer(scene);
function stop(){playing=false;el('play').textContent='▶ Abspielen'}
let clinicBox,flight,phaseView=-1;
function fly(target,offset,instant=false){
 const end=target.clone().add(offset);
 if(instant){flight=null;controls.target.copy(target);camera.position.copy(end);controls.update();return}
 flight={from:camera.position.clone(),look:controls.target.clone(),end,target,at:performance.now()};
}
function home(instant=false){
 if(!clinicBox)return;
 const focus=clinicBox.getCenter(vec()),size=clinicBox.getSize(vec());
 const radius=size.length()/2;
 const distance=Math.max((size.x+.6*size.z)/(camera.aspect*2),size.y*.52+size.z*.34+size.x*.16)/Math.tan(camera.fov*Math.PI/360)+radius*.75;
 fly(focus,vec(.52,.56,1).normalize().multiplyScalar(distance),instant);
}
function closeView(){
 const selection=layer.focus();
 fly(selection.center,vec(.45,.45,1).normalize().multiplyScalar(Math.max(8,selection.radius*3.9)/Math.min(1,camera.aspect)));
}
function phaseCamera(t){
 const phase=t<.045?0:t<.25?1:t<.71?2:3;
 if(phase===phaseView)return;phaseView=phase;
 if(phase===0)home();
 else if(phase===1)fly(vec(-12,3,-3),vec(13,10,19));
 else if(phase===2)fly(vec(2,2,4),vec(11,17,34));
 else fly(vec(12,2,-3),vec(16,12,23));
}
window.addEventListener('part-focus',closeView);
function resize(){const box=el('scene');if(!box.clientWidth||!box.clientHeight)return;renderer.setSize(box.clientWidth,box.clientHeight,false);camera.aspect=box.clientWidth/box.clientHeight;camera.updateProjectionMatrix()}
const scaleBar=el('scaleBar');
function drawScale(){
 const metresPerPixel=2*camera.position.distanceTo(controls.target)*Math.tan(camera.fov*Math.PI/360)/renderer.domElement.clientHeight;
 const ideal=metresPerPixel*100,decade=10**Math.floor(Math.log10(ideal));
 const step=([1,2,5].filter(n=>n*decade<=ideal).pop()||1)*decade;
 const label=step.toLocaleString('de-DE')+' m';
 if(scaleBar.firstElementChild.textContent!==label)scaleBar.firstElementChild.textContent=label;
 scaleBar.lastElementChild.style.width=Math.round(step/metresPerPixel)+'px';
}
async function init(){
 renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.localClippingEnabled=true;
 el('scene').prepend(renderer.domElement);controls=new OrbitControls(camera,renderer.domElement);controls.maxPolarAngle=Math.PI*.48;controls.minDistance=10;controls.maxDistance=1200;home();new ResizeObserver(resize).observe(el('scene'));resize();
 const gltf=await new GLTFLoader().loadAsync('../01_Grundage_Dateien/MZA_Haus_1.glb');
 building=gltf.scene;
 // The root also includes the wider site. Frame the clinic envelope independently.
 building.position.set(-136,0,26);building.updateMatrixWorld(true);
 clinicBox=new T.Box3();const allBounds=new T.Box3().setFromObject(building);
 building.traverse(o=>{
  if(!o.isMesh)return;
  const box=new T.Box3().setFromObject(o),size=box.getSize(vec());
  if(size.x<200&&size.z<150)clinicBox.union(box);
  if(size.x>200||size.z>150){o.visible=false;return}
  const old=o.material,paint=old.clone();
  paint.color.setHex(0xa6b8b2).lerp(old.color,.09);
  if(paint.emissive)paint.emissive.setHex(0x000000);
  paint.clippingPlanes=[clip];o.material=paint;
  o.userData.baseOpacity=paint.opacity;
 });
 if(clinicBox.isEmpty())clinicBox.copy(allBounds);
 modelHeight=allBounds.max.y+.3;
 scene.add(building);
 const floors=[];
 building.traverse(o=>{if(o.isMesh&&o.visible){
  const bb=new T.Box3().setFromObject(o),s=bb.getSize(vec());
  if(s.y<.09&&s.x>15&&s.z>5)floors.push(o);
 }});
 const ray=new T.Raycaster();
 layer.anchor((x,z,level)=>{
  ray.set(vec(x,60,z),vec(0,-1,0));
  const hits=ray.intersectObjects(floors,false).filter(h=>h.point.y>=-.1);
  hits.sort((a,b)=>Math.abs(a.point.y-level)-Math.abs(b.point.y-level));
  return hits[0]?.point.y;
 });
 home(true);
 controls.addEventListener('start',()=>{flight=null});
 stages.forEach(([at,title],i)=>{const b=document.createElement('button');b.textContent=title;b.dataset.phase=i;b.onclick=()=>{leaveInspection();stop();display(at);phaseView=-1;phaseCamera(at)};document.querySelector('.phase').append(b)});
 el('time').disabled=el('play').disabled=false;ready=true;display(0);if(window.frameElement?.dataset.request)apply(JSON.parse(window.frameElement.dataset.request));
 renderer.setAnimationLoop(now=>{const delta=last?Math.min((now-last)/1000,.1):0;last=now;if(document.hidden||!window.frameElement?.getClientRects().length)return;if(playing){display(Math.min(1,time+delta/28));phaseCamera(time);if(time>=1)stop()}if(flight){const u=unit(now,flight.at,flight.at+1050),f=u*u*(3-2*u);camera.position.lerpVectors(flight.from,flight.end,f);controls.target.lerpVectors(flight.look,flight.target,f);controls.update();if(u===1)flight=null}drawScale();renderer.render(scene,camera)});
}
el('play').onclick=()=>{leaveInspection();if(playing)return stop();if(time>=1)display(0);playing=true;el('play').textContent='Ⅱ Pause'};
el('time').oninput=e=>{leaveInspection();stop();display(e.target.value/1000);phaseCamera(time)};
el('variant').onchange=()=>{leaveInspection();if(ready)display(time)};
el('preview').onclick=()=>{if(ready){leaveInspection();stop();display(1);phaseView=-1;phaseCamera(1)}};
el('frameReuse').onchange=()=>{if(ready)display(time)};
el('reset').onclick=()=>{if(ready){stop();display(0);home()}};el('focusPart').onclick=()=>{if(!layer.active)inspect();else closeView()};
function leaveInspection(){if(layer.active){layer.overlay(false);home()}}
function inspect(){
 if(!ready)return;
 const input=el('length');
 if(!input.checkValidity()||!input.value){input.reportValidity();return}
 stop();layer.set(el('family').value,Number(input.value));layer.overlay(true);display(0);
 closeView();
}
function apply(config){
 if(!ready)return;
 if(config.variant==='pavillon'){leaveInspection();el('variant').value='pavillon';home();display(0);playing=true;el('play').textContent='Ⅱ Pause'}
 else{el('length').value=config.length;el('family').value=config.kind;inspect()}
 if(window.frameElement)delete window.frameElement.dataset.request;
}
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.action==='configure')apply(e.data.config)});
el('inspection').onclick=()=>{if(layer.active){leaveInspection();display(time)}else inspect()};
el('family').onchange=inspect;el('length').oninput=()=>{if(el('length').value&&el('length').validity.valid)inspect()};
init().catch(err=>el('status').textContent='3D-Simulation konnte nicht geladen werden: '+err.message);
