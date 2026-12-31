# Payfikar

**Pay befikar.** A payment app that has your back when you slip up. It catches likely mistakes before the money leaves, and gives you 7 days to take a payment back.

Payfikar uses play money only. It is a portfolio project, not a real bank.

## What it does

- **Slip check.** Before a payment leaves, it looks for a repeated payment, an amount far from normal, a name that looks like someone you usually pay, and large first payments. If you still send it, the payment is held for 60 seconds so you can cancel.
- **Undo.** Every payment can be questioned for 7 days. You see the likely outcome before you ask.
- **Quick box.** Type `500 to Kabir for football`, `ask Meera 450 for cab` or `split 900 with Kabir and Meera` and the right form opens, filled in.
- **Ask and split.** Ask one person for money, or split a bill between several.
- **Pay by** contact, QR code or account number. People are ranked by who you are likely to pay next.
- **Team area.** Reviewers see both sides, the score and why, then refund or refuse.
- **One-click demo.** Each visitor gets a private set of seven sample people, and can view the same payment as the sender, the receiver or the team. It is deleted after 24 hours.

## How an undo is decided

Each request gets a score out of 100:

| Part | Points | What it means |
| --- | --- | --- |
| How soon you noticed | 30 | Halves every 36 hours |
| What your payments show | 35 | Whether your history backs up the reason you gave |
| Your undo record | 20 | Falls with each refund, twice as fast for refused requests |
| Size of the payment | 15 | Small payments score higher |

| Result | What happens |
| --- | --- |
| 70 or more, with proof | Refunded at once. Only within 24 hours, up to ₹10,000, and three times in 30 days |
| 40 to 69, or no proof | The money is set aside and the receiver has 24 hours to return it or say why not |
| Under 40 | The team looks at both sides first |

If the receiver doesn't reply, amounts up to ₹10,000 that were fully set aside go back. Everything else goes to the team. A refund never takes the receiver below zero.

The rules are in `backend/utils/rules.js`, and the scoring is in `backend/services/insight.js`.

## Run it

You need Node 22 and MongoDB with transactions: Atlas, or a local server running as a replica set.

```bash
cp .env.example .env        # then fill in MONGODB_URI and JWT_KEY
npm install
npm install --prefix frontend
npm run dev                 # the server, on port 3000
npm run dev --prefix frontend
```

For production, run `npm install`, `npm run build` and then `npm start`. One server handles both the API and the pages.

Check your settings against the real services at any time:

```bash
npm run check-setup
```

Create a team account from the command line. There is no public sign-up for reviewers:

```bash
npm run create-admin -- "Full Name" name@example.com "a password of 12 or more characters"
```

## Deploy on Railway

The `production` branch is the one to deploy.

1. **Atlas:** create a free cluster and a database user, and allow `0.0.0.0/0` under Network Access. Railway's address changes unless you are on a plan with static addresses, so the password is what protects the database. Make it long.
2. **Railway:** create a project from this repository, then set the branch to `production` in the service settings.
3. **Variables:** `MONGODB_URI`, `DB_NAME` (`payfikar`), `JWT_KEY`, `CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. Leave out `PORT`, as Railway sets it.
4. **Settings:** build with `npm run build`, start with `npm start`, and use `/api/health` as the healthcheck path. The Node version comes from `package.json`.
5. **Domain:** generate one under Networking.

If a setting is wrong, the server stops and the deploy log says what to fix.

## Tests

```bash
npm test                      # payments, undo and security. Needs MongoDB on port 27017, or TEST_MONGODB_URI
npm test --prefix frontend    # the quick box
npm run lint --prefix frontend
```

## How it is built

MongoDB, Express, React and Node, with Tailwind, Radix, Redux Toolkit and Motion.

```
backend/
  routes, middlewares, controllers   checks the request and shapes the reply
  services/                          the rules: ledger, insight, payments, undo, demo
  models/                            MongoDB schemas
frontend/src/
  pages/, components/                screens and shared parts
  redux/, hooks/, utils/             state, live updates and helpers
```

- Amounts are whole paise, so there are no rounding errors.
- Money moves inside database transactions, and a balance can't go below zero.
- Each payment has its own key, so a retry can't pay twice.
- Sign-in uses an httpOnly cookie. Requests are validated and rate limited.
