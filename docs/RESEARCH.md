# Company research (PF-73)

Written on 11 December 2026, **before any real run**. The pass bars and the cut order below are fixed from here; a change gets a dated line in [DECISIONS.md](DECISIONS.md).

## PR/FAQ

**Pipefinch now prepares you for the first call, and shows where every sentence came from.** Pick a lead and press "Research this company". Pipefinch reads up to five public pages of the company's own website and lists the reasons to call now (they are hiring for sales, they launched something), each with the exact words from their page. It gives the lead a fit score from 1 to 10 that you can add up yourself, and a one-page call brief: what the company does, what may be hurting them, five questions to ask and two ways to open. If a sentence cannot be traced to their website, your own description or the lead's record, it is not shown. Nothing is ever sent to anyone.

**Who is it for?** A founder or a first salesperson who has a short list and ten minutes before a call.

**Does AI decide the score?** No. Code adds points for what matches the confirmed customer profile and for reasons to call that passed the quote check. The same inputs always give the same score.

**What if the AI makes something up?** A reason to call is shown only if its quote is word for word on the page it names. A sentence of the brief must also pass the claim checker the email drafts already use: no name, number, place, job title or product claim that is not in the sources.

**What does it not do?** It reads only the company's own website, never LinkedIn or search results. It obeys the site's robots.txt. It does not run the page's scripts, so a site that shows its text only through scripts gives nothing, and it says so. The brief is in English; quotes stay in the page's language. Research is not saved after the page is closed; your "this is wrong" notes are saved in your browser.

**What does it cost?** About 10 US cents per company at the list price (measured on three companies, 13 December), inside the same daily limit as the other AI features.

## Pass bars

| # | Bar | How it is measured |
| - | - | - |
| 1 | **0** reasons to call, or facts of a brief, without a verified source | Every quote of every result of the real run is looked up again in the fetched text by code (the script prints the count) |
| 2 | **The same inputs give the same score** | A test, and the real run scores each company twice |
| 3 | **Chinmay rates 5 briefs** "useful" or "not useful" | The five briefs of the real run, one line each in `private/pf73-b/ratings.md`. Suggested bar: 4 of 5 useful |
| 4 | Profile builder on Claude Sonnet 5.5: **at least 4 of 5** (T1 to T5), with H1 to H3 reported apart | The eval that already exists, run on today's model and on Sonnet 5.5 |

## Cut order

If something does not hold up, it is cut in this order: **openers, then the brief, then the score.**

**Never cut:** the quote check, nothing is sent automatically, the daily caps.

## How it works

1. **Input gate.** The lead needs a web address of a public website. No address, no call.
2. **Fetch.** Our code asks for robots.txt first, then the home page, then at most four pages linked from it (about, product, careers, news). A page of templates, categories or add-ons is not taken for the product page: the next candidate is tried (PF-74). Only https, only the company's own domain, only public network addresses, 6 seconds and 1.5 MB per page, 20 seconds in all (500 KB until the first real run, see DECISIONS).
3. **Second gate.** Under 200 characters of text in all, no AI is asked.
4. **Reasons to call.** Claude Sonnet 5.5 returns each with a type, a quote and the page. Code drops every one whose quote is not on that page, and every one that is not a reason to call now (PF-74): the kind must show in the quote's own words, and a hiring reason needs a role's title ("See open positions" is not one). A launch ("ist da" and "jetzt verfügbar" too, PF-77), or a new connection with a named tool, is a reason; a list of the many tools they work with is not (PF-75). A menu, button or link label is never a quote: text in a menu, or a link that stands on two of the pages (PF-75), of 8 words or fewer; a longer headline counts wherever it stands (PF-76). **One exception (PF-85): an open job.** For a hiring reason, a role's title on the careers page, or in a line (or menu entry) that says "Apply", "Express interest" or "Jetzt bewerben", is a quote even though it is a list entry; a role's name that only sits in a menu is still not. A release (a version number such as "v7.0", release notes, a changelog, "now supports", "just shipped"), "Connect <product> to <a named tool>" and "<name> is now in the <company> App Store" are launches. The brief's own quotes keep the menu rule, and every number or name in a sentence still has to stand in its quote.
5. **Score.** Code only. See below.
6. **Brief.** Claude Sonnet 5.5, from the same pages and your description. Code drops every item that fails the quote check or the claim checker. A fact's numbers and names must stand in its own quote (the company's name aside), and every sentence is in English (PF-74). What the company does is one fact to a sentence, and each sentence stands or falls alone (PF-75); a sentence that fails but joins two full facts is judged fact by fact (PF-76). The owner's own runs keep every refused quote with the rule that refused it (PF-76). A claim word about the company stays when its own quote says it in German or Swedish ("automating" over "Automatisierung"). A quote over 300 characters for what the company does is cut at a sentence or clause break to the shortest part that holds the fact, and checked again (PF-77).
7. **Language.** A quote stays as the company wrote it; when it is not in English, the screen names its language (PF-74). Code tells the language from the quote's everyday words, else from the page.

The person's name is not sent to the AI. Their job title is.

## The fit score

| Points | For |
| - | - |
| 2 | The industry matches the profile |
| 1 | The company size matches |
| 1 | The headquarters country matches |
| 2 | The role matches |
| 1 | The level matches (or the profile takes any level) |
| 2 | A verified reason: they are hiring for sales |
| 1 each | A verified reason: new product, expansion, funding, new leader, partnership |

The reasons from the website count 3 at most, and each kind once. The profile counts 7 at most, so the total is 10. Nothing scores under 1.

## The meaning check (PF-88, off)

The quote check says a quote stands on the page, word for word. It cannot say the quote supports the sentence under it: "Our customers are hiring more sales reps" is on the page, and it is not a reason to call the company. The meaning check asks a second model, Claude Haiku 5.5 (not the Sonnet model that wrote the claims), one question about each reason and each fact of the brief: given only this sentence and this quote, does the quote support the sentence, yes or no. One call for all the claims of a research. A "no" takes the claim out, counted in the same "left out by the checks" number; a "yes" changes nothing, so it can only remove. If the call fails, is over the daily cap or answers in a shape we do not accept, the research stays as it is and one log line says the check did not run. It is **off** unless the setting `MEANING_CHECK_ENABLED` is exactly `true`. It has not been run for real: the 20 hand-written test pairs and the command to run them are in docs/rounds/PF-88.md and docs/MORNING.md, and its instruction text is a DRAFT.

## Limits on cost

Every AI call has a `max_tokens`, a prompt under 100,000 tokens (estimated from its size, refused before it is sent), at most two calls at once, retries after "too busy" answers (429, 529), a place in the daily cap and one log line with its cost. The model of each step is set in one file, `lib/ai/models.ts`.
