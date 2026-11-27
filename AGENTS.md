## Application Architecture & Production Standards

- Custom standalone TanStack Start + React 19 + Tailwind CSS frontend architecture.
- Express + Mongoose server in `server/server.js` connecting securely to MongoDB Atlas.
- Exact delivery note voucher structure matching physical slip (Tech Bay, Gargash Center Deira Dubai, AED).
- Full inventory tracking with SKU, stock quantity, and automated invoice deductions.
- Multi-account Amount Management & Ledger system with separate accounts (Cash, Bank, Customer, Expense) and Debit/Credit transaction tracking.
- Zero dummy data in production state.
- Pure environment separation: MongoDB credentials remain strictly on the backend (`server/.env`).
