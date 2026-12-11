// World coordinates use 40 units per metre, including legacy table positions.
export const unit = 40;
export const tableTypes = [
  ["round","Redonda",8,78,78],["rectangle","Rectangular",10,114,60],
  ["square","Cuadrada",4,76,76],["half","Media luna",6,102,56],
  ["cocktail","Cóctel",4,56,56],["honor","De honor",12,146,56]
];
export const groups = {
  "Áreas principales":["Pista de baile","Escenario","Cabina de DJ","Mesa de regalos","Barra","Bufé"],
  "Estructura":["Pared","Puerta","Ventana","Columna","Escaleras"],
  "Servicios":["Baños","Cocina","Entrada principal","Salida de emergencia"],
  "Mobiliario":["Photo booth","Sala lounge","Planta"]
};
export function size(i){
  if(i.kind==="table"){const t=tableTypes.find(t=>t[0]===i.shape)||tableTypes[1];return [t[3],t[4]];}
  if(i.kind==="Pista de baile")return [160,150];
  if(["Pared","Ventana"].includes(i.kind))return [120,20];
  if(["Columna","Planta"].includes(i.kind))return [42,42];
  return [106,58];
}
export function defaultRoom(items){
  return {shape:"rectangle",width:Math.ceil(Math.max(800,...items.map(i=>i.x+size(i)[0]+20))/unit),depth:Math.ceil(Math.max(600,...items.map(i=>i.y+size(i)[1]+20))/unit),cutWidth:4,cutDepth:4};
}
export function boundary(r){
  const w=r.width*unit,h=r.depth*unit;
  if(r.shape==="L"){const x=w-r.cutWidth*unit,y=r.cutDepth*unit;return `0,0 ${x},0 ${x},${y} ${w},${y} ${w},${h} 0,${h}`;}
  return `0,0 ${w},0 ${w},${h} 0,${h}`;
}
export function fits(i,r,x=i.x,y=i.y){
  const [w,h]=size(i), W=r.width*unit,H=r.depth*unit,p=i.kind==="table"?8:0;
  return x>=p && y>=p && x+w+p<=W && y+h+p<=H &&
    (r.shape!=="L" || x+w+p<=W-r.cutWidth*unit || y-p>=r.cutDepth*unit);
}
export function align(items,r){
  const result=new Map(),pending=items.filter(i=>i.kind==="table").sort((a,b)=>a.y-b.y||a.x-b.x);
  let rowBottom = -10;
  while(pending.length){
    const end=pending.findIndex(i=>i.y>pending[0].y+40);
    const row=pending.splice(0,end<0?pending.length:end).sort((a,b)=>a.x-b.x);
    const y=Math.max(rowBottom+20,Math.round(Math.min(...row.map(i=>i.y))/20)*20);
    rowBottom=y+Math.max(...row.map(i=>size(i)[1]));
    let edge=0;
    for(const i of row){
      const x=Math.max(edge+10,Math.round(i.x/20)*20);
      if(!fits(i,r,x,y))throw Error("La fila no cabe alineada. Separa las mesas o amplía el salón.");
      result.set(i.id,{...i,x,y});edge=x+size(i)[0]+10;
    }
  }
  return items.map(i=>result.get(i.id)||i);
}
