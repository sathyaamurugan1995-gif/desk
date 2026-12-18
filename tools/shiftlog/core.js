(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.ShiftCore=factory();
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  function dateOK(value){
    if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    const time=Date.parse(value+"T00:00:00Z");
    return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===value;
  }
  function clock(value){
    if(typeof value!=="string"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return null;
    const [h,m]=value.split(":").map(Number);
    return h*60+m;
  }
  function minutes(start,end,pause,overnight){
    const a=clock(start),b=clock(end);
    if(a===null||b===null||!Number.isInteger(pause)||pause<0)throw Error("Enter valid times and a whole number of break minutes.");
    const elapsed=b-a+(overnight?1440:0);
    if(elapsed<=0||elapsed>1440)throw Error("The shift must be longer than zero and no longer than 24 hours. Tick overnight when it ends the next day.");
    if(pause>=elapsed)throw Error("Break minutes must be shorter than the shift.");
    return elapsed-pause;
  }
  function validate(raw){
    if(!raw||typeof raw.id!=="string"||!raw.id||raw.id.length>100||!dateOK(raw.date))throw Error("Invalid shift ID or date.");
    if(typeof raw.overnight!=="boolean"||typeof raw.name!=="string"||raw.name.length>80||typeof raw.notes!=="string"||raw.notes.length>240)throw Error("Invalid shift details.");
    minutes(raw.start,raw.end,raw.pause,raw.overnight);
    return {id:raw.id,date:raw.date,start:raw.start,end:raw.end,pause:raw.pause,overnight:raw.overnight,name:raw.name,notes:raw.notes};
  }
  function weekStart(value){
    if(!dateOK(value))throw Error("Invalid week date.");
    const d=new Date(value+"T00:00:00Z");
    d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
    return d.toISOString().slice(0,10);
  }
  function addDays(value,n){
    const d=new Date(value+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);
    return d.toISOString().slice(0,10);
  }
  function formatMinutes(n){return Math.floor(n/60)+"h "+String(n%60).padStart(2,"0")+"m";}
  function parseBackup(value){
    if(!value||value.app!=="shiftlog"||value.version!==1||!Array.isArray(value.entries)||value.entries.length>20000)throw Error("Not a valid ShiftLog backup.");
    const ids=new Set();
    return value.entries.map(raw=>{const row=validate(raw);if(ids.has(row.id))throw Error("Duplicate shift ID.");ids.add(row.id);return row;});
  }
  function csvCell(value){
    let s=String(value??"");if(typeof value==="string"&&/^[\s]*[=+\-@]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  function csv(entries){
    const lines=[["Date","Label","Start","End","Next day","Break (min)","Worked (min)","Notes"]];
    entries.forEach(r=>lines.push([r.date,r.name,r.start,r.end,r.overnight?"Yes":"No",r.pause,minutes(r.start,r.end,r.pause,r.overnight),r.notes]));
    return "\uFEFF"+lines.map(r=>r.map(csvCell).join(",")).join("\r\n");
  }
  return {dateOK,minutes,validate,weekStart,addDays,formatMinutes,parseBackup,csv};
});
