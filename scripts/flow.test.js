import test from "node:test";
import assert from "node:assert/strict";
import { flowSettings, scenario, slotIndex } from "../src/flow.js";
import { plan } from "../src/schedule.js";
const event = {id:"a",venue:"Salón",date:"2027-05-22",deadline:"2027-05-15",rounds:2,directions:true,
  guests:[{id:"p",status:"Pendiente"},{id:"c",status:"Confirmado"},{id:"d",status:"Declinado"}]};
test("late confirmation consumes a slot for the count question",()=>{
  assert.deepEqual(scenario(event,"2",2),{sent:["invite","followup1","followup2","count","thanks"],omitted:["reminder"]});
  assert.deepEqual(scenario(event,"decline",1).sent,["invite"]);
  assert.deepEqual(scenario(event,"silent",2).sent,["invite","followup1","followup2"]);
});
test("slot overrides and scheduling respect event settings",()=>{
  assert.equal(slotIndex({...event,flowVariants:{followup2:8}},"followup2"),8);
  assert.equal(flowSettings({...event,flowLimit:2}).rounds,0);
  const jobs=plan(event,new Date("2027-05-01"));
  assert.equal(jobs.length,5);
  assert.equal(jobs.some(j=>j.guest==="d"),false);
  assert.equal(jobs.find(j=>j.kind==="directions").due,"2027-05-15T16:00:00.000Z");
});
