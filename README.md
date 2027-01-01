# Payfikar

**Pay befikar.** A payment app that has your back when you slip up. It catches likely mistakes before the money leaves, and gives you 7 days to take a payment back.

**Live: [payfikar-production.up.railway.app](https://payfikar-production.up.railway.app)**

Built with MongoDB, Express, React and Node.js. It was called Sitcoin before.

![The home page: balance, things that need an answer, and a payment that can still be taken back](docs/home.jpg)

| Home | Undo | Send |
| --- | --- | --- |
| ![The home page on a phone](docs/phone-home.jpg) | ![Payments that can still be taken back](docs/phone-undo.jpg) | ![Sending money](docs/phone-send.jpg) |

![The team area: both sides of a request, its score and why](docs/team.jpg)

## What it does

- **Slip check.** Before a payment leaves, it looks for a repeated payment, an amount far from normal, a name that looks like someone you usually pay, and large first payments. If you still send it, the payment is held for 60 seconds so you can cancel.
- **Undo.** Every payment can be questioned for 7 days. You see the likely outcome before you ask.
- **Quick box.** Type `500 to Kabir for football`, `ask Meera 450 for cab` or `split 900 with Kabir and Meera` and the right form opens, filled in.
- **Ask and split.** Ask one person for money, or split a bill between several.
- **Pay by** contact, QR code or account number. People are ranked by who you are likely to pay next.
- **Team area.** Reviewers see both sides, the score and why, then refund or refuse.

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

## Run it on your computer

You need [Node.js](https://nodejs.org) 26 and MongoDB with transactions. The free [Atlas](https://www.mongodb.com/atlas) plan is enough. A local server has to run as a replica set.

```bash
git clone https://github.com/Vansh-Singhal/Payfikar.git
cd Payfikar
npm install
npm install --prefix frontend
cp .env.example .env
```

Fill in `MONGODB_URI`, `JWT_KEY` and `SEED_PASSWORD` in `.env`. Then run the server and the pages, each in its own terminal:

```bash
npm run seed
npm run dev
```

```bash
npm run dev --prefix frontend
```

Open http://localhost:5173 and sign in as `aarav.nair@payfikar.in`, or at `/team/login` as `team@payfikar.in`. The password for both is your `SEED_PASSWORD`.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the server and restarts it on changes |
| `npm run build`, then `npm start` | Builds the pages, then serves everything from one server |
| `npm run seed` | Fills the database with people and payments. It empties a database whose name ends in `_dev` or `_test` first, and refuses any other that already has data. |
| `npm run seed:live` | The same for a new, empty live database, using `.env.production` |
| `npm run check-setup` | Tries your settings against the real services |
| `npm run create-admin -- "Full Name" name@example.com "password"` | Creates a team account, or resets its password. There is no public sign-up for reviewers. |
| `npm run lint` | Checks the code style |
| `npm test` | Tests payments, undo and security on a private database in memory |
| `npm test --prefix frontend` | Tests the quick box |
| `npm run test:e2e` | Builds the app and tests it in a real browser. Run `npx playwright install chromium` once first. |

The tests never use your database or your Cloudinary account. The first `npm test` downloads MongoDB, which is several hundred megabytes. GitHub runs all of them on every pull request.

### Settings

| Name | Needed | What it is |
| --- | --- | --- |
| `MONGODB_URI` | Yes | The database address |
| `JWT_KEY` | Yes | A long random text that signs the sign-in cookies. Changing it signs everyone out. |
| `DB_NAME` | No | The database to use. Default `payfikar` |
| `PORT` | No | Default `3000` |
| `CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | For photos | From your Cloudinary dashboard |
| `CLOUDINARY_FOLDER` | No | The folder for photos. Default `payfikar`, or `payfikar-dev` when `DB_NAME` ends in `_dev` or `_test` |
| `SEED_PASSWORD` | For `npm run seed` | The password of every account it adds |

## Put it online

[DEPLOY.md](DEPLOY.md) has every step for Railway, Atlas and Cloudinary.

## How it is built

MongoDB, Express, React and Node, with Tailwind, Radix, Redux Toolkit and Motion.

```
backend/
  routes, middlewares, controllers   checks the request and shapes the reply
  services/                          the rules: ledger, insight, payments, undo
  models/                            MongoDB schemas
  scripts/, tests/                   setup commands and API tests
frontend/src/
  pages/, components/                screens and shared parts
  redux/, hooks/, utils/             state, live updates and helpers
e2e/                                 browser tests
```

- Amounts are whole paise, so there are no rounding errors.
- Money moves inside database transactions, and a balance can't go below zero.
- Each payment has its own key, so a retry can't pay twice.
- Sign-in uses an httpOnly cookie. Requests are validated and rate limited.
