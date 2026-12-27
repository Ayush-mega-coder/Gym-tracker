# Gym progress tracker

A fitness tracker where each person has their own account. It stores everything in Supabase:

- **Profile:** age, height, weight, goal and activity. Calorie and protein targets are worked out from these, or set by hand.
- **Food:** type meals in plain words, like `2 rotis, 100g paneer, 1 scoop protein`. You get calories, protein, carbs and fat for each item. Foods the list doesn't know can be estimated by AI or looked up in Open Food Facts, or you can save your own.
- **Weight and body measurements:** log on any date, daily or weekly. Covers weight, waist, chest, hips, arm, thigh and body fat %, with a trend chart and a history list you can edit.
- **Workouts:** type sets like `Leg press 100kg 4x10, treadmill 20 min`. You get calories burned, volume, an estimated 1-rep max and a label when you beat your best. There's also a suggested 6-day split.
- **Your own diet plan:** write each meal in plain words, totals update as you type, and you can log a whole meal in one tap.
- **Daily checklist and water count.**

It's a plain HTML/CSS/JS site with no build step, plus one optional Vercel function, `api/estimate.js`.

```
index.html          page
style.css           styles
app.js              app logic
foods.js            food list, exercise list, training split
config.js           your Supabase URL + anon key  ← edit this
api/estimate.js     optional AI nutrition estimates (Vercel function)
supabase/schema.sql database tables + security rules ← run this once
```

---

## 1. Set up Supabase (about 5 minutes)

1. Go to supabase.com → **New project**. Pick a region close to your users, like Mumbai, and save the database password somewhere safe.
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql`, and tap **Run**. This creates the tables. It also turns on row-level security, so each user can only see and change their own data.
3. Open **Project Settings → API** (or the **Connect** button). Copy the **Project URL** and the **anon public** key into `config.js`.
4. Open **Authentication → URL Configuration**:
   - **Site URL:** your Vercel address, like `https://gym-tracker.vercel.app`. Fill this in after step 3 below.
   - **Redirect URLs:** add the same address. Sign-up confirmation and password reset emails link back to this address.
5. Optional: **Authentication → Providers → Email** has "Confirm email" turned on by default. Leave it on for a public site. For quick testing, turn it off so new accounts can log in straight away.

> The anon key is meant to be public. Never put the **service_role** key in `config.js`.

## 2. Put it on GitHub

Create a repo, like `gym-tracker`, and upload all these files, keeping the `api` and `supabase` folders as they are. With git:

```bash
git init
git add .
git commit -m "Gym tracker"
git branch -M main
git remote add origin https://github.com/<you>/gym-tracker.git
git push -u origin main
```

## 3. Deploy on Vercel

1. vercel.com → **Add New → Project** → import the repo.
2. Set **Framework Preset** to **Other**. Leave the build and output settings empty.
3. Tap **Deploy**. You get a link like `https://gym-tracker.vercel.app`.
4. Go back to Supabase step 4 and put this link in Site URL and Redirect URLs.

Every push to `main` redeploys the site automatically.

## 4. Optional: AI estimates for any food

When someone types a food that isn't in the list, they can tap **Estimate unknown foods**:

- **With an Anthropic API key**, Claude estimates calories and macros for any dish, home-made or from a restaurant.
- **Without a key**, the app searches Open Food Facts instead. That works well for packaged foods but less well for home cooking.

To turn on AI estimates, add these in **Vercel → Project → Settings → Environment Variables**, then redeploy:

| Name | Value |
|---|---|
| `ANTHROPIC_API_KEY` | key from console.anthropic.com (paid per use) |
| `SUPABASE_URL` | same as in config.js |
| `SUPABASE_ANON_KEY` | same as in config.js |

Only logged-in users can call the function. Each estimate is a short request to `claude-haiku-5-5`, which you can change with `ANTHROPIC_MODEL`.

## 5. "Continue with Google"

The button shows on the login page by default. It stays broken until you finish these steps; until then, people get a message to use email instead. To hide the button, set `GOOGLE_LOGIN: false` in `config.js`.

1. **Google Cloud Console** (console.cloud.google.com): create a project.
   - Open **APIs & Services → OAuth consent screen**, pick "External", and fill in the app name and your email.
   - Open **Credentials → Create credentials → OAuth client ID** and choose type **Web application**.
   - Under **Authorised JavaScript origins**, add your site, e.g. `https://gym-tracker-phi-jet.vercel.app`.
   - Under **Authorised redirect URIs**, add `https://<your-project-id>.supabase.co/auth/v1/callback`. Supabase shows this exact address on its Google provider page.
2. **Supabase → Authentication → Sign In / Providers → Google**: turn it on, paste the Client ID and Client Secret, and save.
3. Check that **Authentication → URL Configuration** has your Vercel address in both Site URL and Redirect URLs.

---

## Notes

- **Test locally:** run `npx serve .` in this folder and open the address it prints. The AI estimate only works on Vercel. Locally, unknown foods use Open Food Facts.
- **Food values** are typical home-style estimates per serving. Edit `foods.js` to add or change foods. The `GR` table there holds grams per serving, which is used for entries like "150 g rice".
- **Calories burned** use standard MET values: MET × 3.5 × body weight ÷ 200 per minute. Each strength set counts as about 2.5 minutes, including rest.
- **Backups:** Supabase has daily backups on paid plans. Each user can also tap **Copy all my data** in Profile.
