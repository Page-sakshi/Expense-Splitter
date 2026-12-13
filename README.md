# Expense Splitter (MERN)

Split shared expenses in groups, see who owes whom, and mark payments as settled.

## Run locally
Requires Node 18+ and MongoDB (local or Atlas).

```bash
# 1. API
cd server
cp .env.example .env     # set MONGO_URI and JWT_SECRET
npm install
npm run dev              # http://localhost:5000

# 2. Web app (new terminal)
cd client
npm install
npm run dev              # http://localhost:5173
```
Register two accounts, create a group, add the second user by email, then add expenses.

New accounts require an email in a valid format and a password of at least 8 characters
containing uppercase and lowercase letters, a number, and a symbol. Email ownership is
not verified; a correctly formatted address can still be registered without access to its inbox.

## How balances work
Amounts are stored as integer paise. For each person: net = paid - share owed (+ settlements).
`server/balance.js` then matches the biggest debtor with the biggest creditor until all are zero,
which gives at most (members - 1) payments.

## Ideas to extend (good for interviews)
- Custom/percentage splits, expense categories + charts, CSV export
- React Router, input validation (Zod), tests for balance.js
- Deploy: client on Vercel, API on Render, DB on MongoDB Atlas (point the client proxy/baseURL at the API URL)
