import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";
import postcss from "postcss";
import tailwind from "tailwindcss";
import config from "../tailwind.config.js";

test("the production stylesheet retains both button sizes and every interactive variant", async () => {
  const source = new URL("../src/index.css", import.meta.url);
  const stylesheet = await postcss([tailwind(config)]).process(await readFile(source, "utf8"), { from: source.pathname });
  for (const [size, minimumHeight] of [["md", "2.75rem"], ["sm", "2.5rem"]]) {
    const declarations = new Map();
    stylesheet.root.walkRules(".paw-button-" + size, (rule) => {
      rule.walkDecls((declaration) => { declarations.set(declaration.prop, declaration.value); });
    });
    assert.equal(declarations.get("min-height"), minimumHeight);
    for (const side of ["top", "right", "bottom", "left"]) {
      assert(parseFloat(declarations.get("padding-" + side)) > 0, "Missing " + side + " padding on " + size);
    }
  }
  for (const variant of ["bordered", "flat", "light"]) {
    let hoverExists = false;
    stylesheet.root.walkRules(".paw-button-" + variant + ":hover", () => { hoverExists = true; });
    assert(hoverExists, "Missing compiled hover rule for " + variant);
  }
});
