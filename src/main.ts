import { buildAccountSeries, buildProjection } from "./model.ts";
import type { PersonInputs, ScenarioInputs } from "./model.ts";
import "./style.css";

const defaults: ScenarioInputs = {
  startYear: 2022,
  endYear: 2080,
  p1: {
    name: "Person 1",
    taxDeferredType: "Tax-Deferred",
    dividendRate: 0,
    growthRate: 0,
    taxDeferredBalance: 0,
    rothBalance: 0,
    brokerageBalance: 0,
  },
  p2: {
    name: "Person 2",
    taxDeferredType: "Tax-Deferred",
    dividendRate: 0,
    growthRate: 0,
    taxDeferredBalance: 0,
    rothBalance: 0,
    brokerageBalance: 0,
  },
};

let inputs: ScenarioInputs = structuredClone(defaults);

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("App root element was not found.");
}
const appRoot: HTMLDivElement = app;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function personCard(personKey: "p1" | "p2", person: PersonInputs, title: string): string {
  const prefix = personKey;
  const textField = (
    field: "name" | "taxDeferredType",
    label: string,
    value: string,
  ) => `
    <label class="field">
      <span>${label}</span>
      <input data-person="${prefix}" data-field="${field}" value="${escapeHtml(value)}" />
    </label>`;
  const numberField = (
    field: "dividendRate" | "growthRate" | "taxDeferredBalance" | "rothBalance" | "brokerageBalance",
    label: string,
    value: number,
    suffix = "",
  ) => `
    <label class="field">
      <span>${label}</span>
      <div class="input-wrap">
        <input
          data-person="${prefix}"
          data-field="${field}"
          type="number"
          min="${field.endsWith("Balance") ? "0" : "-100"}"
          step="${field.endsWith("Rate") ? "0.1" : "1000"}"
          value="${field.endsWith("Rate") ? (value * 100).toString() : value.toString()}"
        />
        <span class="input-suffix">${suffix || (field.endsWith("Rate") ? "%" : "")}</span>
      </div>
    </label>`;

  return `
    <section class="person-card" aria-labelledby="${prefix}-heading">
      <div class="card-heading">
        <span class="eyebrow">${title}</span>
        <h3 id="${prefix}-heading">${escapeHtml(person.name)}</h3>
      </div>
      <div class="form-grid">
        ${textField("name", "Name", person.name)}
        ${textField("taxDeferredType", "Tax-deferred account type", person.taxDeferredType)}
        ${numberField("dividendRate", "Dividend rate", person.dividendRate)}
        ${numberField("growthRate", "Growth rate", person.growthRate)}
        ${numberField("taxDeferredBalance", `${person.taxDeferredType || "Tax-deferred"} starting balance`, person.taxDeferredBalance)}
        ${numberField("rothBalance", "Roth starting balance", person.rothBalance)}
        ${numberField("brokerageBalance", "Brokerage starting balance", person.brokerageBalance)}
      </div>
    </section>`;
}

