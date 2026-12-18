const {test}=require("node:test");
const assert=require("node:assert/strict");
const C=require("./core.js");
const shift={id:"one",date:"2026-12-19",start:"09:00",end:"17:00",pause:30,overnight:false,name:"Workshop",notes:"Check list"};
test("regular shift deducts break",()=>assert.equal(C.minutes("09:00","17:00",30,false),450));
test("overnight shift works across midnight",()=>assert.equal(C.minutes("22:00","06:00",45,true),435));
test("invalid ranges and breaks cannot be recorded",()=>{
 for(const args of [["25:00","09:00",0,false],["17:00","09:00",0,false],["09:00","09:00",0,false],["09:00","17:00",480,false],["09:00","17:00",-1,false],["09:00","10:00",0,true]])assert.throws(()=>C.minutes(...args));
});
test("format and calendar boundaries",()=>{
 assert.equal(C.weekStart("2026-12-20"),"2026-12-14");
 assert.equal(C.weekStart("2027-01-01"),"2026-12-28");
 assert.equal(C.addDays("2026-12-28",6),"2027-01-03");
 assert.equal(C.dateOK("2026-02-30"),false);assert.equal(C.dateOK("2024-02-29"),true);
 assert.equal(C.formatMinutes(450),"7h 30m");
});
test("backups validate entry data and reject duplicate ids",()=>{
 assert.deepEqual(C.parseBackup({app:"shiftlog",version:1,entries:[shift]}),[shift]);
 assert.throws(()=>C.parseBackup({app:"shiftlog",version:1,entries:[shift,shift]}));
 assert.throws(()=>C.parseBackup({app:"shiftlog",version:1,entries:[{...shift,date:"invalid"}]}));
 assert.throws(()=>C.parseBackup({app:"stockroom",version:1,entries:[]}));
});
test("CSV includes numeric work duration and escaping",()=>{
 const out=C.csv([{...shift,name:'=HYPERLINK("x")',notes:'one, two'}]);
 assert.match(out,/"450"/);assert.match(out,/"'=HYPERLINK/);assert.match(out,/"one, two"/);
});
