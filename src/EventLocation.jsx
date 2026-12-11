import React,{useEffect,useRef,useState} from "react";
import Choice from "./Choice.jsx";
const mapLink=text=>"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(text);
const isLink=t=>/^https?:\/\//i.test(t);
const cache=new Map();
async function catalog(file){
  if(!cache.has(file))cache.set(file,fetch("/geography/"+file+".json").then(r=>{if(!r.ok)throw Error();return r.json();}).catch(e=>{cache.delete(file);throw e;}));
  return cache.get(file);
}
export default function EventLocation({value,change}){
  const initial=!value.regionCode&&!value.countryCode&&!value.city&&!value.venue;
  const country=value.countryCode||"MX",region=value.regionCode??(initial||value.city==="Ciudad de México"?"CMX":"");
  const city=value.city??(initial?"Ciudad de México":""),address=value.address??(value.link||(!initial?value.venue:"")||"");
  const [countries,setCountries]=useState([]),[data,setData]=useState(null),[geoError,setGeoError]=useState(false),[retry,setRetry]=useState(0);
  const [active,open]=useState(false),[results,setResults]=useState([]),[status,setStatus]=useState("");
  const field=useRef(null);
  useEffect(()=>{let alive=true;setData(null);setGeoError(false);
    Promise.all([catalog("countries"),catalog(country)]).then(([cs,d])=>{if(alive){setCountries(cs);setData({code:country,...d});}}).catch(()=>{if(alive)setGeoError(true);});
    return ()=>{alive=false;};},[country,retry]);
  const current=data?.code===country?data:null,states=current?.states||[],cities=current?.cities[region||"_"]||[];
  const state=states.find(s=>s.code===region)?.name||(region==="CMX"?"Ciudad de México":"");
  const countryName=countries.find(c=>c.code===country)?.name||(country==="MX"?"México":country);
  const center=current?.centers?.[region||"_"]?.[city];
  const formatted=[address.trim(),city,state===city?"":state,countryName].filter(Boolean).join(", ");
  useEffect(()=>{setResults([]);setStatus("");
    if(!active||address.trim().length<3||isLink(address))return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{setStatus("Buscando direcciones…");try{
      const query=new URLSearchParams({q:address.trim(),country,city,state});
      if(center){query.set("lon",center[0]);query.set("lat",center[1]);}
      const response=await fetch("/api/address-suggestions?"+query,{signal:controller.signal});
      if(!response.ok)throw Error();const json=await response.json();
      if(!controller.signal.aborted){setResults(json.results);setStatus(json.results.length?"":"Sin coincidencias. Puedes usar la dirección escrita.");}
    }catch{if(!controller.signal.aborted)setStatus("Búsqueda no disponible. Puedes usar la dirección escrita.");}},320);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[active,address,country,city,state,center]);
  function location(c,r,t){
    open(false);change({...value,countryCode:c,regionCode:r,city:t,address:"",link:"",venue:t});
  }
  function write(a,pin){
    const text=a.trim();change({...value,countryCode:country,regionCode:region,city,address:a,
      venue:[isLink(text)?"":text,city].filter(Boolean).join(", "),link:pin||(isLink(text)?text:text?mapLink([text,city,state,countryName].filter(Boolean).join(", ")):"")});
  }
  return <div className="eventLocation"><div className="eventGeoRow">
    <label>País<Choice aria-label="País" value={country} onChange={e=>location(e.target.value,"","")}>{(countries.length?countries:[{code:country,name:countryName}]).map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</Choice></label>
    <label>Estado<Choice aria-label="Estado" value={region} disabled={!states.length} placeholder={current&&!states.length?"Sin subdivisiones":"Seleccionar"} onChange={e=>location(country,e.target.value,"")}>
      {!current&&state&&<option value={region}>{state}</option>}{states.map(s=><option key={s.code} value={s.code}>{s.name}</option>)}</Choice></label>
    <label>Ciudad<Choice aria-label="Ciudad" value={city} disabled={!cities.length} placeholder="Seleccionar" onChange={e=>location(country,region,e.target.value)}>
      {city&&!cities.includes(city)&&<option value={city}>{city}</option>}{cities.map(c=><option key={c}>{c}</option>)}</Choice></label>
    </div>{geoError&&<button type="button" onClick={()=>setRetry(n=>n+1)}>Reintentar carga de ubicaciones</button>}
    <div className="addressWrap" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))open(false);}} onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();open(false);}}}>
    <label>Dirección del evento o enlace al mapa<input ref={field} value={address} autoComplete="off" placeholder="Calle, número o nombre del recinto" onFocus={()=>open(true)} onChange={e=>{open(true);write(e.target.value);}}/></label>
    {active&&address.trim().length>=3&&!isLink(address)&&<div className="eventMatches">{results.map((x,i)=><button type="button" key={i} onClick={()=>{write(x.label,mapLink(x.lat+","+x.lon));open(false);}}>{x.label}</button>)}
      <button type="button" onClick={()=>{write(address,mapLink(formatted));open(false);}}>Usar dirección escrita · {formatted}</button>
      {status&&<small role="status">{status}</small>}<small>Datos de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></small></div>}</div></div>;
}
