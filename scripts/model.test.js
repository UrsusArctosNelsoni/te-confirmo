import test from "node:test";
import assert from "node:assert/strict";
import {
  capacity,
  review,
  mapping,
  sample,
  invite,
  templates,
} from "../src/model.js";
import { plan, payload } from "../server/common.js";
test("household tiers and custom capacity", () =>
  assert.deepEqual(
    [1, 100, 180, 300, 401, 550].map(capacity),
    [100, 100, 200, 300, 500, 550],
  ));
test("import preserves compound names and reports invalid rows", () => {
  const map = mapping(["Nombre", "Apellidos", "Teléfono", "Lugares"]);
  const data = review(
    [
      ["Ana Sofía", "de la Torre", "5512345678", 2],
      ["Ana", "", "+525512345678", 1],
      ["B", "", "x", 1],
    ],
    map,
  );
  assert.equal(data[0].g.name, "Ana Sofía de la Torre");
  assert.equal(data[0].g.phone, "+525512345678");
  assert.deepEqual(
    data.map((x) => x.error),
    ["", "Teléfono duplicado", "Revisa el teléfono"],
  );
});
test("preview and schedule all ten designs per household", () => {
  const w = sample(),
    g = w.guests[0];
  process.env.META_TEMPLATE_NAMES = JSON.stringify(
    templates.map((_, i) => "invite_" + i),
  );
  for (let i = 0; i < 10; i++) {
    w.design = i;
    assert.ok(invite(w, g).includes(g.name));
    assert.equal(payload(w, g, "invite").template.name, "invite_" + i);
  }
  const jobs = plan(w, new Date("2027-02-01"));
  assert.equal(jobs.filter((x) => x.kind === "invite").length, 4);
  assert.equal(jobs.filter((x) => x.kind === "directions").length, 7);
  assert.equal(new Set(jobs.map((j) => j.guest + j.kind)).size, jobs.length);
});

test("each media variant carries the RSVP buttons and correct header", () => {
  const w = sample(),
    g = w.guests[0];
  assert.equal(templates.length, 10);
  process.env.META_TEMPLATE_NAMES = JSON.stringify(
    templates.map((_, i) => ({
      none: "text" + i,
      image: "img" + i,
      document: "doc" + i,
    })),
  );
  for (let i = 0; i < 10; i++)
    for (const kind of ["none", "image", "document"]) {
      w.design = i;
      w.templateMedia = {
        [i]: {
          kind,
          url: "https://example.com/invite",
          name: "Invitación.pdf",
        },
      };
      const { components, name } = payload(w, g, "invite").template;
      assert.equal(
        name,
        { none: "text", image: "img", document: "doc" }[kind] + i,
      );
      assert.deepEqual(
        components
          .filter((c) => c.type === "button")
          .map((c) => c.parameters[0].payload),
        ["rsvp_yes", "rsvp_no"],
      );
      assert.equal(
        components.find((c) => c.type === "header")?.parameters[0].type,
        kind === "none" ? undefined : kind,
      );
    }
  process.env.META_TEMPLATE_NAMES = "[]";
  assert.throws(() => payload(w, g, "invite"), /aprobada/);
});
