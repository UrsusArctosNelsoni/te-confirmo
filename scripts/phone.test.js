import test from "node:test";
import assert from "node:assert/strict";
import {checkPhone, sendablePhone} from "../src/phone.js";
import {review} from "../src/model.js";

test("interprets local numbers using Mexico or the supplied country", () => {
  for (const [input,country,number] of [
    ["55 1234 5678","","+525512345678"],
    ["020 7946 0958","UK","+442079460958"],
    ["(202) 555-0100","US","+12025550100"],
    ["0034 612345678","España","+34612345678"]
  ]) assert.equal(checkPhone(input,country).number,number);
});

test("flags invalid lengths, characters, and country mismatches before sending", () => {
  for (const [phone,phoneCountry] of [
    ["55123","MX"],["+525512345678000","MX"],["+12025550100","México"],["call 5512345678",""]
  ]) {
    assert.ok(checkPhone(phone,phoneCountry).error);
    assert.equal(sendablePhone({phone,phoneCountry}),false);
  }
});

test("import keeps suspect values for correction and detects normalized duplicates", () => {
  const mapped=review([["Ana","5512345678"],["Leo","+52 55 1234 5678"],["Rosa","55?"]],{name:0,phone:1});
  assert.equal(mapped[0].g.phone,"+525512345678");
  assert.equal(mapped[1].error,"Teléfono duplicado");
  assert.ok(mapped[2].phoneIssue);
  assert.equal(mapped[2].g.phone,"55?");
});
