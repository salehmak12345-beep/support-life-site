/* ************************************************************
 *  DONATION FORMS: WHERE SUBMISSIONS GO
 *  ------------------------------------------------------------
 *  Every Zelle and stock form on the site sends through here:
 *    - submitStockDonation(data)  <- the Stock tab on /donate/ (the /donate-stock/ page links there)
 *    - submitZelleDonation(data)  <- the Zelle tab on /donate/
 *
 *  They post to Netlify Forms ("zelle-gift" and "stock-gift"). Netlify
 *  learns those two forms from the hidden blueprints in
 *  _includes/partials/netlify-forms.njk, stores each submission, and
 *  emails it to the addresses set in the Netlify dashboard (README).
 *  Spam: the visible forms skip sending when their hidden "website" box
 *  is filled in, and Netlify also discards any submission that fills it.
 *
 *  On your own computer (localhost) there is no Netlify, so nothing is
 *  sent: the data is printed in the browser console and the form acts as
 *  if it worked. If a real send fails, the page shows the details anyway
 *  and asks the donor to email us, so nothing is lost.
 *
 *  When a gift arrives, log it in Givebutter as an offline donation so
 *  Givebutter emails the receipt.
 * ************************************************************ */

function donationPreviewMode() {
  var host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "";
}

function sendToNetlify(formName, fields) {
  var body = new URLSearchParams();
  body.append("form-name", formName);
  Object.keys(fields).forEach(function (key) {
    var v = fields[key];
    body.append(key, v === undefined || v === null ? "" : String(v));
  });
  if (donationPreviewMode()) {
    console.info("[" + formName + "] PREVIEW ONLY, not sent anywhere:", Object.fromEntries(body));
    return new Promise(function (resolve) { setTimeout(resolve, 400); });
  }
  return fetch("/", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString()
  }).then(function (r) {
    if (!r.ok) throw new Error("Netlify Forms returned " + r.status);
  });
}

function yesNo(v) { return v ? "yes" : "no"; }

/*  data: { name, email, phone, address: { street, city, state, zip },
 *          stocks: [ { ticker: "AAPL", shares: 10 }, ... ], brokerage,
 *          transferDate, notes, anonymous, source, submittedAt, page }   */
function submitStockDonation(data) {
  var a = data.address || {};
  return sendToNetlify("stock-gift", {
    name: data.name,
    email: data.email,
    phone: data.phone,
    street: a.street, city: a.city, state: a.state, zip: a.zip,
    stocks: (data.stocks || []).map(function (s) { return s.ticker + ": " + s.shares + (Number(s.shares) === 1 ? " share" : " shares"); }).join("\n"),
    brokerage: data.brokerage,
    transferDate: data.transferDate,
    notes: data.notes,
    anonymous: yesNo(data.anonymous),
    source: data.source || "donate-stock-page",
    submittedAt: data.submittedAt,
    page: data.page,
    website: ""
  });
}

/*  data: { name, email, amount: 50, date: "" or "2026-11-20", fund,
 *          monthly: false, anonymous: false, source, submittedAt, page }  */
function submitZelleDonation(data) {
  return sendToNetlify("zelle-gift", {
    name: data.name,
    email: data.email,
    amount: data.amount,
    date: data.date,
    fund: data.fund,
    monthly: yesNo(data.monthly),
    anonymous: yesNo(data.anonymous),
    source: data.source || "donate-page",
    submittedAt: data.submittedAt,
    page: data.page,
    website: ""
  });
}
/* ************************* end ************************* */
