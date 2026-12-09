# Send to my CRM: the webhook (approved by the owner, 2026-12-04)

"Send to my CRM" posts the leads you picked to a web address that you give. The request goes **from your browser** to that address. Pipefinch's server is not involved.

## What happens

1. You tick leads and press "Send to my CRM".
2. The first time, you paste your webhook address (you can also set it in Settings). It must start with `https://` (when Pipefinch runs on your own computer, an address starting with `http://localhost` or `http://127.0.0.1` works too). It is kept in this browser only.
3. Pipefinch shows how many leads would go, and to which host. Nothing is sent until you press "Yes, send".
4. The leads are sent once, as JSON, in one request.

The receiving tool must accept requests from a web page (browsers call this CORS); many tools need a setting for this, and without it sending fails with "Sending to … failed" (see "If sending fails" below).

## What is sent

`POST` with the header `Content-Type: application/json`. Every person and company in this example is invented.

```json
{
  "source": "pipefinch",
  "leads": [
    {
      "fullName": "Jane Sample",
      "firstName": "Jane",
      "lastName": "Sample",
      "jobTitle": "Head of Operations",
      "company": "Beispiel Logistik",
      "companyDomain": "beispiel.example.com",
      "companyCountry": "Germany",
      "linkedinUrl": "https://linkedin.example.com/in/jane-sample",
      "reasons": ["company.industry: met (warehousing)", "person.role: met (operations)"],
      "draftSubject": "A question for Beispiel Logistik",
      "draftBody": "Hello Jane Sample,\n\nWould a short call next week be useful?\n\nKind regards"
    }
  ]
}
```

| Field | Meaning | When the record does not say |
| - | - | - |
| `source` | always `"pipefinch"` | |
| `fullName`, `company` | the person and the company | always there |
| `firstName`, `lastName`, `jobTitle` | as in the lead record | `null` |
| `companyDomain` | the company's web address | `null` |
| `companyCountry` | the country of the company's headquarters, **not** where the person lives | `null` |
| `linkedinUrl` | the person's profile link | `null` |
| `reasons` | why the lead was ranked as it was, one line per point, each naming a field of the record | an empty list |
| `draftSubject`, `draftBody` | the email draft for this lead, if you made one | `null` |

**Not sent:** email addresses (neither from the record nor looked up), phone numbers, any service key, your access code, your business description.

## Tried on 2026-12-05

**Approved by the reviewer, 2026-12-05 (PF-31).** One real send from the live site, https://pipefinch.vercel.app, by the reviewer at about 14:35 Berlin time in the owner's Chrome.

1. A free test address from webhook.site (no account) was saved in Settings, and one invented demo lead (Alex Sample, Sample Freight Inc.) was ticked.
2. The first try failed, as it should: before sending, the browser asks the receiving address whether it accepts requests from another page (a "preflight" request, `OPTIONS`). webhook.site did not say yes by default, so the browser never sent the lead, and Pipefinch showed "Sending to webhook.site failed. …"
3. After "Add CORS headers" was switched on for that test address, the second try showed "Sent to webhook.site. Leads: 1."
4. One `POST` of 984 bytes arrived from `https://pipefinch.vercel.app`. Its JSON matched "What is sent": `source` "pipefinch" and one lead with `fullName`, `firstName`, `lastName`, `jobTitle`, `company`, `companyDomain`, `companyCountry`, `linkedinUrl`, five lines of `reasons`, `draftSubject` and `draftBody`. No email address, key or access code.
5. The address was then removed in Settings. Passed.

## Tried with n8n on 2026-12-09

**Tried by the owner and the reviewer, about 03:42 Berlin time (PF-63).** In the owner's n8n Cloud trial: a Webhook step (`POST`, path `pipefinch-leads`, allowed origin https://pipefinch.vercel.app), Split Out on `body.leads`, and Google Sheets "Append row" to a sheet in the owner's Google Drive (n8n has access to Google Sheets only, not to Drive).
From https://pipefinch.vercel.app two invented demo leads, Taylor Example and Alex Sample, both with a draft, were ticked and sent with n8n's production address. Pipefinch showed "Sent to" and the n8n host, then "Leads: 2."
Two rows arrived in the sheet, every column filled, with no email address. Passed, first try.
A Google Sheet is not a CRM: no real CRM has been tried.

