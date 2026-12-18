(function(){
"use strict";
const C=ShiftCore, $=id=>document.getElementById(id),key="desk.shiftlog.v1";
let entries=[],editing=null,visible=[];
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
function feedback(msg,error=false){$("feedback").textContent=msg;$("feedback").classList.toggle("error",error);}
function storageState(msg){$("storageState").textContent=msg;}
try{const stored=localStorage.getItem(key);if(stored)entries=C.parseBackup(JSON.parse(stored));}
catch(err){storageState("Storage unavailable or invalid");feedback("Could not read saved entries. Existing storage has not been changed.",true);}
function persist(next){const payload={app:"shiftlog",version:1,entries:next};try{localStorage.setItem(key,JSON.stringify(payload));storageState("Saved on this device");}catch(err){storageState("Not saved — export a backup");feedback("Browser storage is unavailable; export a backup before leaving.",true);}entries=next;}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function id(){return crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);}
function cell(row,text){const td=row.insertCell();td.textContent=text;return td;}
function button(label,action){const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",action);return b;}
function render(){
 const week=C.dateOK($("week").value)?C.weekStart($("week").value):C.weekStart(today()),end=C.addDays(week,6);
 $("weekLabel").textContent=week+" — "+end;
 const selected=entries.filter(r=>r.date>=week&&r.date<=end);
 $("total").textContent=C.formatMinutes(selected.reduce((s,r)=>s+C.minutes(r.start,r.end,r.pause,r.overnight),0));
 $("count").textContent=selected.length;$("breaks").textContent=C.formatMinutes(selected.reduce((s,r)=>s+r.pause,0));
 const q=$("search").value.trim().toLowerCase();
 visible=selected.filter(r=>(r.name+" "+r.notes).toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date)||b.start.localeCompare(a.start));
 const body=$("rows");body.replaceChildren();
 visible.forEach(r=>{const row=body.insertRow();const first=cell(row,r.date);const label=document.createElement("small");label.textContent=[r.name,r.notes].filter(Boolean).join(" · ")||"Unlabelled";first.append(label);
 cell(row,r.start+"–"+r.end+(r.overnight?" (+1 day)":""));cell(row,C.formatMinutes(C.minutes(r.start,r.end,r.pause,r.overnight)));
 const actions=cell(row,"");actions.className="actions-cell";actions.append(button("Edit",()=>edit(r)),button("Remove",()=>{if(confirm("Remove this shift?")){persist(entries.filter(x=>x.id!==r.id));if(editing===r.id)reset();render();}}));});
 $("empty").hidden=visible.length>0;$("export").disabled=!visible.length;
}
function reset(){editing=null;$("shiftForm").reset();$("date").value=today();$("formTitle").textContent="Add a shift";$("save").textContent="Save shift";$("cancel").hidden=true;preview();}
function edit(r){editing=r.id;["date","name","start","end","pause","notes"].forEach(k=>$(k).value=r[k]);$("overnight").checked=r.overnight;$("formTitle").textContent="Edit shift";$("save").textContent="Update shift";$("cancel").hidden=false;preview();$("date").focus();}
function preview(){try{$("preview").textContent="Worked time: "+C.formatMinutes(C.minutes($("start").value,$("end").value,Number($("pause").value),$("overnight").checked));}catch(e){$("preview").textContent=e.message;}}
$("shiftForm").addEventListener("input",preview);
$("shiftForm").addEventListener("submit",event=>{event.preventDefault();try{const row=C.validate({id:editing||id(),date:$("date").value,name:$("name").value.trim(),start:$("start").value,end:$("end").value,pause:Number($("pause").value),overnight:$("overnight").checked,notes:$("notes").value.trim()});const next=entries.filter(x=>x.id!==row.id).concat(row);if(next.length>20000)throw Error("Shift storage limit reached. Export a backup.");feedback("Shift recorded.");persist(next);$("week").value=row.date;reset();render();}catch(e){feedback(e.message,true);}});
$("cancel").addEventListener("click",reset);$("week").addEventListener("change",render);$("search").addEventListener("input",render);
["prev","next"].forEach((id,i)=>$(id).addEventListener("click",()=>{$("week").value=C.addDays(C.weekStart(C.dateOK($("week").value)?$("week").value:today()),i===0?-7:7);render();}));
$("export").addEventListener("click",()=>download("shiftlog-"+C.weekStart(C.dateOK($("week").value)?$("week").value:today())+".csv",C.csv(visible),"text/csv;charset=utf-8"));
$("backup").addEventListener("click",()=>download("shiftlog-backup.json",JSON.stringify({app:"shiftlog",version:1,entries},null,2),"application/json"));
$("restore").addEventListener("change",async event=>{const file=event.target.files[0];event.target.value="";if(!file)return;try{if(file.size>10_000_000)throw Error("Backup file is too large.");const incoming=C.parseBackup(JSON.parse(await file.text()));if(confirm("Replace your current "+entries.length+" shifts with "+incoming.length+" shifts from this backup?")){feedback("Backup restored.");persist(incoming);reset();render();}}catch(e){feedback("Restore failed: "+e.message,true);}});
$("week").value=today();reset();render();
})();
