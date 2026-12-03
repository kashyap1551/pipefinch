# Wording

Every sentence a user can read, and every instruction text given to an AI, is a **DRAFT** until the owner approves it. Approval is one dated line in docs/DECISIONS.md; then mark the row APPROVED here.

`tests/repoRules.test.ts` fails when a sentence in the code is missing from this list.

## Home page (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| DRAFT | title | Pipefinch — demo mode |
| DRAFT | description | A B2B sales workspace. This version shows invented demo data only. |
| DRAFT | notice | Every person and company below is invented. No lead database is searched and no email is sent. |
| DRAFT | profile heading | Example profile (fixed for this demo) |
| DRAFT | profile row | Industries |
| DRAFT | profile row | Company size |
| DRAFT | profile row | Company HQ country |
| DRAFT | profile row | Buyers |
| DRAFT | profile row | Left out: job titles containing |
| DRAFT | rule heading | How fit is decided |
| DRAFT | rule | High: every point is met. |
| DRAFT | rule | Medium: the buyer role is met, and exactly one other point is not met or has no evidence. A known buyer level that is not asked for is always Low. |
| DRAFT | rule | Low: everything else. |
| DRAFT | rule | “No evidence” means the record does not say. It never counts as met. |
| DRAFT | list name | Demo leads (invented), best fit first |
| DRAFT | list name | Reasons |
| DRAFT | heading | Left out by the example profile |
| DRAFT | fit badge | "High fit", "Medium fit", "Low fit" |
| DRAFT | reason | "Industry", "Company size", "Company HQ country", "Buyer role", "Buyer level" |
| DRAFT | reason answer | "met", "not met", "no evidence" |
| DRAFT | reason, read from the title | "from job title" |
| DRAFT | missing value (lib/leads/display.ts) | Not stated |
| DRAFT | size (lib/leads/display.ts) | "1–10 people", "1,001–5,000 people", "10,001+ people" |

A reason on the page reads "Industry: met — company.industry = computer software": the field name of the lead record is shown as it is. A reason read from the title reads "Buyer level: met — person.jobTitle = Vertriebsleiter (from job title)".

## Lead database errors (lib/providers/messages.ts, `pdl`)

Not shown anywhere yet.

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | bad_request | The lead database did not accept this search. Change the profile and try again. |
| DRAFT | auth | The lead database did not accept the key. Check the key in your settings. |
| DRAFT | out_of_credits | The lead database account has no credits left. |
| DRAFT | no_match | No people matched this profile. Try wider filters. |
| DRAFT | rate_limited | Too many searches in a short time. Wait a minute, then try again. |
| DRAFT | server | The lead database has a problem on its side. Try again later. |
| DRAFT | unreachable | The lead database could not be reached. Try again later. |
| DRAFT | bad_response | The lead database sent an answer we could not read. |
| DRAFT | unknown | The search failed for a reason we do not recognise. |

## Email service errors (lib/providers/messages.ts, `hunter`)

Not shown anywhere yet.

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | bad_request | The email service did not accept these details. Check the name and company domain. |
| DRAFT | auth | The email service did not accept the key. Check the key in your settings. |
| DRAFT | out_of_credits | The email service account has reached its usage limit. |
| DRAFT | no_match | No work email was found for this person. |
| DRAFT | rate_limited | Too many email lookups in a short time. Wait a moment, then try again. |
| DRAFT | legal_block | This person has asked the email service not to process their data. Do not contact them using this tool. |
| DRAFT | pending | The email check is still running. Try again shortly. |
| DRAFT | try_later | The email could not be checked just now. Try again later. |
| DRAFT | server | The email service has a problem on its side. Try again later. |
| DRAFT | unreachable | The email service could not be reached. Try again later. |
| DRAFT | bad_response | The email service sent an answer we could not read. |
| DRAFT | unknown | The email lookup failed for a reason we do not recognise. |

## Pipefinch's own answers: search and email lookup (lib/search/messages.ts)

Sent by the API; no page shows them yet. The two "lookup_needs_…" sentences show on a lead's card.

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | search_bad_request | The search request was not understood. Check the profile and try again. |
| DRAFT | search_cap | The daily search limit of the shared key does not cover this search. Ask for fewer leads or try again tomorrow. |
| DRAFT | search_not_set_up | The shared lead database key is not set up. |
| DRAFT | wrong_access_code | That access code is not right. |
| DRAFT | own_keys_off | Using your own key is switched off here. |
| DRAFT | email_bad_request | The email request was not understood. Pick one lead and try again. |
| DRAFT | email_cap | Today's email lookups with the shared key are used up. Try again tomorrow. |
| DRAFT | email_not_set_up | The shared email service key is not set up. |
| DRAFT | email_data_off | Email lookup is switched off in this demo. |
| DRAFT | email_needs_access | Email lookup needs the access code. |
| DRAFT | lookup_needs_two_names | No email lookup for this lead: it needs a first and a last name. A full name is split only when it is exactly two words. |
| DRAFT | lookup_needs_domain | No email lookup for this lead: the company's web address is missing. |

## CSV import (lib/csv/messages.ts)

Not shown anywhere yet.

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | empty_file | The file is empty. |
| DRAFT | no_name_column | The file has no column with a person's name. |
| DRAFT | no_company_column | The file has no column with a company name. |
| DRAFT | no_name | No name in this row. |
| DRAFT | no_company | No company name in this row. |
| DRAFT | too_many_cells | This row has more cells than the header row. |
| DRAFT | broken_quotes | The quotation marks in this row are broken. |
| DRAFT | unclosed_quote | A quotation mark is opened here and never closed. This row and the rest of the file could not be read. |
| DRAFT | unreadable | This row could not be read. |

## CSV export (lib/csv/export.ts)

Column names in the downloaded file. Not offered on any page yet. A company size is written as for example "201-500 people"; the values of fit are "high", "medium", "low"; a reason reads "field: outcome (value)", or "field: outcome (title, role from job title)" and the same for level when it was read from the title.

| Status | File | Column names |
| - | - | - |
| DRAFT | HubSpot | "First name", "Last name", "Email", "Job title", "LinkedIn URL", "Company name", "Company domain name", "Industry", "LinkedIn company page", "Pipefinch industry", "Pipefinch full name" |
| DRAFT | Pipedrive | "Person - Name", "Person - First name", "Person - Last name", "Person - Email", "Person - Job title", "Person - LinkedIn URL", "Organization - Name", "Organization - Website", "Organization - Industry", "Organization - LinkedIn profile" |
| DRAFT | both | "Pipefinch role", "Pipefinch levels", "Pipefinch company size", "Pipefinch company HQ country", "Pipefinch company HQ city", "Pipefinch job start date", "Pipefinch last verified", "Pipefinch fit", "Pipefinch reasons", "Pipefinch email status" |

## Server start (lib/access/codeRule.ts)

Seen by whoever starts the server, in its log. The value of the code is never shown.

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | access code too short | PIPEFINCH_ACCESS_CODE is too short: it needs at least 24 characters. Use a long random code, or leave it unset. |

## AI instruction texts

None yet. No AI is connected.