function renderShell(): void {
  appRoot.innerHTML = `
    <header class="site-header">
      <a class="brand" href="#" aria-label="Portfolio Projector home">
        <span class="brand-mark" aria-hidden="true">P</span>
        <span>Portfolio Projector</span>
      </a>
      <span class="prototype-tag">Working preview</span>
    </header>

    <main>
      <section class="hero">
        <div>
          <p class="eyebrow">A household portfolio illustration</p>
          <h1>See your accounts<br /><span>over time.</span></h1>
          <p class="hero-copy">
            Explore how each person’s tax-deferred, Roth, and brokerage balances
            might change under the entered dividend and growth assumptions.
          </p>
        </div>
        <aside class="notice" role="note">
          <strong>For amusement only</strong>
          <span>Not for actual budget planning or financial decisions.</span>
        </aside>
      </section>

      <section class="assumptions section-card" aria-labelledby="inputs-heading">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Scenario setup</p>
            <h2 id="inputs-heading">Starting balances &amp; rates</h2>
          </div>
          <p class="section-note">The same person-specific rates are applied to that person’s three accounts in this preview.</p>
        </div>
        <div class="timeline-controls">
          <label class="field compact">
            <span>First projection year</span>
            <input id="start-year" type="number" step="1" value="${inputs.startYear}" />
          </label>
          <label class="field compact">
            <span>Last projection year</span>
            <input id="end-year" type="number" step="1" value="${inputs.endYear}" />
          </label>
        </div>
        <div class="people-grid">
          ${personCard("p1", inputs.p1, "Person one")}
          ${personCard("p2", inputs.p2, "Person two")}
        </div>
      </section>

      <section class="preview-warning" role="status">
        <span class="warning-icon" aria-hidden="true">!</span>
        <div>
          <strong>This first preview is return-only.</strong>
          <p>
            It compounds each starting balance by that person’s dividend plus growth rate.
            It does not yet include expense withdrawals, inflation, RMDs, contributions,
            conversions, withholding, or annual account edits. Those workbook rules still
            need to be mapped and verified.
          </p>
        </div>
      </section>

      <section class="section-card chart-section" aria-labelledby="chart-heading">
        <div class="section-heading chart-heading">
          <div>
            <p class="eyebrow">Annual account balances</p>
            <h2 id="chart-heading"></h2>
          </div>
          <span class="unit-pill">USD · year-end illustration</span>
        </div>
        <div id="chart" class="chart-frame"></div>
        <div id="legend" class="legend" aria-label="Graph key"></div>
      </section>

      <section class="section-card table-section" aria-labelledby="summary-heading">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Year-by-year view</p>
            <h2 id="summary-heading">Summary table</h2>
          </div>
          <p class="section-note">Account amounts remain separate by person; only the total columns combine them.</p>
        </div>
        <div class="table-scroll">
          <table>
            <thead id="summary-head"></thead>
            <tbody id="summary-body"></tbody>
          </table>
        </div>
      </section>

      <footer class="site-footer">
        <p><strong>For amusement only.</strong> This illustration is not financial, tax, investment, or budgeting advice and should not be used for actual budget planning.</p>
        <p class="footer-note">The full expense, withdrawal, conversion, and RMD logic is still being mapped from the spreadsheet.</p>
      </footer>
    </main>`;

  appRoot.addEventListener("input", onInput);
  updatePreview();
}

function readNumber(element: HTMLInputElement, fallback: number, asPercent = false): number {
  const parsed = Number(element.value);
  if (!Number.isFinite(parsed)) return fallback;
  return asPercent ? parsed / 100 : parsed;
}

function onInput(event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;

  if (target.id === "start-year") {
    inputs.startYear = readNumber(target, inputs.startYear);
  } else if (target.id === "end-year") {
    inputs.endYear = readNumber(target, inputs.endYear);
  } else {
    const personKey = target.dataset.person;
    const field = target.dataset.field;
    if ((personKey !== "p1" && personKey !== "p2") || !field) return;

    const person = inputs[personKey];
    if (field === "name" || field === "taxDeferredType") {
      person[field] = target.value;
    } else if (
      field === "dividendRate" ||
      field === "growthRate" ||
      field === "taxDeferredBalance" ||
      field === "rothBalance" ||
      field === "brokerageBalance"
    ) {
      person[field] = readNumber(
        target,
        person[field],
        field === "dividendRate" || field === "growthRate",
      );
    } else {
      return;
    }
  }

  updatePreview();
}

function money(value: number, digits = 0): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

function percent(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(value);
}

