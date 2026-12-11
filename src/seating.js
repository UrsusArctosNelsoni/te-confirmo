export const objects = event => event.floorPlan || [];
export const tables = event => objects(event).filter(item => item.kind === "table").sort((a,b)=>a.number-b.number);
export const partySize = guest => Number(guest.seats) || 1;
export const occupied = (event,id) => event.guests.reduce((sum,g)=>sum+(g.tableId===id ? partySize(g) : 0),0);

export function assignParty(event, guestId, tableId) {
  const guest=event.guests.find(g=>g.id===guestId);
  if(!guest) throw Error("La invitación ya no está en la lista.");
  if(tableId){
    const table=tables(event).find(t=>t.id===tableId);
    if(!table) throw Error("La mesa ya no está en el plano.");
    const available=table.capacity-occupied(event,tableId)+(guest.tableId===tableId?partySize(guest):0);
    if(partySize(guest)>available) throw Error("Mesa "+table.number+": "+available+(available===1?" lugar disponible":" lugares disponibles")+". Esta invitación necesita "+partySize(guest)+".");
  }
  return {...event,guests:event.guests.map(g=>g.id===guestId?{...g,tableId:tableId || null}:g)};
}

// Read each visual row left to right, then continue down the room.
export function renumber(event) {
  const remaining=tables(event).sort((a,b)=>a.y-b.y || a.x-b.x || a.number-b.number);
  const numbers=new Map();
  while(remaining.length){
    const start=remaining[0].y;
    const end=remaining.findIndex(t=>t.y>start+36);
    const row=remaining.splice(0,end<0?remaining.length:end).sort((a,b)=>a.x-b.x || a.number-b.number);
    for(const table of row) numbers.set(table.id,numbers.size+1);
  }
  return {...event,floorPlan:objects(event).map(t=>numbers.has(t.id)?{...t,number:numbers.get(t.id)}:t)};
}
