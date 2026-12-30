// Netlify runs this after every verified form submission (spam is already removed).
// It sends Zelle, stock, volunteer and contact forms to the Support Life tracker in Google Sheets.
// The script on the Google side is "Support Life Donation Form Import".
// Volunteer and contact forms are also posted to the Support Life Slack.
// Both private links live in Netlify (Project configuration > Environment variables), never in this file.
const TRACKER_URL = process.env.TRACKER_URL;
const SLACK_FORMS_URL = process.env.SLACK_FORMS_URL;
const TYPES = { "zelle-gift": "Zelle", "stock-gift": "Stock", volunteer: "Volunteer", contact: "Contact" };

export default async (req) => {
  const { payload } = await req.json();
  const type = TYPES[payload.form_name || payload.data?.["form-name"]];
  if (!type) return;

  const { ip, user_agent, referrer, ...fields } = payload.data;

  // The tracker and Slack run separately, so a problem with one never stops the other.
  const results = await Promise.allSettled([sendToTracker(payload, type, fields), sendToSlack(payload, type, fields)]);
  const problems = results.filter((r) => r.status === "rejected").map((r) => r.reason.message);
  // Nothing is lost: the submission is still in Netlify Forms and in the notification email.
  if (problems.length) throw new Error(problems.join(" | "));
};

async function sendToTracker(payload, type, fields) {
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
  throw new Error(`Submission ${payload.id} did not reach the tracker: ${problem}`);
}

// Slack treats &, < and > as special, so visitors' text is escaped (this also stops anyone pinging @channel from a form).
const clean = (value) =>
  [value].flat().filter(Boolean).join(", ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").slice(0, 2500);

export function slackText(type, f) {
  const lines =
    type === "Volunteer"
      ? [
          `*New volunteer: ${clean(f.name)}*`,
          `Phone: ${clean(f.phone)}`,
          `Email: ${clean(f.email)}`,
          clean(f.hub) && `Where: ${clean(f.hub)}`,
          clean(f.skill) && `Can help with: ${clean(f.skill)}`,
          clean(f.reason) && `Volunteering for: ${clean(f.reason)}`,
          clean(f.notes) && `Notes: ${clean(f.notes)}`,
        ]
      : [`*New contact form message from ${clean(f.name)}*`, `Email: ${clean(f.email)}`, `Message: ${clean(f.message)}`];
  return lines.filter(Boolean).join("\n");
}

async function sendToSlack(payload, type, fields) {
  if (type !== "Volunteer" && type !== "Contact") return;
  if (!SLACK_FORMS_URL) {
    console.log("SLACK_FORMS_URL is not set in Netlify, so Slack was skipped.");
    return;
  }
  const res = await fetch(SLACK_FORMS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: slackText(type, fields), unfurl_links: false }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Submission ${payload.id} did not reach Slack: ${res.status} ${await res.text()}`);
  console.log(`Submission ${payload.id} posted to Slack`);
}
