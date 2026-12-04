/* Official Summoning Chamber: factory-only, same verified bytes used for flashing. Based on Revision 3. */
(() => {
'use strict';
const F='https://milehighfrye.github.io/Papa-Snurf/firmware/PapaSnurf-G1.4.2-Factory-Blank-CYD-0x0000.bin', N=1242064, H='3b6ce8167d5da77cbf78584eba9c5ff33f8b310ef856148e0cb81b2f1b42e763';
const $=id=>document.getElementById(id);
let manifest=null,imageURL=null,ready=false,checking=false,toolReady=false;
const hosted=location.protocol==='https:' && location.origin===new URL(F).origin;
const localDev=['localhost','127.0.0.1'].includes(location.hostname);
const support=window.isSecureContext && 'serial' in navigator && (hosted||localDev) && window===window.top;
$('browser-status').textContent=support?'Web Serial is available':'Use the published HTTPS portal in desktop Chrome or Edge.';
function refresh(){
 const enabled=ready && support && toolReady && !checking && $('spare').checked && $('loss').checked;
 const a=$('install-action');
 if(enabled){
 if(a.querySelector('esp-web-install-button'))return;
 const e=document.createElement('esp-web-install-button');e.manifest=manifest;
 const b=document.createElement('button');b.type='button';b.slot='activate';b.className='button button--primary';b.textContent='✦ CONNECT & INSTALL ✦';e.append(b);a.replaceChildren(e);
 $('install-message').textContent='Select the new or disposable CYD serial port. This is a destructive factory installation.';
 }else{
 const b=document.createElement('button');b.disabled=true;b.className='button button--disabled';b.textContent=checking?'Verifying firmware…':'Installer sealed';a.replaceChildren(b);
 $('install-message').textContent='Requires verified firmware, a supported browser, loaded ESP Web Tools and both confirmations.';
 }
}
$('spare').addEventListener('change',refresh);$('loss').addEventListener('change',refresh);
async function validate(data){const b=new Uint8Array(data);if(b.length!==N)throw Error('Firmware size mismatch: '+b.length+' bytes.');if(b[0x1000]!==0xe9||b[0x10000]!==0xe9||b[0x8000]!==0xaa||b[0x8001]!==0x50)throw Error('Unexpected ESP32 image headers.');const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');if(digest!==H)throw Error('SHA-256 mismatch. No flash allowed.');}
function setStatus(mode,title,note){$('release-chip').textContent=title;$('release-chip').className='release-chip'+(mode==='pending'?'':' release-chip--'+mode);$('release-orb').className='status-orb status-orb--'+mode;$('release-integrity').textContent=mode==='ready'?'SHA-256 verified':mode==='error'?'Blocked':'Checking…';$('release-notes').textContent=note;}
async function verify(file){
 if(checking)return;checking=true;ready=false;refresh();$('retry').disabled=true;$('local-file').disabled=true;$('integrity').textContent=file?'Checking selected binary…':'Checking hosted firmware…';$('integrity').style.color='';$('source').textContent='';setStatus('pending','VERIFYING','Checking the accepted factory image.');
 if(manifest){URL.revokeObjectURL(manifest);manifest=null;}if(imageURL){URL.revokeObjectURL(imageURL);imageURL=null;}
 try{
 if(!window.isSecureContext || !crypto.subtle)throw Error('HTTPS and browser cryptography required.');
 let data;
 if(file){data=await file.arrayBuffer();}else{
 if(!hosted&&!localDev)throw Error('Open the published HTTPS portal.');
 const u=hosted?new URL(F).pathname:F;const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),20000);
 try{const r=await fetch(u,{cache:'reload',signal:ctrl.signal,credentials:'same-origin'});$('network').textContent='Hosted request: HTTP '+r.status;if(!r.ok)throw Error('Firmware not available (HTTP '+r.status+').');data=await r.arrayBuffer();}
 catch(e){$('network').textContent='Hosted request failed. You can select the downloaded binary below.';throw e;}finally{clearTimeout(timer);}
 }
 await validate(data);
 imageURL=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));
 const m={name:'Papa Snurf Factory Installation',version:'2.6.0-G1.4.2',new_install_prompt_erase:true,new_install_improv_wait_time:0,builds:[{chipFamily:'ESP32',parts:[{path:imageURL,offset:0}]}]};
 manifest=URL.createObjectURL(new Blob([JSON.stringify(m)],{type:'application/json'}));
 $('integrity').textContent='PASS — firmware size, ESP32 headers and SHA-256 verified.';$('integrity').style.color='#83ffdf';$('source').textContent='Verified source: '+(file?'local file '+file.name:'hosted firmware');ready=true;setStatus('ready','FACTORY READY','Physically tested factory build. Fresh installation only.');
 }catch(e){$('integrity').style.color='#ffb9b1';$('integrity').textContent='SEALED — '+e.message;ready=false;setStatus('error','SEALED','Firmware verification failed. No installation is allowed.');}
 finally{checking=false;$('retry').disabled=false;$('local-file').disabled=false;refresh();}
}
$('retry').addEventListener('click',()=>verify(null));$('local-file').addEventListener('change',()=>{const f=$('local-file').files[0];if(f)verify(f);});
$('tool-status').textContent='Loading ESP Web Tools…';const timer=setTimeout(()=>{if(!toolReady)$('tool-status').textContent='ESP Web Tools has not loaded. Check internet access and reload the page.';},15000);
customElements.whenDefined('esp-web-install-button').then(()=>{clearTimeout(timer);toolReady=true;$('tool-status').textContent='ESP Web Tools loaded.';refresh();});
verify(null);
})();
