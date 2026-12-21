import {createGina} from './gina.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {profiles,families,colors,fmt,piece,fresh} from './materialdaten.js';
const $=id=>document.getElementById(id);
const unit=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
const pigment=c=>new T.MeshStandardMaterial({color:c,roughness:.7});
function box(parent,x,y,z,w,h,d,m){
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;
}
function make(kind,i,l){
 const spec=piece(kind,i,l),g=new T.Group(),m=pigment(colors[kind]);
 if(kind==='steel'){
  for(const s of [-1,1])box(g,0,s*spec.h*.45,0,l,spec.h*.10,spec.b,m);
  box(g,0,0,0,l,spec.h*.8,spec.b*.08,m);
 }else box(g,0,0,0,l,spec.h,spec.b,m);
 return g;
}
export function reuseLayer(scene){
 const inspector=new T.Group(),pavilion=new T.Group();scene.add(inspector,pavilion);
 let kind='steel',length=4,active=false,selected=-1,original,loadError='',flight=[],newObjects=[],formed=[];
 const newColor=0x9a4f98;
 let floorAt;
 const types=Object.keys(families);
 const counts={steel:7,slab:4,glass:4,wood:8};
 function clearInspector(){
  inspector.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
  inspector.clear();
 }
 function rebuild(){
  clearInspector();
  // Schematic positions inside the normalized clinic envelope.
  for(let k=0;k<types.length;k++){
   const family=types[k];
   for(let i=0;i<counts[family];i++){
    const obj=make(family,i,length);
    const x=-23+(i%2)*5,z=-8+Math.floor(i/2)*2.1+k*.32;
    const elevation=floorAt?.(x,z,6+3*Math.floor(i/3))??6;
    const half=piece(family,i,length).h/2;
    obj.position.set(x,elevation+(family==='steel'?-half:half),z);
    obj.visible=family===kind;
    obj.userData.family=family;obj.userData.index=i;const highlight=family===kind&&(selected<0||selected===i);
    obj.traverse(o=>{if(o.isMesh){o.material.color.setHex(highlight?0xff8a15:0x688879);o.material.transparent=!highlight;o.material.opacity=highlight?1:.13;o.material.depthWrite=highlight;o.material.depthTest=!highlight;o.renderOrder=highlight?4:2}});
    inspector.add(obj);
   }
  }
  $('rowList').replaceChildren();
  for(let i=0;i<counts[kind];i++){
   const data=piece(kind,i,length),tr=document.createElement('tr');
   const btn=document.createElement('button');btn.textContent=data.name+' · '+String(i+1).padStart(2,'0');btn.onclick=()=>{selected=selected===i?-1:i;rebuild();window.dispatchEvent(new Event("part-focus"))};
   btn.setAttribute('aria-pressed',String(selected===i));const td=tr.insertCell();td.append(btn);
   for(const v of [fmt(data.h*1000,0)+' × '+fmt(data.b*1000,0),fmt(data.l),fmt(data.kg,1)])tr.insertCell().textContent=v;
   $('rowList').append(tr);
  }
  const spec=piece(kind,Math.max(selected,0),length);
  $('weightNote').textContent=kind==='steel'?'Nennmasse je Meter × Szenariolänge. Ein Modellträger je im Plan genanntem Profiltyp.':'Masse aus Volumen × '+spec.unit+'. Stückzahl und Maße sind Entwurfsannahmen.';
 }
 function set(k,l){if(types.includes(k))kind=k;if(Number.isFinite(l)&&l>0)length=l;selected=-1;$('family').value=kind;$('length').value=length;rebuild()}
 function overlay(on){active=on;inspector.visible=on;$('listPanel').hidden=!on;$('inspection').setAttribute('aria-pressed',String(on))}
 const drawGina=createGina(pavilion,make);pavilion.visible=false;inspector.visible=false;set(kind,length);
 $('newList').innerHTML=fresh.map(([name,qty])=>'<li><b>'+name+'</b> · '+qty+'</li>').join('');
 function update(t,isPav,trucks){
  pavilion.visible=isPav&&!active;$('pavFacts').hidden=!isPav;$('ginaMode').hidden=!isPav;
  $('legend').textContent=active?'Orange · ausgewählte Bauteile im schematischen Klinik-Layer':isPav?'Orange · HEB   Grün · Deckenfelder   Braun · Holzoption   Violett · Neubedarf':'🟠 Profilträger · eigener LKW   🟩 Flächenelemente · zweiter LKW';
  if(isPav)drawGina(t,trucks);
 }
 function focus(){
  const box=new T.Box3();
  inspector.children.filter(o=>o.userData.family===kind&&(selected<0||o.userData.index===selected)).forEach(o=>box.union(new T.Box3().setFromObject(o)));
  return {center:box.getCenter(new T.Vector3()),radius:box.getSize(new T.Vector3()).length()/2};
 }
 return {anchor(fn){floorAt=fn;rebuild()},focus,set,overlay,update,get active(){return active},get length(){return length}};
}
