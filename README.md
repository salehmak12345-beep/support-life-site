# Support Life website handoff

Edit the files in `public` and save them to the `main` branch. Netlify publishes them to supportlives.org on its own. You need a free GitHub account, and no Netlify or Cloudflare login.

This repo is public, so anyone can read it. Never add donor details, passwords or private links.

## Get access

1. Make a free account at https://github.com/signup.
2. Send Saleh your GitHub username.
3. Accept the invite GitHub emails you.

## What's in the folder

| Path | What it is |
| --- | --- |
| `public/` | The whole site: 11 pages plus the "page not found" page. Plain HTML, no build step |
| `public/assets/css/styles.css` | All styling |
| `public/assets/js/site.js` | Menus, slideshow, and the volunteer and contact forms |
| `public/assets/js/donate.js`, `donation-backend.js` | The donate page and its Zelle and stock forms |
| `netlify/functions/submission-created.mjs` | Copies each form into the Google Sheet |
| `netlify.toml` | Tells Netlify where the two folders above are |

The menu and footer are repeated in every page, so a change there has to be made in each file.

## Make a change

**Small wording fix, in the browser**

1. Open the file in `public` on GitHub and press the pencil.
2. Make the edit and press **Commit changes**. The site updates by itself shortly after.

**Bigger changes, on your computer**

1. Install GitHub Desktop and clone this repo.
2. Edit the files in `public`.
3. To preview, run `python3 -m http.server 8000` inside `public` and open `http://localhost:8000`. Forms act as if they worked but send nothing from here.
4. Commit everything together, then press **Push origin**. That publishes it.

Each publish uses 15 of the free plan's 300 monthly credits, so there's room for about 20 a month. Group small edits into one commit.

## Where each form goes

| Form | Page | Name in the code | Tab in the Google Sheet |
| --- | --- | --- | --- |
| Zelle gift | `/donate/` | `zelle-gift` | Donations |
| Stock gift | `/donate/` | `stock-gift` | Donations |
| Volunteer | `/volunteer/` | `volunteer` | Volunteers |
| Contact | `/about/` | `contact` | Contact |

Every form takes the same route:

1. Someone presses send, and Netlify saves the entry and filters spam.
2. Netlify emails the Support Life team.
3. `submission-created.mjs` adds a row to the sheet.

Card, PayPal and Venmo gifts go through Givebutter, which is embedded on the donate page and separate from all of this.

## Keep the forms connected

- Keep `data-netlify="true"`, `netlify-honeypot="website"` and the `name` on each `<form>` tag. Without them Netlify stops seeing the form.
- Never copy pages from the live site with View Source or a downloader. Netlify removes those tags from what visitors see, so the copy has dead forms. Work from this folder.
- On the donate page, the two hidden forms near the bottom are what Netlify reads. Keep them.
- Restyle, reorder and relabel fields freely. Don't change a field's `name`, because the sheet looks for it.
- Keep the file name `submission-created.mjs`. Netlify runs it because of that name.
- The private Google link is stored in Netlify as `TRACKER_URL`. Never paste it into a file here.
- Keep the stock transfer details behind the donor form.

## Add a field or a new form

**New field on the volunteer or contact form**

1. Add the input to the page with its own `name`.
2. Add that name to the form's `fields` list under `FORMS` in `site.js`.
3. Tell Saleh the name, so he can add a column to the sheet and update its script.

**New field on the Zelle or stock form**

1. Add the input to the visible form, and the same `name` to the hidden form near the bottom of the page.
2. Pass it through in `donate.js` and `donation-backend.js`.
3. Tell Saleh the name, as above.

**A brand new form**

1. Copy the contact form in `public/about/index.html`, including its `data-` tags and hidden "Leave this empty" box. Change `name` and `data-form` to a new name.
2. Add that name under `FORMS` in `site.js`, with its fields and thank-you message.
3. Add it to `TYPES` in `submission-created.mjs`.
4. Tell Saleh, so he can add a sheet tab, update the script and set the email alerts.

Until the Google side is ready, entries are still saved in Netlify.

## After you publish

1. Open the page on supportlives.org and check it.
2. If you touched a form, send one entry marked TEST and ask Saleh to check the sheet and delete the row.
3. To undo a change in GitHub Desktop, right-click the commit under History, choose **Revert changes in commit**, then push.

## Open items

- [ ] Redirect old links such as `/mission/`, `/501c/` and `/get-yana/`, which show "page not found".
