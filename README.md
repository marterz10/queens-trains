# Queens Trains

Live train times for 90 St–Elmhurst Av (7) and Grand Av–Newtown. Everything here is free. Do this on a computer.

Times come from the public mirror of MTA data at https://wheresthefuckingtrain.com. This is not an official MTA site.

## Part A: put the site online

1. Sign in to GitHub, then go to https://github.com/new
2. In "Repository name" type `queens-trains` (a repository is just an online folder).
3. Choose **Public**. Leave "Add a README" and "Add license" off. Click **Create repository**.
4. On the next page, click the blue link **uploading an existing file**.
5. Drag all seven downloaded files into the box. Keep their names exactly. Click **Commit changes** (this means save).
6. Click **Settings** (top of the repository), then **Pages** (left side).
7. Under "Branch", choose **main** and **/ (root)**, then click **Save**.
8. Wait a few minutes and refresh until it says your site is live.
9. Open `https://USERNAME.github.io/queens-trains/` after replacing USERNAME with your GitHub username.
10. You should see both stations marked **Sample — not live**.

## Part B: turn on live trains

1. Go to https://dash.cloudflare.com and sign up for the free plan. No credit card is needed. Confirm your email if asked.
2. On the left, click **Workers & Pages** (it may sit under "Compute").
3. Click **Create application**, then **Start with Hello World!** (or **Create Worker**).
4. Name it `queens-trains`. Click **Deploy**.
5. Click **Edit code**. Select everything in the code box and delete it.
6. Open `worker.js` from your downloads with Notepad (Windows) or TextEdit (Mac). Select all, copy, paste into the code box. Click **Deploy**.
7. Copy the address ending in `workers.dev`. Open it in a new tab. You should see text containing `"ok":true`.
8. Go back to your GitHub repository. Click **config.js**, then the **pencil** icon.
9. Put your address between the quotes, with no slash at the end. It should look like this:
   `window.TRAIN_CONFIG = { workerUrl: "https://queens-trains.YOURNAME.workers.dev" };`
10. Click **Commit changes**, then **Commit changes** again.
11. Wait about a minute and reload your site. The Sample label should be gone. If something is wrong, the page says what.

GitHub can take 1–2 minutes to publish a change. If you still see the old version, do a hard refresh: Ctrl+Shift+R on Windows, or Cmd+Shift+R on Mac. On a phone, close the tab and open it again.

## Put it on your phone

Open your site. On iPhone, in Safari, tap **Share**, then **Add to Home Screen**. On Android, in Chrome, tap the three dots, then **Add to Home screen**.
