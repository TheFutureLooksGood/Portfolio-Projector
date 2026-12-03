# Portfolio Projector

An illustrative portfolio-projection web app. It is for amusement only and is not
for actual budget planning or financial decisions.

## Run locally

```sh
npm install
npm run dev
```

## Current preview scope

The current graph and summary table show six separate account balances from each
person's starting balances, compounded annually by that person's dividend plus
growth rates. Names and tax-deferred account labels are editable and flow into
the graph title, legend, and table headings.

This is a presentation-first preview, not yet a full recreation of the workbook.
It does not include expense withdrawals or inflation, RMDs, contributions,
conversions and withholding, or annual account edits. Those calculations and
their interaction must be mapped and verified before the preview can represent
the spreadsheet's full projection logic.

## Validate

```sh
npm test
npm run build
```
