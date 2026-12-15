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
export function outlineColor(item){
  if(item.color)return item.color;
  if(groups["Áreas principales"].includes(item.kind))return "#0070c0";
  if(groups.Estructura.includes(item.kind))return "#bf9000";
  if(groups.Servicios.includes(item.kind))return "#548235";
  return "#000000";
}

export const maxChairSymbols=32;
export function chairPositions(item){
  const n=Math.min(item.capacity || 0,maxChairSymbols),[w,h]=size(item);
  const positions=[];
  if(!n)return positions;
  if(["round","cocktail","half"].includes(item.shape)){
    for(let i=0;i<n;i++){
      if(item.shape==="half"){
        const a=Math.PI*(i+.5)/n;
        positions.push([w/2-(w/2+5)*Math.cos(a),h-(h+5)*Math.sin(a)]);
      }else{
        const a=2*Math.PI*i/n-Math.PI/2;
        positions.push([w/2+(w/2+5)*Math.cos(a),h/2+(h/2+5)*Math.sin(a)]);
      }
    }
    return positions;
  }
  // Opposite sides get any extra seats first. Banquet tables reserve their ends.
  const ends=item.shape==="square" ? Math.floor(n/4)*2+Math.max(0,n%4-2) : n>=4 ? 2 : 0;
  const sides=[Math.ceil((n-ends)/2),Math.ceil(ends/2),Math.floor((n-ends)/2),Math.floor(ends/2)];
  sides.forEach((count,side)=>{
    for(let i=0;i<count;i++){
      const t=(i+.5)/count;
      positions.push([[w*t,-5],[w+5,h*t],[w*(1-t),h+5],[-5,h*(1-t)]][side]);
    }
  });
  return positions;
}

export function size(i){
  if(i.dimensions) return i.dimensions.map(m => m * unit);
  if(i.kind==="table"){const t=tableTypes.find(t=>t[0]===i.shape)||tableTypes[1];return [t[3],t[4]];}
  if(i.kind==="Pista de baile")return [160,150];
  if(["Pared","Ventana"].includes(i.kind))return [120,20];
  if(["Columna","Planta"].includes(i.kind))return [42,42];
  return [106,58];
}
export function rotationVector(x,y,degrees){
  const radians=degrees*Math.PI/180;
  const cos=Math.cos(radians),sin=Math.sin(radians);
  return [x*cos-y*sin,x*sin+y*cos];
}

// x and y locate the top-left of the oriented item's bounding box.
export function footprint(item){
  const [w,h]=size(item);
  if(!item.angle)return [w,h];
  const [wx,wy]=rotationVector(w,0,item.angle);
  const [hx,hy]=rotationVector(0,h,item.angle);
  return [Math.abs(wx)+Math.abs(hx),Math.abs(wy)+Math.abs(hy)];
}
// Nominal equipment footprints in metres. Existing items retain their original
// footprint until a planner explicitly resizes that type.
const equipment = {
  "Pista de baile":[4,4], "Escenario":[4,2], "Cabina de DJ":[2,1],
  "Mesa de regalos":[1.8,.8], "Barra":[2.4,.8], "Bufé":[2.4,.9],
  "Pared":[3,.15], "Puerta":[.9,.2], "Ventana":[1.2,.15], "Columna":[.5,.5],
  "Escaleras":[1.2,2], "Baños":[2.4,2], "Cocina":[3,3],
  "Entrada principal":[1.8,.4], "Salida de emergencia":[1.2,.4],
  "Photo booth":[2,2], "Sala lounge":[3,2], "Planta":[.6,.6]
};
export const typeKey = i => i.shape + ":" + i.capacity;
export function preset(i, overrides = {}) {
  if(i.kind !== "table") return equipment[i.kind] || size(i).map(n => n/unit);
  const defaults = {round:[1.5,1.5],rectangle:[2.4,.9],square:[1,1],half:[1.8,.9],cocktail:[.8,.8],honor:[3.6,.9]};
  return overrides[typeKey(i)] || defaults[i.shape] || defaults.rectangle;
}
export function placementError(i, room) {
  return fits(i, room) ? "" : "El elemento debe quedar dentro del salón.";
}

// Prefer a clear spot when the palette is clicked without a drop position.
export function hasSpaceForNewItem(i, items) {
  const [w,h]=footprint(i);
  const overlaps=items.some(other=>{
    if(i.id===other.id || (i.kind!=="table" && other.kind!=="table")) return false;
    const [ow,oh]=footprint(other);
    const gap=(i.kind==="table"?9:0)+(other.kind==="table"?9:0);
    return i.x < other.x+ow+gap && i.x+w+gap > other.x &&
      i.y < other.y+oh+gap && i.y+h+gap > other.y;
  });
  return !overlaps;
}
export function defaultRoom(items){
  return {shape:"rectangle",width:Math.ceil(Math.max(800,...items.map(i=>i.x+footprint(i)[0]+20))/unit),depth:Math.ceil(Math.max(600,...items.map(i=>i.y+footprint(i)[1]+20))/unit),cutWidth:4,cutDepth:4};
}
export const roomShapes = {
  rectangle: "Rectangular", square: "Cuadrado", oval: "Ovalado", circle: "Circular", L: "En L"
};
export const equalSides = shape => shape === "square" || shape === "circle";
export const curvedRoom = shape => shape === "circle" || shape === "oval";
export function insideRoom(r,x,y) {
  const W=r.width*unit, H=r.depth*unit;
  if(x<0 || y<0 || x>W || y>H) return false;
  if(curvedRoom(r.shape)) return (2*x/W-1)**2 + (2*y/H-1)**2 <= 1 + 1e-12;
  return r.shape!=="L" || x<=W-r.cutWidth*unit || y>=r.cutDepth*unit;
}
export function boundary(r){
  const w=r.width*unit,h=r.depth*unit;
  if(r.shape==="L"){const x=w-r.cutWidth*unit,y=r.cutDepth*unit;return `0,0 ${x},0 ${x},${y} ${w},${y} ${w},${h} 0,${h}`;}
  return `0,0 ${w},0 ${w},${h} 0,${h}`;
}
export function fits(i,r,x=i.x,y=i.y){
  const [w,h]=footprint(i), pad=i.kind==="table"?8:0;
  return [[x-pad,y-pad],[x+w+pad,y-pad],[x-pad,y+h+pad],[x+w+pad,y+h+pad]]
    .every(([px,py])=>insideRoom(r,px,py));
}
export function align(items,r){
  const result=new Map(),pending=items.filter(i=>i.kind==="table").sort((a,b)=>a.y-b.y||a.x-b.x);
  let rowBottom = -10;
  while(pending.length){
    const end=pending.findIndex(i=>i.y>pending[0].y+40);
    const row=pending.splice(0,end<0?pending.length:end).sort((a,b)=>a.x-b.x);
    const y=Math.max(rowBottom+20,Math.round(Math.min(...row.map(i=>i.y))/20)*20);
    rowBottom=y+Math.max(...row.map(i=>footprint(i)[1]));
    let edge=0;
    for(const i of row){
      const x=Math.max(edge+10,Math.round(i.x/20)*20);
      if(!fits(i,r,x,y))throw Error("La fila no cabe alineada. Separa las mesas o amplía el salón.");
      result.set(i.id,{...i,x,y});edge=x+footprint(i)[0]+10;
    }
  }
  return items.map(i=>result.get(i.id)||i);
}
