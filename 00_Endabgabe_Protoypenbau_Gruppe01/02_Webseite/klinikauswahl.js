import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {farben} from './klinikfarben.js';
const families={glass:'Glas',slab:'Decken',wood:'Holz',concrete:'Beton',precast:'Fertigteile',steel:'HEB-Träger',roof:'Dächer',wall:'Wände',frame:'Fensterrahmen',light:'Lichteinlässe',other:'Übrige Flächen'};
const hidden=new Set();
function tags(id){
 if(Object.hasOwn(assigned,id))return [assigned[id]||'other'];
 return farben[id].groups.length?farben[id].groups:['other'];
}
const $=id=>document.getElementById(id);
const select=$('gruppe'), box=$('bild'), slots=new Map();
const key='klinik-mza-farbgruppen-v1';
let assigned={};
try {assigned=JSON.parse(localStorage.getItem(key))||{}} catch {}
const option=(s,value,label)=>s.add(new Option(label,value));
option(select,'all','Gesamte Klinik');
for(const [id,name] of Object.entries(families)) option(select,id,name);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,5000);
scene.background=new T.Color(0xe9efeb);
const render=new T.WebGLRenderer({antialias:true});
box.append(render.domElement);render.setPixelRatio(Math.min(2,devicePixelRatio));
const orbit=new OrbitControls(camera,render.domElement);
const draw=()=>render.render(scene,camera);
orbit.addEventListener('change',draw);
scene.add(new T.HemisphereLight(0xffffff,0xdfd8cc,2.4));
const ghost=new T.MeshBasicMaterial({color:0x899e94,transparent:true,opacity:.08,depthWrite:false,side:T.DoubleSide});
const active=new T.MeshBasicMaterial({color:0xef842b,side:T.DoubleSide});
const switches=new Map();
for(const [kind,name] of Object.entries(families)){
 const label=document.createElement('label'),input=document.createElement('input'),caption=document.createTextNode(name);
 input.type='checkbox';input.checked=true;
 input.onchange=()=>{if(input.checked)hidden.delete(kind);else hidden.add(kind);refresh()};
 label.append(input,caption);$('filter').append(label);switches.set(kind,{input,caption,name});
}
function refresh(){
 const group=select.value;
 let count=0;
 $('liste').replaceChildren();
 for(const [id,slot] of slots){
  const groups=tags(id),visible=groups.every(k=>!hidden.has(k));
  const hit=visible&&(group==='all'||group==='slot'+id||groups.includes(group));
  for(const [mesh] of slot.meshes) mesh.visible=visible;
  for(const [mesh,original] of slot.meshes) mesh.material=group==='all'?original:hit?active:ghost;
  if(hit){count+=slot.meshes.length;const li=document.createElement('li');li.textContent='Farbgruppe '+(id+1)+' · '+farben[id].names.join(' / ')+' · Modellflächen: '+slot.meshes.length;$('liste').append(li)}
 }
 $('stand').textContent=count?(group==='all'?'Sichtbare Klinikflächen. ':'Alle zugehörigen Modellflächen orange markiert. ')+'Geometriegruppen: '+count:'Keine sichtbaren Modellflächen für diese Auswahl.';
 for(const [kind,{input,caption,name}] of switches){
  const n=[...slots].filter(([id])=>tags(id).includes(kind)).reduce((a,[,s])=>a+s.meshes.length,0);
  input.disabled=!n;caption.textContent=name+' ('+n+')';
 }
 draw();
}
select.onchange=refresh;
function configure(c){if(c&&Object.hasOwn(families,c.kind)){select.value=c.kind;if(slots.size)refresh()}}
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data?.action==='configure')configure(e.data.config)});
configure(JSON.parse(frameElement?.dataset.request||'null'));
new ResizeObserver(()=>{if(!box.clientWidth)return;render.setSize(box.clientWidth,box.clientHeight,false);camera.aspect=box.clientWidth/box.clientHeight;camera.updateProjectionMatrix();draw()}).observe(box);
new GLTFLoader().load('../01_Grundage_Dateien/MZA_Haus_1.glb',g=>{
 scene.add(g.scene);g.scene.updateMatrixWorld(true);
 const bounds=new T.Box3();
 g.scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const b=new T.Box3().setFromObject(mesh);
  if(b.getSize(new T.Vector3()).x>200){mesh.visible=false;return}
  bounds.union(b);
  const id=g.parser.associations.get(mesh.material).materials;
  if(!slots.has(id))slots.set(id,{meshes:[]});
  slots.get(id).meshes.push([mesh,mesh.material]);
 });
 const center=bounds.getCenter(new T.Vector3()),radius=bounds.getBoundingSphere(new T.Sphere()).radius;
 orbit.target.copy(center);camera.position.copy(center).addScaledVector(new T.Vector3(1,.7,1).normalize(),radius*3);orbit.update();
 for(const [id,slot] of [...slots].sort((a,b)=>a[0]-b[0])){
  const name='Farbgruppe '+(id+1);option(select,'slot'+id,name);
  const label=document.createElement('label'),swatch=document.createElement('i'),s=document.createElement('select');
  swatch.style.background='#'+slot.meshes[0][1].color.getHexString();
  option(s,'auto','Modellzuordnung');option(s,'','Ohne Zuordnung');for(const [k,v] of Object.entries(families))option(s,k,v);
  s.value=assigned[id]??'auto';s.onchange=()=>{if(s.value==='auto')delete assigned[id];else assigned[id]=s.value;localStorage.setItem(key,JSON.stringify(assigned));select.value=Object.hasOwn(families,s.value)?s.value:'slot'+id;refresh()};
  const preview=document.createElement('button');preview.textContent=name+' · '+farben[id].names.join(' / ');preview.onclick=()=>{select.value='slot'+id;refresh()};
  s.setAttribute('aria-label',name+' zuordnen');label.append(swatch,preview,' ',s);$('zuordnung').append(label);
 }
 refresh();
},undefined,()=>{$('stand').textContent='Das Klinikmodell konnte nicht geladen werden.'});
