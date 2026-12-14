import test from "node:test";
import assert from "node:assert/strict";
import {summarize} from "../src/delivery-summary.js";

const flow={rounds:1};
const event={date:"2027-04-22"};
const due="2027-02-23T16:00:00Z";
test("delivery totals follow a corrected recipient through the original batch",()=>{
  const jobs=Array.from({length:200},(_,id)=>({id,kind:"invite",due,state:id<10?"failed":"delivered"}));
  const batch=()=>summarize(event,flow,jobs).find(g=>g.slot==="invite");
  assert.equal(batch().success,190);
  assert.equal(batch().issues.length,10);
  Object.assign(jobs[0],{failures:[{due}],due:"2027-02-24T16:00:00Z",state:"queued"});
  assert.equal(batch().pending,1);
  assert.equal(batch().success,190);
  jobs[0].state="delivered";
  assert.equal(batch().success,191);
  assert.equal(batch().issues.length,9);
});
test("unlaunched stages show a plan and actual send dates use Mexico City",()=>{
  const [invite,followup]=summarize(event,flow,[{kind:"invite",due,attempted_at:"2027-02-24T01:00:00Z",state:"sent"}]);
  assert.deepEqual([...invite.sentDays],["2027-02-23"]);
  assert.equal(invite.inTransit,1);
  assert.equal(followup.date,"2027-03-23");
  assert.equal(followup.planned,true);
});