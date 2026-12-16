import React, {useId, useLayoutEffect, useRef, useState} from "react";
import {customFields} from "./model.js";
import "./message-editor.css";

function chip(field) {
  const node = document.createElement("span");
  node.className = "messageField";
  node.dataset.field = field;
  node.contentEditable = "false";
  node.draggable = true;
  node.title = "Arrastra para mover o quitar este campo";
  node.textContent = "{" + field + "}";
  return node;
}

function read(node) {
  if (node.nodeType === Node.TEXT_NODE) return node.data.replaceAll("\u00a0"," ");
  if (node.dataset.field) return "{" + node.dataset.field + "}";
  if (node.tagName === "BR") return "\n";
  let text = "";
  for (const child of node.childNodes) {
    if (["DIV","P"].includes(child.nodeName) && child.previousSibling && !text.endsWith("\n")) text += "\n";
    text += read(child);
  }
  return text;
}

export default function MessageEditor({stage,value,change,error,original,onReset}) {
  const root = useRef(null), saved = useRef(null), dragging = useRef(null), last = useRef(null);
  const id = useId(), fields = React.useMemo(()=>customFields[stage].filter(key=>key!=="mapa"),[stage]);
  const [resetVersion,setResetVersion]=useState(0);
  useLayoutEffect(() => {
    if (last.current === value) return;
    const editor = root.current;
    editor.replaceChildren();
    for (const chunk of value.split(/(\{\w+\})/g)) {
      const field = chunk.slice(1,-1);
      editor.append(chunk.startsWith("{") && fields.includes(field) ? chip(field) : document.createTextNode(chunk));
    }
    saved.current = null;
    last.current = value;
  },[value,fields,resetVersion]);

  function rangeInside() {
    const selection = window.getSelection();
    if (!selection.rangeCount) return null;
    const range = selection.getRangeAt(0);
    return root.current.contains(range.commonAncestorContainer) ? range.cloneRange() : null;
  }
  function remember() { const range = rangeInside(); if (range) saved.current = range; }
  function select(range) {
    root.current.focus();
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
  function restore() {
    let range = saved.current;
    if (!range || !root.current.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(root.current);
      range.collapse(false);
    }
    select(range);
    return range;
  }
  function sync() {
    const text = read(root.current);
    last.current = text;
    change(text);
    remember();
  }
  function insert(field,range) {
    if (!fields.includes(field)) return;
    const old = dragging.current?.node;
    if (old && old.contains(range.startContainer)) return;
    old?.remove();
    range.deleteContents();
    const node = chip(field);
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    select(range);
    sync();
  }
  function start(event) {
    const target = event.target.closest?.("[data-field]");
    if (!target) return;
    dragging.current = {field:target.dataset.field,node:root.current.contains(target) ? target : null};
    event.currentTarget.classList.toggle("movingMessageField",Boolean(dragging.current.node));
    event.dataTransfer.effectAllowed = dragging.current.node ? "move" : "copy";
    event.dataTransfer.setData("text/plain","{" + target.dataset.field + "}");
  }
  function drop(event) {
    event.preventDefault();
    if (!dragging.current) return;
    const {clientX:x,clientY:y} = event;
    let range = document.caretRangeFromPoint?.(x,y);
    if (!range) {
      const point = document.caretPositionFromPoint?.(x,y);
      if (point) {
        range = document.createRange();
        range.setStart(point.offsetNode,point.offset);
        range.collapse(true);
      }
    }
    if (!range || !root.current.contains(range.startContainer)) range = restore();
    const anchor = range.startContainer;
    const target = (anchor.nodeType === Node.ELEMENT_NODE ? anchor : anchor.parentElement)?.closest("[data-field]");
    if (target) {
      const rect = target.getBoundingClientRect();
      if (x < rect.left + rect.width/2) range.setStartBefore(target);
      else range.setStartAfter(target);
      range.collapse(true);
    }
    root.current.closest(".templateCopy").classList.remove("movingMessageField");
    insert(dragging.current.field,range);
    dragging.current = null;
  }
  return <section className="templateCopy" onDragStart={start} onDragEnd={e=>{dragging.current=null;e.currentTarget.classList.remove("movingMessageField");}}>
    <div className="messageEditorHeading">
      <b id={id}>Texto del mensaje</b>
      <button type="button" onClick={()=>{
        last.current=null;
        dragging.current=null;
        change(original);
        onReset?.();
        setResetVersion(version=>version+1);
      }}>Restablecer texto original</button>
    </div>
    <div className="messageBody" ref={root} contentEditable suppressContentEditableWarning
      role="textbox" aria-multiline="true" aria-labelledby={id} aria-describedby={id+"Help"} aria-invalid={!!error}
      onInput={sync} onKeyUp={remember} onMouseUp={remember} onBlur={remember}
      onPaste={e=>{e.preventDefault();document.execCommand("insertText",false,e.clipboardData.getData("text/plain"));}}
      onDragOver={e=>e.preventDefault()} onDrop={drop}/>
    <div className="templateCopyInfo"><small id={id+"Help"}>Arrastra un campo al mensaje o tócalo para insertarlo. Para quitarlo, arrástralo de vuelta a Campos disponibles.</small><small>{value.length}/800</small></div>
    {error && <small role="alert">{error}</small>}
    <div className="messagePalette" onDragOver={e=>{if(dragging.current?.node)e.preventDefault();}}
      onDrop={e=>{if(dragging.current?.node){e.preventDefault();root.current.closest(".templateCopy").classList.remove("movingMessageField");dragging.current.node.remove();dragging.current=null;sync();}}}>
      <b>Campos disponibles</b>
      <div>{fields.map(field=><button className="messageField" key={field} type="button" draggable data-field={field}
        onMouseDown={remember} onClick={()=>insert(field,restore())}>{"{"+field+"}"}</button>)}</div>
    </div>
  </section>;
}
