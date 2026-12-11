import React,{useRef,useState} from "react";
import {Camera} from "lucide-react";
export default function BannerPhoto({savePhoto,notify}){
  const input=useRef(null),[busy,setBusy]=useState(false);
  async function select(file){
    if(!file)return;
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)){notify("Elige una imagen JPG, PNG o WebP.");return;}
    setBusy(true);
    const url=URL.createObjectURL(file);
    try{
      const img=new Image();img.src=url;await img.decode();
      const scale=Math.min(1,1440/img.width,1000/img.height);
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
      const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      await savePhoto(canvas.toDataURL("image/jpeg",.78));
    }catch{notify("No se pudo abrir la imagen. Prueba con otra foto.");}
    finally{URL.revokeObjectURL(url);setBusy(false);}
  }
  return <><button type="button" disabled={busy} className="eventCoverButton" aria-label="Cambiar foto de portada" title="Cambiar foto de portada" onClick={()=>input.current.click()}><Camera size={18}/></button>
    <input hidden type="file" ref={input} accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files[0];e.target.value="";void select(file);}}/></>;
}
