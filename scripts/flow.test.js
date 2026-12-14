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
  const jobs=plan(event,new Date("2027-04-01"));
  assert.equal(jobs.length,5);
  assert.equal(jobs.some(j=>j.guest==="d"),false);
  assert.equal(jobs.find(j=>j.kind==="directions").due,"2027-05-15T16:00:00.000Z");
});

test("scheduled stages resolve presets and calendar dates for eligible guests",()=>{
  const w={...event,flowThanks:false,sendEventDetails:true,entitlements:{eventDetails:true},
    sendCalendar:{invite:{mode:"date",date:"2027-01-10"},followup2:{mode:"before",days:10}}};
  const jobs=plan(w,new Date("2027-01-01"));
  const due=kind=>jobs.find(j=>j.kind===kind)?.due;
  assert.equal(due("invite"),"2027-01-10T16:00:00.000Z");
  assert.equal(due("reminder1"),"2027-04-22T16:00:00.000Z");
  assert.equal(due("reminder2"),"2027-05-12T16:00:00.000Z");
  assert.equal(due("eventDetails"),"2027-05-20T16:00:00.000Z");
  assert.throws(()=>plan({...w,deadline:"2027-05-01"},new Date("2027-01-01")),/cierre/);
  assert.ok(!plan(event,new Date("2027-05-01")).some(j=>j.kind==="reminder1"));
});
