# Trading Journal

A multi-user trading journal for recording closed trades, reviewing instrument history, and understanding performance from manually entered realized results.

## Product decisions

- React, TypeScript, Tailwind CSS, and Supabase are the planned MVP stack.
- Supabase Auth and PostgreSQL Row Level Security will protect each user's workspace.
- Users enter realized P&L after closing a trade. Monetary results are not inferred from price movement, position size, or instrument specifications.
- Financial metrics stay separated by P&L currency; no automatic conversion is planned.
- A trade's calendar date is recorded using the user's selected timezone and remains stable if the profile timezone changes later.
- Screenshots are in the MVP and will use private Supabase Storage with per-user access controls.
- Multiple accounts, broker imports, open positions, and advanced analytics are deferred.

## Local development

From the repository root:

```sh
npm install
npm run dev
```

Vite 7 is used for the initial development setup. Vite 8's Rolldown native helper was blocked by Smart App Control on the development machine; Vite 7 starts and builds without changing that security setting.

The first frontend milestone provides the React and TypeScript app shell. Supabase integration and journal features have not started yet.
