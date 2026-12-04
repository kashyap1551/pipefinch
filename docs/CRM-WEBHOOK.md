# Send to my CRM: the webhook (approved by the owner, 2026-12-04)

"Send to my CRM" posts the leads you picked to a web address that you give. The request goes **from your browser** to that address. Pipefinch's server is not involved.

## What happens

1. You tick leads and press "Send to my CRM".
2. The first time, you paste your webhook address (you can also set it in Settings). It must start with `https://`. It is kept in this browser only.
3. Pipefinch shows how many leads would go, and to which host. Nothing is sent until you press "Yes, send".
4. The leads are sent once, as JSON, in one request.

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

## If sending fails

- "answered with an error (status …)": your address was reached and refused the request. Look at its log.
- "Sending to … failed": no answer could be read. Common causes: the address is wrong, the workflow is off, or it does not allow requests from the Pipefinch page. The leads may or may not have arrived, so look there before sending again.
- A redirect is treated as a failure: the leads are never passed on to a second address.

## Keep in mind

- A webhook address often contains a secret part. Anyone who can use your browser can read it. "Remove address" or "Delete everything" in Settings removes it.
- The leads you send are personal data once they are real. What you may do with them is yours to check.
