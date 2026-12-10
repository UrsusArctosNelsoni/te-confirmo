const { Country,State,City }=require("country-state-city");
const fs=require("node:fs"),path=require("node:path");
const dir=path.resolve("public/geography");
fs.mkdirSync(dir,{recursive:true});
const names=new Intl.DisplayNames(["es"],{type:"region"});
const countries=Country.getAllCountries().map(c=>({code:c.isoCode,name:names.of(c.isoCode)})).sort((a,b)=>a.name.localeCompare(b.name,"es"));
const data=new Map(countries.map(c=>[c.code,{states:[],cities:{},centers:{}}]));
for(const s of State.getAllStates())data.get(s.countryCode)?.states.push({code:s.isoCode,name:s.countryCode==="MX"&&s.isoCode==="CMX"?"Ciudad de México":s.name});
for(const c of City.getAllCities()){
  const country=data.get(c.countryCode);
  if(country){
    const key=c.stateCode||"_";(country.cities[key]??=[]).push(c.name);
    (country.centers[key]??={})[c.name]=[Number(c.longitude),Number(c.latitude)];
  }
}
for(const [code,d] of data){
  if(code==="MX"){
    const capital=d.states.find(s=>s.code==="CMX" || s.code==="DIF" || /^(Mexico City|Ciudad de México|Distrito Federal)$/i.test(s.name));
    if(capital){
      const old=capital.code;
      capital.code="CMX";capital.name="Ciudad de México";
      if(old!=="CMX"){d.cities.CMX=d.cities[old]||[];d.centers.CMX=d.centers[old]||{};delete d.cities[old];delete d.centers[old];}
    }else d.states.push({code:"CMX",name:"Ciudad de México"});
    d.cities.CMX??=[];d.cities.CMX.push("Ciudad de México");d.centers.CMX??={};d.centers.CMX["Ciudad de México"]=[-99.1332,19.4326];}
  d.states.sort((a,b)=>a.name.localeCompare(b.name,"es"));
  for(const k of Object.keys(d.cities))d.cities[k]=[...new Set(d.cities[k])].sort((a,b)=>a.localeCompare(b,"es"));
  fs.writeFileSync(path.join(dir,code+".json"),JSON.stringify(d));
}
if(!data.get("US").cities.TX.includes("Austin") || !data.get("MX").states.some(s=>s.code==="CMX")) throw Error("Incomplete geography data");
fs.writeFileSync(path.join(dir,"countries.json"),JSON.stringify(countries));
