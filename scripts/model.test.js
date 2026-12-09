import { stages, stageMessage } from "../src/journey.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  capacity,
  customIndex,
  customError,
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
test("preview and schedule all eleven presets per household", () => {
  const w = sample(),
    g = w.guests[0];
  process.env.META_TEMPLATE_NAMES = JSON.stringify(
    templates.map((_, i) => "invite_" + i),
  );
  for (let i = 0; i < customIndex; i++) {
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
  assert.equal(templates.length, 12);
  process.env.META_TEMPLATE_NAMES = JSON.stringify(
    templates.map((_, i) => ({
      none: "text" + i,
      image: "img" + i,
      document: "doc" + i,
    })),
  );
  for (let i = 0; i < customIndex; i++)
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
test("non-template Excel headers, compound given names, surnames and overrides", () => {
  const m = mapping([
    "Full Name",
    "Phone Number",
    "Email Address",
    "Number of Guests",
    "Dietary Restrictions",
  ]);
  const names = [
    "Ana Sofía de la Torre Ruiz",
    "Juan Carlos Ruiz de León",
    "María del Carmen López García",
    "Pérez López, Ana",
    "Marisol",
    "Diego Pérez",
    "Andrea García-López Vera",
  ];
  const rows = names.map((n, i) => [
    n,
    "+1 202-555-010" + i,
    "test@example.com",
    2,
    "Vegetariana",
  ]);
  const data = review(rows, m);
  assert.ok(
    data.every(
      (r) =>
        !r.error &&
        r.g.seats === 2 &&
        r.g.diet === "Vegetariana" &&
        r.g.email === "test@example.com",
    ),
  );
  const parts = (g) => [
    g.firstName,
    g.additionalNames,
    g.firstSurname,
    g.secondSurname,
  ];
  assert.deepEqual(
    data.map((r) => parts(r.g)),
    [
      ["Ana", "Sofía", "de la Torre", "Ruiz"],
      ["Juan", "Carlos", "Ruiz", "de León"],
      ["María", "del Carmen", "López", "García"],
      ["Ana", "", "Pérez", "López"],
      ["Marisol", "", "", ""],
      ["Diego", "", "Pérez", ""],
      ["Andrea", "", "García-López", "Vera"],
    ],
  );
  const custom = review(
    [["Eva Sol Ruiz", rows[0][1], "a@example.com", 1, ""]],
    m,
    [],
    { 0: { additionalNames: "Sol", firstSurname: "Ruiz", secondSurname: "" } },
  )[0].g;
  assert.equal(custom.originalName, "Eva Sol Ruiz");
  assert.equal(custom.name, "Eva Sol Ruiz");
  assert.ok(invite(sample(), custom).includes("Eva Sol"));
});


test("stage selections drive Meta parameters and confirmation receipts per wedding", () => {
  const w = sample(), g = { ...w.guests[1], confirmed: 1 };
  for (const [stage, kind, key, legacy] of [
    ["followup", "reminder1", "META_FOLLOWUP_TEMPLATES", "META_REMINDER_TEMPLATE"],
    ["reminder", "directions", "META_EVENT_REMINDER_TEMPLATES", "META_DIRECTIONS_TEMPLATE"],
  ]) {
    process.env[legacy] = "legacy";
    process.env[key] = "[]";
    assert.equal(payload(w, g, kind).template.name, "legacy");
    const names = stages[stage].options.slice(0, customIndex).map((_, i) => stage + i);
    process.env[key] = JSON.stringify(names);
    names.forEach((name, i) => {
      const wedding = { ...w, messageStyles: { [stage]: i } };
      const t = payload(wedding, g, kind).template;
      assert.equal(t.name, name);
      assert.deepEqual(t.components[0].parameters.map(p => p.text), stageMessage(wedding, g, stage).values);
    });
    process.env[key] = "[]";
    assert.throws(() => payload({ ...w, messageStyles: { [stage]: 1 } }, g, kind), /aprobada/);
  }
  for (const [i] of stages.thanks.options.slice(0, customIndex).entries()) {
    const body = stageMessage({ ...w, messageStyles: { thanks: i } }, g, "thanks").body;
    assert.ok(body.includes("1 lugar") && body.includes(w.couple) && body.includes(g.name));
    assert.ok(body.includes("Dieta:") && body.includes("Transporte:"));
  }
});

test("each stage has eleven presets and one independently editable wedding message", () => {
  const w = sample(), g = w.guests[0];
  for (const options of [templates, stages.followup.options, stages.reminder.options, stages.thanks.options]) {
    assert.equal(options.length, 12);
    assert.equal(new Set(options.map(([name]) => name)).size, 12);
    assert.ok(options.slice(0, customIndex).every(([, body]) => body.trim()));
    assert.equal(options[customIndex][0], "Personalizada");
  }
  w.design = customIndex;
  w.messageStyles = { followup: customIndex, reminder: customIndex, thanks: customIndex };
  w.customMessages = { invite: "Querida {nombre}, ven a celebrar con {pareja}.",
    followup: "¿Nos acompañas, {nombre}?", reminder: "Tu destino: {ubicacion}.",
    thanks: "Gracias por tus {confirmados}, {nombre}." };
  assert.ok(customError("invite", "{sitio}"));
  assert.ok(customError("reminder", "{nombre"));
  assert.ok(customError("invite", "  "));
  assert.equal(invite(w, g), "Querida " + g.name + ", ven a celebrar con " + w.couple + ".");
  assert.ok(stageMessage(w, g, "thanks").body.includes("Gracias por tus 2 lugares, " + g.name));
  process.env.META_CUSTOM_TEMPLATES = JSON.stringify(["invite", "followup", "reminder"].map(stage => ({
    stage, media: "none", name: "approved_" + stage, text: w.customMessages[stage],
  })));
  for (const [stage, kind] of [["invite", "invite"], ["followup", "reminder1"], ["reminder", "directions"]])
    assert.equal(payload(w, g, kind).template.name, "approved_" + stage);
  assert.throws(() => payload({ ...w, customMessages: { ...w.customMessages, invite: "Otra versión" } }, g, "invite"), /aprobada/);
  assert.throws(() => payload({ ...w, templateMedia: { [customIndex]: { kind: "image", url: "https://example.com/cover.jpg" } } }, g, "invite"), /aprobada/);
});
