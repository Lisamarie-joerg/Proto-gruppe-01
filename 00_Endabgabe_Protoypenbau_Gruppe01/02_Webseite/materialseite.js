import {materials} from './materialdaten.js';
const table=(heads,rows)=>'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const opens=(kind)=>'<button data-kind="'+kind+'">In 3D ansehen</button>';
document.querySelector('#inventory').innerHTML=table(['Material','Grundlage','Wiederverwendung','Ansicht'],materials.map(([name,source,use,kind])=>[name,source,use,kind?opens(kind):'—']));
const frame=document.querySelector('#simframe');
function launch(kind,variant){
 const config={kind,variant};
 document.querySelector('#legacy').open=true;frame.dataset.request=JSON.stringify(config);
 document.querySelector('[data-page="simulation"]').click();
 frame.contentWindow?.postMessage({action:'configure',config},location.origin);
}
document.querySelector('#inventory').onclick=e=>{if(e.target.dataset.kind)launch(e.target.dataset.kind)};

if(location.hash==='#gina')document.querySelector('[data-page=katalog]').click();