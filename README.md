# Trading Journal

A multi-user trading journal for recording closed trades, reviewing instrument history, and understanding performance from manually entered realized results.

## Product decisions

- React, TypeScript, Tailwind CSS, and Supabase are the planned MVP stack.
- Supabase Auth and PostgreSQL Row Level Security will protect each user's workspace.
- Users enter realized P&L after closing a trade. Monetary results are not inferred from price movement, position size, or instrument specifications.
- Financial metrics remain separated by P&L currency; no automatic conversion is planned.
- A trade's calendar date is recorded in the user's selected timezone and remains stable if the profile timezone changes later.
- Screenshots are in the MVP and will use private Supabase Storage with per-user access controls.
- Multiple accounts, broker imports, open positions, and advanced analytics are deferred.

## Development status

Product and data design are approved. UI/UX and project structure have been planned. Implementation has not started.
