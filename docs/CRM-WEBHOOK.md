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

**DRAFT (PF-31).** One real send from the live site, https://pipefinch.vercel.app, by the reviewer at about 14:35 Berlin time in the owner's Chrome.

1. A free test address from webhook.site (no account) was saved in Settings, and one invented demo lead (Alex Sample, Sample Freight Inc.) was ticked.
2. The first try failed, as it should: before sending, the browser asks the receiving address whether it accepts requests from another page (a "preflight" request, `OPTIONS`). webhook.site did not say yes by default, so the browser never sent the lead, and Pipefinch showed "Sending to webhook.site failed. …"
3. After "Add CORS headers" was switched on for that test address, the second try showed "Sent to webhook.site. Leads: 1."
4. One `POST` of 984 bytes arrived from `https://pipefinch.vercel.app`. Its JSON matched "What is sent": `source` "pipefinch" and one lead with `fullName`, `firstName`, `lastName`, `jobTitle`, `company`, `companyDomain`, `companyCountry`, `linkedinUrl`, five lines of `reasons`, `draftSubject` and `draftBody`. No email address, key or access code.
5. The address was then removed in Settings. Passed.

No CRM and no n8n has been tried.

## Connecting it in n8n

These steps are written in general terms. They have **not** been tried against a running n8n, and nothing here was checked against n8n's documentation.

1. Make a new workflow and add a "Webhook" step as its start.
2. Set the step to accept `POST`.
3. The browser sends the request from Pipefinch's page to n8n's address, so n8n has to allow requests from that page. If the step has a setting for allowed origins (often called CORS), put your Pipefinch address there, for example `https://pipefinch.example.com`, or `http://localhost:3000` on your own computer.
4. Copy the step's address that is meant for real use (not only for testing). It must start with `https://`.
5. Add a step that splits the list `leads` into one item per lead.
6. Add your CRM's step (for example "create or update a contact") and match the fields from the table above.
7. Switch the workflow on. In Pipefinch, pick one invented demo lead and send it first.

A CRM that offers its own incoming webhook works the same way, if it accepts a request from a web page. Many services meant for server-to-server use do not; n8n (or something like it) can stand in between.

## Try it with n8n on your own computer

**Approved by the owner, 2026-12-05 (PF-10).** General steps, written from n8n's documentation, read on 2026-12-04. **Not tried against a running n8n.**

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