![The three steps in n8n: Webhook (POST), Split Out, and Append row in sheet](n8n/n8n-workflow.png)

![The sheet after the send: a header row and two rows of invented leads, Taylor Example and Alex Sample, with their drafts](n8n/sheet-rows.png)

## Connecting it in n8n

**Tried on 2026-12-09, in n8n Cloud version 3.5, with Google Sheets as the place the leads go (approved 2026-12-09 by the reviewer for the owner).** The steps are as they were done; the words of n8n's screens are as they showed then and may change. The workflow can also be imported: see "Import the workflow" below.

1. Make a new workflow and add a **Webhook** step as its start.
2. Set **HTTP Method** to `POST`, and **Path** to `pipefinch-leads` (or a name of your own).
3. The browser sends the request from Pipefinch's page to n8n's address, so n8n has to allow requests from that page. Press **Add Option**, choose **Allowed Origins (CORS)**, and type your Pipefinch address: `https://pipefinch.vercel.app`, or `http://localhost:3000` on your own computer.
4. Add a **Split Out** step after it and set the field to split out to `body.leads`. It makes one item of each lead.
5. In Google Sheets, make a sheet whose first row has these ten column names, in this order: `Received at`, `Full name`, `Job title`, `Company`, `Company website`, `Company country`, `LinkedIn`, `Why it fits`, `Email subject`, `Email draft`.
6. Add a **Google Sheets** step after Split Out. Choose the action **Append row in sheet**. Sign in with Google; n8n needs access to Google Sheets only. Under **Document**, choose **By URL** and paste the link of your sheet. Choose the first sheet.
7. Set the columns to **Map Each Column Manually**, with these expressions:

   | Column | Expression |
   | - | - |
   | Received at | `{{ $now.toFormat('yyyy-MM-dd HH:mm') }}` |
   | Full name | `{{ $json.fullName }}` |
   | Job title | `{{ $json.jobTitle }}` |
   | Company | `{{ $json.company }}` |
   | Company website | `{{ $json.companyDomain }}` |
   | Company country | `{{ $json.companyCountry }}` |
   | LinkedIn | `{{ $json.linkedinUrl }}` |
   | Why it fits | `{{ ($json.reasons || []).join(' \| ') }}` |
   | Email subject | `{{ $json.draftSubject }}` |
   | Email draft | `{{ $json.draftBody }}` |

8. **Publish** the workflow. Copy the Webhook step's **Production URL** (not the Test URL). It must start with `https://`.
9. In Pipefinch, tick one or two invented demo leads, press "Send to my CRM", paste the address, and press "Yes, send". Pipefinch should say how many leads were sent, and the rows should appear in the sheet.

A CRM that offers its own incoming webhook works the same way, if it accepts a request from a web page. Many services meant for server-to-server use do not; n8n (or something like it) can stand in between. Instead of Google Sheets, put your CRM's step (for example "create or update a contact") after Split Out and match the fields from the table above.

n8n Cloud's trial ends after 14 days. The workflow file below is what survives it.

## Import the workflow

The tried workflow is kept in this repository: [pipefinch-to-google-sheets.json](n8n/pipefinch-to-google-sheets.json). It holds no sheet link and no sign-in of anyone: you add your own (approved 2026-12-09 by the reviewer for the owner).

1. In n8n, open a new workflow.
2. Open the `...` menu at the top right and choose **Import from File**.
3. Pick `docs/n8n/pipefinch-to-google-sheets.json` from this repository.
4. In the Google Sheets step, paste the link of your own sheet under **Document**, and choose your own Google credential.
5. Give the sheet the ten column names of step 5 above, **Publish**, and copy the Production URL.

## Try it with n8n on your own computer

**Not tried on a computer of your own.** General steps, read by the reviewer on 2026-12-05; not read by the owner. The try of 2026-12-09 used n8n Cloud, not an n8n on a computer of your own.

