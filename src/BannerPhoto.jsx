import React,{useRef,useState} from "react";
import {createPortal} from "react-dom";
import {Camera} from "lucide-react";
import {weddingAttachment} from "./model.js";
import "./banner-photo.css";

const defaultCrop={x:50,y:52,zoom:1};
export function coverSource(event){
  const attachment=weddingAttachment(event);
  const invitation=event.sharedInvitation;
  return event.bannerPhoto || (attachment.kind==="image" && attachment.url) ||
    (invitation?.kind==="image" && (invitation.source || invitation.url)) || "/wedding.jpg";
}

export function CoverImage({src,crop=defaultCrop}){
  const position=crop.x+"% "+crop.y+"%";
  return <img className="eventCoverImage" alt="" src={src} style={{objectPosition:position,transformOrigin:position,transform:"scale("+crop.zoom+")"}}/>;
}

export default function BannerPhoto({event,savePhoto,notify,Dialog,setup=false}){
  const input=useRef(null),trigger=useRef(null);
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false);
  const [photo,setPhoto]=useState(""),[crop,setCrop]=useState(defaultCrop),[ratio,setRatio]=useState(6);
  const drag=useRef(null);
  function startDrag(e){
    if(busy || !e.isPrimary || e.button!==0) return;
    const frame=e.currentTarget;
    const image=frame.querySelector("img");
    if(!image.naturalWidth || !image.naturalHeight) return;
    const {width,height}=frame.getBoundingClientRect();
    const scale=Math.max(width/image.naturalWidth,height/image.naturalHeight)*crop.zoom;
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,crop,
      overflowX:image.naturalWidth*scale-width,overflowY:image.naturalHeight*scale-height};
    frame.setPointerCapture(e.pointerId);
  }
  function moveDrag(e){
    const start=drag.current;
    if(!start || start.id!==e.pointerId) return;
    const position=(initial,delta,overflow)=>overflow>0.5
      ? Math.max(0,Math.min(100,initial-100*delta/overflow)) : initial;
    setCrop({...start.crop,
      x:position(start.crop.x,e.clientX-start.x,start.overflowX),
      y:position(start.crop.y,e.clientY-start.y,start.overflowY)});
  }
  function edit(){
    const box=trigger.current.closest(".banner")?.getBoundingClientRect();
    setRatio(box?.height?box.width/box.height:6);
    setPhoto(coverSource(event));setCrop(event.bannerCrop||defaultCrop);setOpen(true);
  }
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
      setPhoto(canvas.toDataURL("image/jpeg",.78));
      setCrop(defaultCrop);
    }catch{notify("No se pudo abrir la imagen. Prueba con otra foto.");}
    finally{URL.revokeObjectURL(url);setBusy(false);}
  }
  async function apply(){
    setBusy(true);
    try{if(await savePhoto(photo,crop))setOpen(false);}
    catch{notify("No se pudo guardar la portada.");}
    finally{setBusy(false);}
  }
  return <><button ref={trigger} type="button" className={setup?"":"eventCoverButton"} aria-label="Editar foto de portada" title="Editar foto de portada" onClick={edit}><Camera size={18}/>{setup && (event.bannerPhoto?"Editar foto de portada":"Elegir foto de portada")}</button>
    {open && createPortal(<Dialog title="Foto de portada" close={()=>{if(!busy)setOpen(false);}}>
      <div className="coverFrame" style={{aspectRatio:ratio,touchAction:"none",userSelect:"none",cursor:busy?"default":"grab"}} onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={()=>{drag.current=null;}}><CoverImage src={photo} crop={crop}/></div>
      <p>Arrastra la foto para encuadrarla. Usa el zoom para acercar o alejar.</p>
      <fieldset className="coverControls" disabled={busy}>
        {[[ "zoom","Zoom · "+Math.round(crop.zoom*100)+" %",1,3,.01 ],["x","Posición horizontal",0,100,1],["y","Posición vertical",0,100,1]].map(([key,label,min,max,step])=><label key={key}>{label}<input type="range" min={min} max={max} step={step} value={crop[key]} onChange={e=>setCrop({...crop,[key]:Number(e.target.value)})}/></label>)}
        <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files[0];e.target.value="";void select(file);}}/>
        <div className="actions"><button type="button" onClick={()=>input.current.click()}>Reemplazar foto</button><button type="button" className="primary" onClick={apply}>Guardar portada</button></div>
      </fieldset>
    </Dialog>,document.body)}</>;
}
