export type PersonKey = "p1" | "p2";

export interface PersonInputs {
  name: string;
  taxDeferredType: string;
  dividendRate: number;
  growthRate: number;
  taxDeferredBalance: number;
  rothBalance: number;
  brokerageBalance: number;
}

export interface ScenarioInputs {
  startYear: number;
  endYear: number;
  p1: PersonInputs;
  p2: PersonInputs;
}

export interface AccountBalances {
  taxDeferred: number;
  roth: number;
  brokerage: number;
}

export interface ProjectionRow {
  year: number;
  p1: AccountBalances;
  p2: AccountBalances;
  accountTotal: number;
  dividendIncome: number;
  rothPercentage: number;
  taxFreeDividendEstimate: number;
}

export interface AccountSeries {
  id: string;
  label: string;
  color: string;
  values: number[];
}

const SERIES_COLORS = {
  p1TaxDeferred: "#2563eb",
  p1Roth: "#059669",
  p1Brokerage: "#d97706",
  p2TaxDeferred: "#7c3aed",
  p2Roth: "#db2777",
  p2Brokerage: "#0891b2",
} as const;

function safeRate(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function safeBalance(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function projectPerson(person: PersonInputs, yearOffset: number): AccountBalances {
  const growthFactor = Math.max(
    0,
    1 + safeRate(person.dividendRate) + safeRate(person.growthRate),
  );
  const multiplier = growthFactor ** yearOffset;

  return {
    taxDeferred: safeBalance(person.taxDeferredBalance) * multiplier,
    roth: safeBalance(person.rothBalance) * multiplier,
    brokerage: safeBalance(person.brokerageBalance) * multiplier,
  };
}

export function buildProjection(inputs: ScenarioInputs): ProjectionRow[] {
  const startYear = Math.trunc(inputs.startYear);
  const endYear = Math.trunc(inputs.endYear);

  if (!Number.isFinite(startYear) || !Number.isFinite(endYear) || endYear < startYear) {
    return [];
  }

  const rows: ProjectionRow[] = [];

  for (let year = startYear; year <= endYear; year += 1) {
    const yearOffset = year - startYear;
    const p1 = projectPerson(inputs.p1, yearOffset);
    const p2 = projectPerson(inputs.p2, yearOffset);
    const accountTotal =
      p1.taxDeferred + p1.roth + p1.brokerage +
      p2.taxDeferred + p2.roth + p2.brokerage;
    const dividendIncome =
      (p1.taxDeferred + p1.roth + p1.brokerage) * safeRate(inputs.p1.dividendRate) +
      (p2.taxDeferred + p2.roth + p2.brokerage) * safeRate(inputs.p2.dividendRate);
    const rothTotal = p1.roth + p2.roth;

    rows.push({
      year,
      p1,
      p2,
      accountTotal,
      dividendIncome,
      rothPercentage: accountTotal > 0 ? rothTotal / accountTotal : 0,
      taxFreeDividendEstimate:
        p1.roth * safeRate(inputs.p1.dividendRate) +
        p2.roth * safeRate(inputs.p2.dividendRate),
    });
  }

  return rows;
}

export function buildAccountSeries(
  inputs: ScenarioInputs,
  rows: ProjectionRow[],
): AccountSeries[] {
  const specs = [
    { person: "p1", account: "taxDeferred", color: SERIES_COLORS.p1TaxDeferred },
    { person: "p1", account: "roth", color: SERIES_COLORS.p1Roth },
    { person: "p1", account: "brokerage", color: SERIES_COLORS.p1Brokerage },
    { person: "p2", account: "taxDeferred", color: SERIES_COLORS.p2TaxDeferred },
    { person: "p2", account: "roth", color: SERIES_COLORS.p2Roth },
    { person: "p2", account: "brokerage", color: SERIES_COLORS.p2Brokerage },
  ] as const;

  return specs.map(({ person, account, color }) => {
    const personInputs = inputs[person];
    const accountLabel =
      account === "taxDeferred"
        ? personInputs.taxDeferredType.trim() || "Tax-Deferred"
        : account === "roth"
          ? "Roth"
          : "Brokerage";

    return {
      id: `${person}-${account}`,
      label: `${personInputs.name.trim() || (person === "p1" ? "Person 1" : "Person 2")} — ${accountLabel}`,
      color,
      values: rows.map((row) => row[person][account]),
    };
  });
}
