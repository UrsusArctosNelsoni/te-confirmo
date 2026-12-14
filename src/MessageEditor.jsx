import React, {useId, useLayoutEffect, useRef} from "react";
import {customFields} from "./model.js";
import {parts} from "./RichMessage.jsx";
import "./message-editor.css";

function chip(field) {
  const node = document.createElement("span");
  node.className = "messageField";
  node.dataset.field = field;
  node.contentEditable = "false";
  node.draggable = true;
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
  const mark = ({B:"*",STRONG:"*",I:"_",EM:"_"}[node.tagName]);
  return mark ? text.split("\n").map(line => line ? mark + line + mark : "").join("\n") : text;
}

export default function MessageEditor({stage,value,change,error}) {
  const root = useRef(null), saved = useRef(null), dragging = useRef(null), last = useRef(null);
  const id = useId(), fields = customFields[stage];
  useLayoutEffect(() => {
    if (last.current === value) return;
    const editor = root.current;
    editor.replaceChildren();
    for (const part of parts(value)) {
      let parent = editor;
      for (const tag of part.styles) {
        const next = document.createElement(tag);
        parent.append(next);
        parent = next;
      }
      for (const chunk of part.text.split(/(\{\w+\})/g)) {
        const field = chunk.slice(1,-1);
        parent.append(chunk.startsWith("{") && fields.includes(field) ? chip(field) : document.createTextNode(chunk));
      }
    }
    saved.current = null;
    last.current = value;
  },[value,fields]);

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
    const target = event.target.closest("[data-field]");
    if (!target) return;
    dragging.current = {field:target.dataset.field,node:root.current.contains(target) ? target : null};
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
    insert(dragging.current.field,range);
    dragging.current = null;
  }
  function format(command) {
    restore();
    document.execCommand("styleWithCSS",false,false);
    document.execCommand(command);
    sync();
  }
  return <section className="templateCopy" onDragStart={start} onDragEnd={()=>{dragging.current=null;}}>
    <b id={id}>Texto del mensaje</b>
    <div className="messageFormat" role="group" aria-label="Formato del texto">
      {[["Normal","removeFormat"],["Negrita","bold"],["Cursiva","italic"]].map(([label,cmd]) =>
        <button key={cmd} type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>format(cmd)}>{label}</button>)}
    </div>
    <div className="messageBody" ref={root} contentEditable suppressContentEditableWarning
      role="textbox" aria-multiline="true" aria-labelledby={id} aria-describedby={id+"Help"} aria-invalid={!!error}
      onInput={sync} onKeyUp={remember} onMouseUp={remember} onBlur={remember}
      onPaste={e=>{e.preventDefault();document.execCommand("insertText",false,e.clipboardData.getData("text/plain"));}}
      onDragOver={e=>e.preventDefault()} onDrop={drop}/>
    <div className="templateCopyInfo"><small id={id+"Help"}>Arrastra un campo al mensaje o tócalo para insertarlo. Para quitarlo, arrástralo de vuelta a Campos disponibles.</small><small>{value.length}/800</small></div>
    {error && <small role="alert">{error}</small>}
    <div className="messagePalette" onDragOver={e=>{if(dragging.current?.node)e.preventDefault();}}
      onDrop={e=>{if(dragging.current?.node){e.preventDefault();dragging.current.node.remove();dragging.current=null;sync();}}}>
      <b>Campos disponibles</b>
      <div>{fields.map(field=><button className="messageField" key={field} type="button" draggable data-field={field}
        onMouseDown={remember} onClick={()=>insert(field,restore())}>{"{"+field+"}"}</button>)}</div>
    </div>
  </section>;
}
