import React,{useEffect,useId,useState} from "react";

const cities="Acapulco|Aguascalientes|Campeche|Cancún|Chetumal|Chihuahua|Chilpancingo|Ciudad de México|Ciudad Juárez|Ciudad Obregón|Ciudad Victoria|Colima|Cuernavaca|Culiacán|Durango|Ensenada|Guanajuato|Guadalajara|Hermosillo|Irapuato|La Paz|León|Los Cabos|Mazatlán|Mérida|Mexicali|Monterrey|Morelia|Naucalpan|Nogales|Oaxaca de Juárez|Pachuca|Playa del Carmen|Puebla|Puerto Vallarta|Querétaro|Reynosa|Saltillo|San Cristóbal de las Casas|San José del Cabo|San Luis Potosí|San Miguel de Allende|Santa María Huatulco|Tampico|Tapachula|Tepic|Tijuana|Tlaxcala|Toluca|Torreón|Tulum|Tuxtla Gutiérrez|Veracruz|Villahermosa|Xalapa|Zacatecas|Zapopan|Zihuatanejo".split("|").sort((a,b)=>a.localeCompare(b,"es"));
const isLink=text=>/^https?:\/\//i.test(text);
const mapLink=query=>"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(query);
export default function EventLocation({value,change}){
  const id=useId();
  const [active,setActive]=useState(false),[results,setResults]=useState([]),[status,setStatus]=useState("");
  const city=value.city||"", address=value.address ?? (value.link || value.venue || "");
  useEffect(()=>{
    setResults([]);setStatus("");
    if(!active || address.trim().length<3 || isLink(address)) return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      try{
        const params=new URLSearchParams({q:[address,city,"México"].filter(Boolean).join(", "),limit:"7",bbox:"-118.5,14.4,-86.6,32.8"});
        const response=await fetch("https://photon.komoot.io/api/?"+params,{signal:controller.signal});
        if(!response.ok) throw Error();
        const data=await response.json();
        const options=data.features.filter(f=>f.properties.countrycode?.toLowerCase()==="mx").map(f=>{
          const p=f.properties;
          const label=[...new Set([p.name,[p.street,p.housenumber].filter(Boolean).join(" "),p.district,p.city,p.state].filter(Boolean))].join(", ");
          return {label,link:mapLink(f.geometry.coordinates.slice(0,2).reverse().join(","))};
        }).filter(x=>x.label);
        if(!controller.signal.aborted){setResults(options);setStatus(options.length?"":"Puedes guardar la dirección escrita.");}
      }catch{if(!controller.signal.aborted)setStatus("Las sugerencias no están disponibles. Puedes guardar la dirección escrita.");}
    },450);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[city,address,active]);
  function update(nextCity,nextAddress,pin){
    const text=nextAddress.trim(),typedLink=isLink(text);
    change({...value,city:nextCity,address:nextAddress,venue:[typedLink?"":text,nextCity].filter(Boolean).join(", "),
      link:pin || (typedLink?text:text?mapLink([text,nextCity,"México"].filter(Boolean).join(", ")):"")});
  }
  return <div className="eventLocation"><label>Ciudad en México<input list={id+"cities"} autoComplete="off" value={city} placeholder="Elige o escribe una ciudad" onChange={e=>update(e.target.value,address)}/></label>
    <datalist id={id+"cities"}>{cities.map(c=><option value={c} key={c}/>)}</datalist>
    <label>Dirección del evento o enlace al mapa<input value={address} autoComplete="off" placeholder="Calle, número o nombre del recinto" onChange={e=>{setActive(true);update(city,e.target.value);}} onKeyDown={e=>{if(e.key==="Escape")setActive(false);}}/></label>
    {active && results.length>0 && <div className="eventMatches">{results.map((x,i)=><button type="button" key={i} onClick={()=>{setActive(false);update(city,x.label,x.link);}}>{x.label}</button>)}<small>Datos de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></small></div>}
    {active && status && <small role="status">{status}</small>}
  </div>;
}