n8n is a workflow tool that can receive webhooks. In this try it runs only on your computer, and it receives only two invented demo leads. Nothing goes to n8n's cloud service: you do not sign up for it, and the leads travel from your browser to the n8n on your own computer. By itself, an n8n you run yourself does send usage data to n8n's servers; the long start line in step 2 switches that off, as n8n's documentation describes. (Installing it downloads the package from the internet.)

You need Node.js 20.19 to 24. n8n 3.0 and later is no longer installed this way: `npx n8n` gets the last 2.x version.

1. Open a second Terminal window.
2. Paste this whole line into it and press Enter:

   ```
   N8N_DIAGNOSTICS_ENABLED=false N8N_VERSION_NOTIFICATIONS_ENABLED=false N8N_TEMPLATES_ENABLED=false EXTERNAL_FRONTEND_HOOKS_URLS= N8N_DIAGNOSTICS_CONFIG_FRONTEND= N8N_DIAGNOSTICS_CONFIG_BACKEND= npx n8n
   ```

3. If it asks to install the package, type `y` and press Enter. The first start takes a while.
4. Open http://localhost:5678 in your browser. If n8n shows a set-up screen first, fill it in.
5. Create a new workflow.
6. Add one node: "Webhook".
7. In the node, set "HTTP Method" to `POST`.
8. In the node, press "Add Option" and choose "Allowed Origins (CORS)".
9. Type `http://localhost:3000` into that option.
10. Press "Listen for test event".
11. Copy the **Test URL**. It starts with `http://localhost:5678/webhook-test/`.
12. In your first Terminal window, run `cd ~/Desktop/pipefinch && npm run dev`.
13. Open http://localhost:3000/results in your browser. Do not search: the list shown at first is invented.
14. Tick two leads.
15. Press "Send to my CRM".
16. Paste the Test URL and press "Continue". If Pipefinch asks before you pasted anything, it remembers an older address: press "Change address".
17. n8n listens for 120 seconds only. If it has stopped, press "Listen for test event" again.
18. In Pipefinch, press "Yes, send".
19. Back in n8n, the Webhook node shows the JSON that arrived.
20. Check that it says `"source": "pipefinch"`.
21. Check that there are two leads under `leads`.
22. Check that there is no email address anywhere in what arrived.
23. When you are done, press Control and C in the second Terminal window to stop n8n.
24. In Pipefinch, open Settings and press "Remove address".

If Pipefinch says "Sending to localhost:5678 failed": check that n8n is still running and listening, that you copied the Test URL, and that the allowed origin is exactly `http://localhost:3000`. n8n's documentation does not say how the node answers the browser's question that comes before the request (the "preflight"), so this try is the first proof that it does.

Where this was checked (n8n's documentation):

- The "Webhook" node, "HTTP Method", "Add Option", "Allowed Origins (CORS)" (comma-separated addresses, `*` unless set), "Test URL" and "Listen for test event": https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook
- The test webhook listens for 120 seconds: https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/workflow-development
- The path of a test address is `webhook-test` unless changed: https://docs.n8n.io/deploy/host-n8n/configure-n8n/basic-configuration/use-environment-variables/endpoints
- `npx n8n`, http://localhost:5678, Node.js 20.19 to 24, 2.x only: https://docs.n8n.io/deploy/host-n8n/install-options/install-with-npm
- The settings in step 2 that stop n8n from connecting to n8n's servers: https://docs.n8n.io/deploy/host-n8n/configure-n8n/basic-configuration/configuration-examples/isolate-n8n

## If sending fails

- "answered with an error (status …)": your address was reached and refused the request. Look at its log.
- "Sending to … failed": no answer could be read. Common causes: the address is wrong, the workflow is off, or it does not allow requests from the Pipefinch page. The leads may or may not have arrived, so look there before sending again.
- A redirect is treated as a failure: the leads are never passed on to a second address.

## Keep in mind

- A webhook address often contains a secret part. Anyone who can use your browser can read it. "Remove address" or "Delete everything" in Settings removes it.
- The leads you send are personal data once they are real. What you may do with them is yours to check.