function drawChart(
  rows: ReturnType<typeof buildProjection>,
  series: ReturnType<typeof buildAccountSeries>,
): string {
  const width = 1000;
  const height = 390;
  const margin = { top: 20, right: 28, bottom: 52, left: 92 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const maxValue = Math.max(1, ...series.flatMap((item) => item.values));
  const yMax = maxValue * 1.08;
  const x = (index: number) =>
    margin.left + (rows.length <= 1 ? plotWidth / 2 : (index / (rows.length - 1)) * plotWidth);
  const y = (value: number) => margin.top + plotHeight - (value / yMax) * plotHeight;
  const tickCount = 4;
  const yTicks = Array.from({ length: tickCount + 1 }, (_, index) => (yMax / tickCount) * index);
  const xIndexes = Array.from(
    new Set([0, Math.floor((rows.length - 1) / 3), Math.floor(((rows.length - 1) * 2) / 3), rows.length - 1]),
  );
  const lines = series.map((item) => {
    const points = item.values.map((value, index) => `${x(index).toFixed(2)},${y(value).toFixed(2)}`);
    return `<polyline class="series-line" points="${points.join(" ")}" stroke="${item.color}" />`;
  });
  const yGrid = yTicks
    .map(
      (value) => `
        <line x1="${margin.left}" y1="${y(value)}" x2="${width - margin.right}" y2="${y(value)}" class="grid-line" />
        <text x="${margin.left - 12}" y="${y(value) + 4}" class="axis-label" text-anchor="end">${escapeHtml(money(value))}</text>`,
    )
    .join("");
  const xLabels = xIndexes
    .map(
      (index) => `
        <line x1="${x(index)}" y1="${margin.top + plotHeight}" x2="${x(index)}" y2="${margin.top + plotHeight + 5}" class="axis-tick" />
        <text x="${x(index)}" y="${height - 20}" class="axis-label" text-anchor="middle">${rows[index]?.year ?? ""}</text>`,
    )
    .join("");

  return `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="svg-title svg-description">
      <title id="svg-title">${escapeHtml(chartTitle())}</title>
      <desc id="svg-description">Six account balance series by year, with years on the horizontal axis and dollars on the vertical axis.</desc>
      ${yGrid}
      <line x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${margin.top + plotHeight}" class="axis-line" />
      <line x1="${margin.left}" y1="${margin.top + plotHeight}" x2="${width - margin.right}" y2="${margin.top + plotHeight}" class="axis-line" />
      ${xLabels}
      ${lines.join("")}
      <text x="22" y="${margin.top + plotHeight / 2}" class="axis-title" transform="rotate(-90 22 ${margin.top + plotHeight / 2})" text-anchor="middle">Account balance (USD)</text>
      <text x="${margin.left + plotWidth / 2}" y="${height - 2}" class="axis-title" text-anchor="middle">Year</text>
    </svg>`;
}

function chartTitle(): string {
  const p1 = inputs.p1.name.trim() || "Person 1";
  const p2 = inputs.p2.name.trim() || "Person 2";
  return `${p1} and ${p2} — accounts over time`;
}

function updatePreview(): void {
  const rows = buildProjection(inputs);
  const series = buildAccountSeries(inputs, rows);
  const chartHeading = document.querySelector<HTMLHeadingElement>("#chart-heading");
  const chart = document.querySelector<HTMLDivElement>("#chart");
  const legend = document.querySelector<HTMLDivElement>("#legend");
  const tableHead = document.querySelector<HTMLTableSectionElement>("#summary-head");
  const tableBody = document.querySelector<HTMLTableSectionElement>("#summary-body");
  if (!chartHeading || !chart || !legend || !tableHead || !tableBody) return;

  chartHeading.textContent = chartTitle();

  if (rows.length === 0) {
    chart.innerHTML = `<p class="empty-state">Choose a last projection year that is the same as or later than the first year.</p>`;
    legend.innerHTML = "";
    tableHead.innerHTML = "";
    tableBody.innerHTML = "";
    return;
  }

  chart.innerHTML = drawChart(rows, series);
  legend.innerHTML = series
    .map(
      (item) => `
        <span class="legend-item">
          <span class="legend-swatch" style="--series-color:${item.color}" aria-hidden="true"></span>
          <span>${escapeHtml(item.label)}</span>
        </span>`,
    )
    .join("");

  tableHead.innerHTML = `
    <tr>
      <th scope="col">Year</th>
      <th scope="col">${escapeHtml(inputs.p1.name || "Person 1")} ${escapeHtml(inputs.p1.taxDeferredType || "Tax-Deferred")}</th>
      <th scope="col">${escapeHtml(inputs.p1.name || "Person 1")} Roth</th>
      <th scope="col">${escapeHtml(inputs.p1.name || "Person 1")} Brokerage</th>
      <th scope="col">${escapeHtml(inputs.p2.name || "Person 2")} ${escapeHtml(inputs.p2.taxDeferredType || "Tax-Deferred")}</th>
      <th scope="col">${escapeHtml(inputs.p2.name || "Person 2")} Roth</th>
      <th scope="col">${escapeHtml(inputs.p2.name || "Person 2")} Brokerage</th>
      <th scope="col">Accounts total</th>
      <th scope="col">Dividend income</th>
      <th scope="col">% in tax-free Roths</th>
      <th scope="col">Tax-free dividend estimate</th>
    </tr>`;
  tableBody.innerHTML = rows
    .map(
      (row) => `
        <tr>
          <th scope="row">${row.year}</th>
          <td>${money(row.p1.taxDeferred)}</td>
          <td>${money(row.p1.roth)}</td>
          <td>${money(row.p1.brokerage)}</td>
          <td>${money(row.p2.taxDeferred)}</td>
          <td>${money(row.p2.roth)}</td>
          <td>${money(row.p2.brokerage)}</td>
          <td class="total-cell">${money(row.accountTotal)}</td>
          <td>${money(row.dividendIncome)}</td>
          <td>${percent(row.rothPercentage)}</td>
          <td>${money(row.taxFreeDividendEstimate)}</td>
        </tr>`,
    )
    .join("");
}

renderShell();
