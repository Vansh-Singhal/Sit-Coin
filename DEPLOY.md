# Put Payfikar online

It takes about 30 minutes and costs nothing. Don't add a payment card anywhere, so nothing can ever be billed.

| Part | Where it runs | Free plan |
| --- | --- | --- |
| Website and API, together | [Railway](https://railway.com) | $5 of use a month. If it runs out, the site stops until the next month. |
| Data | [MongoDB Atlas](https://cloud.mongodb.com) | 512 MB |
| Profile photos | [Cloudinary](https://console.cloudinary.com) | A monthly allowance |

## Which keys do I need?

Keep the live ones in a file called `.env.production`, in the project folder on your computer. Git ignores that file, so it never reaches GitHub. Your own computer uses `.env`, with its own database and its own `JWT_KEY`.

| Name | Live value | Where it comes from |
| --- | --- | --- |
| `MONGODB_URI` | The address of the database | Atlas (step 1) |
| `DB_NAME` | `payfikar` | The live database. On your own computer it is `payfikar_dev`. |
| `JWT_KEY` | A long random text | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | From your account | Cloudinary, **Settings**, **API Keys** |
| `PORT` | Leave it out | Railway sets it |

Never put a key in the code, a commit, a screenshot or a chat.

## 1. Prepare the database

1. Open [Atlas](https://cloud.mongodb.com) and choose the **Payfikar** project.
2. Go to **Database Access**. Use the `payfikar` user, which can only read and write data, not the admin one. Choose **Edit**, then **Edit Password**, then **Autogenerate Secure Password**. Copy it, and choose **Update User**.
3. On the cluster, choose **Connect**, then **Drivers**, and copy the address. Put the user name and the password into it and save it as `MONGODB_URI`.
4. Go to **Network Access**. If `0.0.0.0/0` isn't in the list, choose **Add IP Address**, then **Allow Access from Anywhere**. Railway's free plan has no fixed address, so this is needed. The password is what protects the data, so keep it long and private.

## 2. Create the app on Railway

1. Sign in at [railway.com](https://railway.com) with GitHub.
2. Choose **New Project**, then **Deploy from GitHub repo**. Give Railway access to only this repository, and choose it.
3. The first deployment can fail, because the keys aren't there yet. That is fine.
4. Open the service, then **Settings**, and check:

   | Setting | Value |
   | --- | --- |
   | Branch | `production` |
   | Region | Singapore, the closest one to Mumbai, where the database is |
   | Root directory | Empty |
   | Build command | `npm run build` |
   | Start command | `npm run start` |
   | Healthcheck path | `/api/health` |

## 3. Paste the keys

1. In the service, open **Variables**, then **Raw Editor**.
2. Open `.env.production` on your computer, copy all of it, and paste it in.
3. Save, then choose **Deploy**.

If Railway suggests variables it found in `.env.example`, ignore them. Those are only examples.

## 4. Get the address

In **Settings**, under **Networking**, choose **Generate Domain**. On GitHub, put the address next to **About**.

## 5. Check that it works

- [ ] `/api/health` on your address says `Ready`.
- [ ] You can sign up, sign in and sign out.
- [ ] You can send a payment and take it back.
- [ ] You can add a profile photo, and it appears in Cloudinary in the folder `payfikar`.
- [ ] On a phone, you can scan another person's code.

Create the first team account from your computer. There is no public sign-up for reviewers:

```sh
node --env-file=.env.production backend/scripts/createAdmin.js "Full Name" name@example.com "a password of 12 or more characters"
```

To start with people and payments in a new, empty database, add `SEED_PASSWORD` to `.env.production` and run `npm run seed:live`. It stops if the database already has anything in it. Don't paste `SEED_PASSWORD` into Railway.

## 6. Protect the repository

On GitHub, go to **Settings**, **Rules**, **Rulesets**, and create a branch ruleset:

| Setting | Value |
| --- | --- |
| Enforcement status | Active |
| Bypass list | Empty |
| Target branches | The default branch |
| Restrict deletions | On |
| Require a pull request before merging | On, with 0 approvals |
| Block force pushes | On |

## 7. Retire the old Sitcoin site

Once step 5 is all ticked, open the old service in [Render](https://dashboard.render.com), go to **Settings**, and choose **Suspend Web Service**. You can still turn it back on. After a few weeks without missing it, delete it. Its accounts stay in the old database and don't move here.

## 8. After 30 days

Railway starts you on a trial. When it ends, or its $5 is used up, **the site stops**. Open Railway's **Plans** page, choose **Free**, and deploy again. You do this once. After that, look at **Usage** now and then.

## Later changes

Open a pull request into `production`. GitHub runs every check on it, and merging it puts it live. If a new version is broken, open **Deployments** in Railway and choose **Rollback** on an earlier one.

## Changing a password or key

Change it at its source, then in Railway and in `.env.production`. A new `JWT_KEY` signs everyone out once. Before you delete a Cloudinary key, make sure no other project uses it.

## If something goes wrong

Open the deployment in Railway and read its logs. A wrong setting stops the server, and the log says which one and how to fix it. To try the live settings from your computer, run:

```sh
node --env-file=.env.production backend/scripts/checkSetup.js
```

| What you see | What to do |
| --- | --- |
| `MONGODB_URI is missing` or `JWT_KEY is missing` | Paste the keys again (step 3) |
| `Atlas refused the user name or password` | The password in `MONGODB_URI` is wrong (step 1) |
| `Could not reach the database` | Allow access from anywhere in Atlas (step 1) |
| Pages open, but photos fail | Check the three Cloudinary values |
| The site has stopped | The trial has ended (step 8), or the $5 is used up |
