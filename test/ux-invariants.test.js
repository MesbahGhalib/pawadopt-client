import test from "node:test";
import assert from "node:assert/strict";
import { returnLocation } from "../src/utils/returnLocation.js";
import { dhakaTomorrow } from "../src/utils/dhakaDate.js";
import { petLabels, petStatus } from "../src/utils/statusLabels.js";

test("every public pet state has its own label and only available pets permit applications", () => {
  const labels = Object.values(petLabels);
  assert.equal(new Set(labels).size, labels.length);
  for (const status of [undefined, null, "", ...Object.keys(petLabels)]) {
    const normalized = petStatus(status);
    assert.equal(petStatus(normalized), normalized);
    assert.equal(normalized === "available", status === "available");
  }
  for (const token of ["available", "reserved", "adopted", "unavailable", "__proto__", "constructor", "toString"]) {
    for (const unknown of [token.toUpperCase(), " " + token, token + "-", [token], { status: token }]) {
      assert.equal(petStatus(unknown), "unavailable");
    }
  }
});

test("login preserves route context for every combination of known gated routes", () => {
  for (const pathname of ["/dashboard/add-pet", "/dashboard/workspace", "/pets/abc", "/community"]) {
    for (const search of ["", "?workspace=abc", "?tab=billing&billing=returned", "?apply=1", "?report=abc"]) {
      for (const hash of ["", "#application", "#billing"]) {
        assert.equal(returnLocation({ pathname, search, hash }), pathname + search + hash);
      }
    }
  }
  for (const pathname of ["//example.com", "/\\example.com", "https://example.com", "/\t/example.com", "/\n/example.com"]) {
    assert.equal(returnLocation({ pathname }), "/dashboard");
  }
});

test("tomorrow advances one calendar day at every UTC hour, including Dhaka midnight and leap days", () => {
  const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" });
  for (const year of [2024, 2026]) for (const month of [0, 1, 6, 11]) for (const day of [1, 27, 28, 29, 31]) {
    for (let hour = 0; hour < 24; hour++) {
      const now = new Date(Date.UTC(year, month, day, hour, 30));
      const localDate = new Date(formatter.format(now) + "T00:00:00Z");
      localDate.setUTCDate(localDate.getUTCDate() + 1);
      assert.equal(dhakaTomorrow(now), localDate.toISOString().slice(0, 10));
    }
  }
});
