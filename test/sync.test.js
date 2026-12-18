import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../lib/generator.js";
import { generate as browserGenerate } from "../lib/generator-core.js";
import app from "../client.js";

test("the browser UI module loads without browser globals", () => {
  assert.equal(typeof app.main, "function");
});

test("Node and browser generate identical results with the same random draws", () => {
  function scriptedFill() {
    let i = 0;
    return (buf) => { buf[0] = i++ * 47; };
  }
  for (const options of [{}, { length: 8, symbols: false }, { avoidAmbiguous: false, length: 64 }]) {
    assert.deepEqual(generate(options, scriptedFill()), browserGenerate(options, scriptedFill()));
  }
});
