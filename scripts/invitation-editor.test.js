import test from "node:test";
import assert from "node:assert/strict";
import {fullInvitationText, invite, question} from "../src/model.js";

test("older invitations keep their editable RSVP prompt", () => {
  const event = {design:0,templateText:{invite:{0:"Hola {nombre}"}}};
  assert.equal(fullInvitationText(event),"Hola {nombre}\n*" + question + "*");
});

test("a saved complete invitation can replace or remove the prompt", () => {
  for (const text of ["Hola {nombre}\n_¿Vienes?_", "Hola {nombre}"]) {
    const event = {design:0,templateText:{invite:{0:text}},fullInviteBody:{0:true}};
    assert.equal(invite(event,{name:"Ana",seats:1}),text.replace("{nombre}","Ana"));
    assert.ok(fullInvitationText({...event,design:1}).endsWith("*" + question + "*"));
  }
});
