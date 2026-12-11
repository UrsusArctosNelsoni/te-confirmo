export default async function handler(req,res){
  if(req.method!=="GET")return res.status(405).end();
  const {q="",country="",city="",state=""}=req.query;
  if(typeof q!=="string"||q.trim().length<3||q.length>220||!/^([A-Z]{2})$/.test(country))return res.status(400).json({results:[]});
  const params=new URLSearchParams({q:[q,city||state].filter(Boolean).join(", "),countrycode:country,limit:"6"});
  const lon=Number(req.query.lon),lat=Number(req.query.lat);
  const biased=Number.isFinite(lon)&&Number.isFinite(lat)&&Math.abs(lon)<=180&&Math.abs(lat)<=90;
  if(biased){params.set("lon",lon);params.set("lat",lat);params.set("q",q);params.set("zoom","13");}
  try{
    const response=await fetch("https://photon.komoot.io/api/?"+params,{signal:AbortSignal.timeout(5500),headers:{Accept:"application/json"}});
    if(!response.ok)throw Error();
    const data=await response.json();
    const results=(data.features||[]).filter(f=>f.properties.countrycode?.toUpperCase()===country).map(f=>{
      const p=f.properties,[lon,lat]=f.geometry.coordinates;
      const label=[...new Set([p.name,[p.street,p.housenumber].filter(Boolean).join(" "),p.district,p.city,p.state].filter(Boolean))].join(", ");
      return {label,lat,lon};
    }).filter(x=>x.label&&Number.isFinite(x.lat)&&Number.isFinite(x.lon));
    res.setHeader("Cache-Control","private, max-age=120");
    return res.json({results});
  }catch{return res.status(503).json({results:[]});}
}
