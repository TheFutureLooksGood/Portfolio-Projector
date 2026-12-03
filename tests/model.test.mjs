import assert from "node:assert/strict";
import test from "node:test";
import { buildAccountSeries, buildProjection } from "../src/model.ts";

const scenario = {
  startYear: 2022,
  endYear: 2024,
  p1: {
    name: "Alex",
    taxDeferredType: "401(k)",
    dividendRate: 0.02,
    growthRate: 0.03,
    taxDeferredBalance: 1000,
    rothBalance: 500,
    brokerageBalance: 200,
  },
  p2: {
    name: "Sam",
    taxDeferredType: "403(b)",
    dividendRate: 0.01,
    growthRate: 0.04,
    taxDeferredBalance: 2000,
    rothBalance: 100,
    brokerageBalance: 300,
  },
};

test("projects six individual account balances without pooling people", () => {
  const rows = buildProjection(scenario);

  assert.equal(rows.length, 3);
  assert.equal(rows[0].p1.taxDeferred, 1000);
  assert.equal(rows[0].p2.taxDeferred, 2000);
  assert.equal(rows[1].p1.taxDeferred, 1050);
  assert.equal(rows[1].p2.taxDeferred, 2100);
  assert.equal(rows[2].p1.roth, 551.25);
});

test("derives totals, dividend estimates, and Roth share from separate accounts", () => {
  const [firstYear] = buildProjection(scenario);

  assert.equal(firstYear.accountTotal, 4100);
  assert.equal(firstYear.dividendIncome, 58);
  assert.equal(firstYear.rothPercentage, 600 / 4100);
  assert.equal(firstYear.taxFreeDividendEstimate, 11);
});

test("builds six dynamic legend labels using each person's account type", () => {
  const rows = buildProjection(scenario);
  const series = buildAccountSeries(scenario, rows);

  assert.equal(series.length, 6);
  assert.equal(series[0].label, "Alex — 401(k)");
  assert.equal(series[1].label, "Alex — Roth");
  assert.equal(series[3].label, "Sam — 403(b)");
  assert.equal(new Set(series.map((item) => item.color)).size, 6);
});

test("returns no rows when the year range is reversed", () => {
  assert.deepEqual(buildProjection({ ...scenario, startYear: 2030, endYear: 2029 }), []);
});
