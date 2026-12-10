const { chromium }=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    await page.addInitScript(()=>{
      const key="te-confirmo.local-account.v1";
      sessionStorage.setItem(key+".session","individual");
      localStorage.setItem(key+".individual",JSON.stringify([{id:"example",couple:"Evento de prueba",countryCode:"MX",regionCode:"CMX",city:"Ciudad de México",date:"2028-05-10",deadline:"2028-05-03",venue:"",address:"",link:"",guests:[],rounds:1,design:0,directions:true}]));
    });
    await page.goto("http://localhost:4173/#/espacio");
    await page.getByRole("button",{name:"Editar evento"}).click();
    const dialog=page.getByRole("dialog");
    assert.equal(await dialog.getByRole("button",{name:"País",exact:true}).innerText(),"México");
    async function choose(label,term){
      const button=dialog.getByRole("button",{name:label,exact:true});
      await button.click();
      const search=dialog.getByRole("textbox",{name:"Buscar opción"});
      await search.fill(term);
      const box=await button.boundingBox(), popup=await dialog.locator(".tcMenu").boundingBox();
      assert.ok(Math.abs(box.x-popup.x)<2);
      await dialog.getByRole("option",{name:term,exact:true}).click();
    }
    await choose("País","Estados Unidos");await choose("Estado","Texas");await choose("Ciudad","Austin");
    await page.route("**/api/address-suggestions?**",route=>{
      const params=new URL(route.request().url()).searchParams;
      assert.equal(params.get("country"),"US");assert.equal(params.get("city"),"Austin");
      return route.fulfill({json:{results:[{label:"Congress Avenue, Austin",lon:-97.74,lat:30.27}]}});
    });
    await dialog.getByLabel("Dirección del evento o enlace al mapa").fill("Congress");
    await dialog.getByRole("button",{name:"Congress Avenue, Austin",exact:true}).click();
    await dialog.getByRole("button",{name:"Guardar evento"}).click();
    const [event]=await page.evaluate(()=>JSON.parse(localStorage.getItem("te-confirmo.local-account.v1.individual")));
    assert.equal(event.regionCode,"TX");assert.equal(event.city,"Austin");assert.equal(event.address,"Congress Avenue, Austin");
    console.log("Passed Mexico defaults, US/Texas/Austin cascade, popup alignment, and address selection.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
