(function(root,factory){
 if(typeof module==="object"&&module.exports)module.exports=factory();else root.StockCore=factory();
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const LIMIT=1000000000;
 function integer(value,min=0){return Number.isSafeInteger(value)&&value>=min&&value<=LIMIT;}
 function text(value,max,required=false){return typeof value==="string"&&value.length<=max&&(!required||value.trim().length>0);}
 function item(raw){
  if(!raw||!text(raw.id,100,true)||!text(raw.sku,40,true)||!text(raw.name,100,true)||!integer(raw.threshold))throw Error("Enter a valid SKU, item name and whole-number low-stock threshold.");
  const sku=raw.sku.trim().toUpperCase();if(sku.length>40)throw Error("SKU exceeds 40 characters.");
  return {id:raw.id,sku,name:raw.name.trim(),threshold:raw.threshold};
 }
 function movement(raw){
  if(!raw||!text(raw.id,100,true)||!text(raw.itemId,100,true)||!["in","out"].includes(raw.kind)||!integer(raw.quantity,1)||!text(raw.note,200)||typeof raw.at!=="string"||!Number.isFinite(Date.parse(raw.at)))throw Error("Invalid stock movement.");
  return {id:raw.id,itemId:raw.itemId,kind:raw.kind,quantity:raw.quantity,note:raw.note,at:new Date(raw.at).toISOString()};
 }
 function counts(state){
  const totals=new Map(state.items.map(i=>[i.id,0]));
  for(const m of state.movements){
   if(!totals.has(m.itemId))throw Error("Movement refers to an unknown item.");
   const n=totals.get(m.itemId)+(m.kind==="in"?m.quantity:-m.quantity);
   if(!integer(n))throw Error(n<0?"Not enough stock for that issue.":"Stock quantity exceeds the supported limit.");
   totals.set(m.itemId,n);
  }
  return totals;
 }
 function parseBackup(raw){
  if(!raw||raw.app!=="stockroom"||raw.version!==1||!Array.isArray(raw.items)||!Array.isArray(raw.movements)||raw.items.length>5000||raw.movements.length>30000)throw Error("Not a valid Stockroom backup.");
  const items=raw.items.map(item),movements=raw.movements.map(movement);
  if(new Set(items.map(i=>i.id)).size!==items.length||new Set(items.map(i=>i.sku)).size!==items.length||new Set(movements.map(m=>m.id)).size!==movements.length)throw Error("Backup contains a duplicate item, SKU or movement ID.");
  const state={items,movements};counts(state);return state;
 }
 function upsertItem(state,raw,opening,openingId,at){
  const next=item(raw),exists=state.items.some(i=>i.id===next.id);
  if(state.items.some(i=>i.id!==next.id&&i.sku===next.sku))throw Error("That SKU is already used by another item.");
  if(!integer(opening)||exists&&opening!==0)throw Error("Enter a valid opening quantity for new items only.");
  const result={items:state.items.filter(i=>i.id!==next.id).concat(next),movements:state.movements.slice()};
  if(result.items.length>5000)throw Error("Item limit reached. Export a backup.");
  if(opening>0){if(result.movements.length>=30000||result.movements.some(m=>m.id===openingId))throw Error("Movement limit reached or duplicate ID.");result.movements.push(movement({id:openingId,itemId:next.id,kind:"in",quantity:opening,note:"Opening balance",at}));}
  counts(result);return result;
 }
 function record(state,raw){
  const m=movement(raw);
  if(state.movements.length>=30000)throw Error("Movement limit reached. Export a backup.");
  if(state.movements.some(existing=>existing.id===m.id))throw Error("Duplicate movement ID.");
  const result={items:state.items.slice(),movements:state.movements.concat(m)};
  counts(result);return result;
 }
 function csvCell(value){let s=String(value??"");if(typeof value==="string"&&/^\s*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
 function csv(rows){return "\uFEFF"+rows.map(r=>r.map(csvCell).join(",")).join("\r\n");}
 return {item,movement,counts,parseBackup,upsertItem,record,csv};
});
