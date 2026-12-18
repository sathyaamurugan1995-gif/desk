(function(){
"use strict";
const C=StockCore,$=id=>document.getElementById(id),key="desk.stockroom.v1";
let state={items:[],movements:[]},editing=null,visible=[],totals=new Map();
function feedback(msg,error=false){$("feedback").textContent=msg;$("feedback").classList.toggle("error",error);}
function storage(msg){$("storageState").textContent=msg;}
try{const raw=localStorage.getItem(key);if(raw)state=C.parseBackup(JSON.parse(raw));}
catch(e){storage("Storage unavailable or invalid");feedback("Could not read saved inventory. Existing storage has not been changed.",true);}
function persist(next){try{localStorage.setItem(key,JSON.stringify({app:"stockroom",version:1,...next}));storage("Saved on this device");}catch(e){storage("Not saved — export a backup");feedback("Browser storage unavailable. Export a backup before leaving.",true);}state=next;}
function id(){return crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function cell(tr,value){const c=tr.insertCell();c.textContent=value;return c;}
function button(label,fn){const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",fn);return b;}
function preview(){const uid=$("moveItem").value,n=totals.get(uid);$("available").textContent=n===undefined?"Select an item.":"Available: "+n.toLocaleString();$("record").disabled=n===undefined;}
function render(){
 totals=C.counts(state);
 const sorted=state.items.slice().sort((a,b)=>a.name.localeCompare(b.name)||a.sku.localeCompare(b.sku));
 $("totalItems").textContent=sorted.length;$("lowItems").textContent=sorted.filter(i=>totals.get(i.id)<=i.threshold).length;$("totalMoves").textContent=state.movements.length;
 const q=$("search").value.trim().toLowerCase(),low=$("filter").value==="low";
 visible=sorted.filter(i=>(i.name+" "+i.sku).toLowerCase().includes(q)&&(!low||totals.get(i.id)<=i.threshold));
 const rows=$("itemRows");rows.replaceChildren();
 visible.forEach(i=>{const row=rows.insertRow(),title=cell(row,i.name),sku=document.createElement("small");sku.textContent=i.sku;title.append(sku);const n=totals.get(i.id),qty=cell(row,n.toLocaleString());if(n<=i.threshold){const tag=document.createElement("small");tag.className="tag low";tag.textContent="Low stock";qty.append(tag);}cell(row,i.threshold.toLocaleString());const a=cell(row,"");a.className="actions-cell";a.append(button("Edit",()=>edit(i)),button("Move",()=>{$("moveItem").value=i.id;preview();$("quantity").focus();}));});
 $("itemEmpty").hidden=!!visible.length;$("itemEmpty").textContent=state.items.length?"No items match your search.":"Add your first item to get started.";
 const previous=$("moveItem").value,select=$("moveItem");select.replaceChildren();
 if(!sorted.length){const opt=new Option("Add an item first","");select.add(opt);}else sorted.forEach(i=>select.add(new Option(i.name+" ("+i.sku+")",i.id)));
 if(sorted.some(i=>i.id===previous))select.value=previous;preview();
 const moveRows=$("moveRows");moveRows.replaceChildren();const names=new Map(state.items.map(i=>[i.id,i]));
 state.movements.slice(-100).reverse().forEach(m=>{const row=moveRows.insertRow(),i=names.get(m.itemId),title=cell(row,i.name+" · "+i.sku),when=document.createElement("small");when.textContent=new Date(m.at).toLocaleString();title.append(when);cell(row,(m.kind==="in"?"+":"−")+m.quantity.toLocaleString());cell(row,m.note||"—");});
 $("moveEmpty").hidden=!!state.movements.length;$("exportItems").disabled=!visible.length;$("exportMoves").disabled=!state.movements.length;
}
function reset(){editing=null;$("itemForm").reset();$("itemTitle").textContent="Add an item";$("saveItem").textContent="Add item";$("cancelEdit").hidden=true;$("openingLabel").hidden=false;$("opening").disabled=false;}
function edit(i){editing=i.id;$("sku").value=i.sku;$("itemName").value=i.name;$("threshold").value=i.threshold;$("opening").value=0;$("opening").disabled=true;$("openingLabel").hidden=true;$("itemTitle").textContent="Edit item";$("saveItem").textContent="Save item";$("cancelEdit").hidden=false;$("sku").focus();}
$("itemForm").addEventListener("submit",e=>{e.preventDefault();try{const itemId=editing||id(),next=C.upsertItem(state,{id:itemId,sku:$("sku").value,name:$("itemName").value,threshold:Number($("threshold").value)},editing?0:Number($("opening").value),id(),new Date().toISOString());feedback(editing?"Item updated.":"Item added.");persist(next);reset();render();$("moveItem").value=itemId;preview();}catch(e){feedback(e.message,true);}});
$("moveForm").addEventListener("submit",e=>{e.preventDefault();try{const next=C.record(state,{id:id(),itemId:$("moveItem").value,kind:$("kind").value,quantity:Number($("quantity").value),note:$("note").value.trim(),at:new Date().toISOString()});feedback("Movement recorded.");persist(next);$("quantity").value=1;$("note").value="";render();}catch(e){feedback(e.message,true);}});
$("cancelEdit").addEventListener("click",reset);$("moveItem").addEventListener("change",preview);$("search").addEventListener("input",render);$("filter").addEventListener("change",render);
$("exportItems").addEventListener("click",()=>download("stockroom-inventory.csv",C.csv([["SKU","Item","On hand","Threshold"],...visible.map(i=>[i.sku,i.name,totals.get(i.id),i.threshold])]),"text/csv;charset=utf-8"));
$("exportMoves").addEventListener("click",()=>{const names=new Map(state.items.map(i=>[i.id,i]));download("stockroom-movements.csv",C.csv([["Recorded UTC","SKU","Item","Direction","Quantity","Note"],...state.movements.map(m=>[m.at,names.get(m.itemId).sku,names.get(m.itemId).name,m.kind,m.quantity,m.note])]),"text/csv;charset=utf-8");});
$("backup").addEventListener("click",()=>download("stockroom-backup.json",JSON.stringify({app:"stockroom",version:1,...state},null,2),"application/json"));
$("restore").addEventListener("change",async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;try{if(file.size>10_000_000)throw Error("Backup file is too large.");const incoming=C.parseBackup(JSON.parse(await file.text()));if(confirm("Replace current inventory with "+incoming.items.length+" items and "+incoming.movements.length+" movements?")){feedback("Backup restored.");persist(incoming);reset();render();}}catch(e){feedback("Restore failed: "+e.message,true);}});
reset();render();
})();
