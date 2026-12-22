import assert from "node:assert/strict";
import { test } from "node:test";
import { banner } from "../lib/banner.ts";
import { runCommand } from "../lib/commands.ts";

const COMPANIES = [["corgi", "Corgi"], ["andrenam", "Andrenam"], ["remote-co", "Remote"]];
const go = (raw) => runCommand(raw, COMPANIES).go;

test("the prompt opens pages, companies and searches", () => {
  assert.equal(go("/cart"), "/operators/cart");
  assert.equal(go("CART"), "/operators/cart");
  assert.equal(go("/jobs"), "/operators");
  assert.equal(go("/jobs design & ops"), "/operators?q=design%20%26%20ops");
  assert.equal(go("remote sales"), "/operators?q=remote%20sales");
  assert.equal(go("remote"), "/operators?place=remote");
  assert.equal(go("/company andre"), "/companies/andrenam");
  assert.equal(go("corgi"), "/companies/corgi");
  assert.equal(go("software"), "/operators?q=software");
});

test("the prompt answers without leaving the page when there's nowhere to go", () => {
  for (const raw of ["/help", "/goal", "/nope", "/company", "/company zzz", "/constructor"]) assert.equal(go(raw), undefined, raw);
  assert.equal(runCommand("/clear", COMPANIES).clear, true);
  assert.match(runCommand("/nope", COMPANIES).say[0], /unknown command/);
});

test("the banner's rows are all as wide as it says", () => {
  const { cols, rows } = banner(["/TALENT", "WORK AT A STARTUP_"]);
  for (const r of rows) assert.equal(r.reduce((n, run) => n + run.text.length, 0), cols);
});
