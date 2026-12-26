// Netlify runs this after every verified form submission (spam is already removed).
// It sends Zelle, stock, volunteer and contact forms to the Support Life tracker in Google Sheets.
// The script on the Google side is "Support Life Donation Form Import".
// The private link lives in Netlify (Project configuration > Environment variables), never in this file.
const TRACKER_URL = process.env.TRACKER_URL;
const TYPES = { "zelle-gift": "Zelle", "stock-gift": "Stock", volunteer: "Volunteer", contact: "Contact" };

export default async (req) => {
  const { payload } = await req.json();
  const type = TYPES[payload.form_name || payload.data?.["form-name"]];
  if (!type) return;

  const { ip, user_agent, referrer, ...fields } = payload.data;
  const body = JSON.stringify({ id: payload.id, type, submittedAt: payload.created_at, fields });

  if (!TRACKER_URL) throw new Error("TRACKER_URL is not set in Netlify, so this form did not reach the tracker.");

  let problem;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(TRACKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(15000),
      });
      const result = JSON.parse(await res.text());
      if (result.ok) {
        console.log(`Submission ${payload.id} ${result.added ? "added to" : "already in"} the tracker`);
        return;
      }
      problem = result.error;
    } catch (err) {
      problem = err.message;
    }
    if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 1000));
  }
  // Nothing is lost: the submission is still in Netlify Forms and in the notification email.
  throw new Error(`Submission ${payload.id} did not reach the tracker: ${problem}`);
};
