// Every sentence here is listed in docs/WORDING.md with its status: approved by the owner, or DRAFT until then.
// Plain facts about the code as it is. A change to what is sent or kept changes this file in the same commit. No legal claims.

export type PrivacySection = { heading: string; lines: readonly string[] };

/** The owner's own contact address, published on the owner's decision (2026-12-04). The page shows it as a mail link. */
export const CONTACT = "chinmay@chinmaykashyap.com";

export const PRIVACY: { title: string; heading: string; intro: string; sections: readonly PrivacySection[] } = {
  title: "Pipefinch — privacy",
  heading: "Privacy",
  intro: "Plain facts about what this version of Pipefinch does with data.",
  sections: [
    {
      heading: "Who runs it",
      lines: ["Pipefinch is a personal portfolio project by Chinmay Ramesh Kashyap.", `Contact: ${CONTACT}`],
    },
    {
      heading: "The public demo",
      lines: [
        "Every person and company the demo shows is invented.",
        "AI and live lead search are switched off. No lead database, email service or AI is called. Pipefinch sends nothing on to any other company.",
        "'Send to my CRM' is the one way leads leave for another address: your browser posts the leads you picked to the webhook address you gave, only after you confirm. Pipefinch's server takes no part in it.",
        "'Send to my CRM' sends, for each lead you picked: full name, first and last name, job title, company name, company web address, company country, LinkedIn link, the reasons, and the draft if there is one. Email addresses are not sent.",
        "Some buttons send what you typed to Pipefinch's own server, which answers and does not store it: your business description when you ask for a profile, the confirmed profile when you rank leads, and one lead's details with your profile and description when you ask for an email draft that was not prepared in advance for an invented lead.",
        "Leave out names and contact details of people from your description. Choosing an example sends nothing.",
        "'Find email' on a demo lead shows an invented result made in your browser, and nothing is sent for it.",
        "'Research this company' on a demo lead shows a saved example made in your browser, and nothing is sent for it.",
        "A CSV file you load is read in your browser and is not uploaded. Without an access code, a draft for one of its leads is made in your browser and nothing is sent for it. Asking for an email address or company research for one of its leads, or for a draft with a code, sends that lead's details to Pipefinch's server.",
      ],
    },
    {
      heading: "With an access code: live features",
      lines: [
        "Live features work only where they are switched on and only with an access code that the owner has given you. Without it, this site is the demo.",
        "Needs an access code. Ask for one at contact@chinmaykashyap.com.",
        "When you press 'Confirm profile and find leads', People Data Labs receives the filters of your confirmed profile (industries, company sizes, headquarters countries, buyer roles and levels, and what to leave out) and the number of leads asked for, at most 5. It does not receive your description.",
        "When you press 'Find email', Hunter receives that person's first name, last name and company web address.",
        "When you press 'Suggest my customer profile', Groq receives your business description. When you press 'Draft first email', the AI service receives the lead's name, job title, role, level, company name, size, industry and headquarters, with your description, your buyers and the language.",
        "When the AI is asked for an email draft, Groq receives the lead's name, job title, role, level, company name, company size, industry and headquarters, with your business description, your buyers and the language. Pipefinch's instructions to the AI go with each request.",
        "For a person who started in their role in the last three months, Groq also receives the month and year of the start.",
        "If you have pressed 'Research this company' for that lead, the first reason to call that it found, in the company's own words from its website, goes with the draft request too.",
        "If OpenRouter is set for email drafts, the details above go to OpenRouter, and to the company that runs the model there, instead of Groq. Every such request asks for no data collection and for Zero Data Retention. The profile suggestion stays with Groq.",
        "If you give your company's website, the server reads up to 3 public pages of it when you press 'Suggest my customer profile', as far as the site's rules for robots allow, and the AI service receives their text, which may name people, together with your description. If the site cannot be read, only your description is sent. The profile is still yours to change and confirm.",
        "Your company's name and website and your list of companies to leave out are not sent to the lead database. Pipefinch's own code uses them to leave those companies' leads out of every list.",
        "After a live search, job titles that Pipefinch's own word list cannot read are sent to the AI service in one list, without names or companies, with Pipefinch's instructions. The AI only names a role and a level from fixed lists, or says it cannot tell; the reasons say when a reading was made by AI.",
        "When you press 'Research this company', that lead's details go to Pipefinch's server, which reads up to five public pages of the company's own website, as far as the site's rules for robots allow.",
        "The AI service then receives the text of those pages, which may name people, with the company's name, your business description and your lead's job title. It does not receive your lead's name. For research the AI service is OpenRouter, with no data collection and Zero Data Retention asked for, unless the server is set to Anthropic.",
        "If the server is set to Anthropic, then Anthropic receives what is described here for Groq and OpenRouter: the profile suggestion, the email drafts and the research.",
        "Each service has a free monthly allowance. When it is used up, the button says so and nothing is sent.",
        "The keys for these services are kept in the server's settings. They are never sent to your browser.",
        "The access code you type is sent with your requests to Pipefinch's server and is kept only in the open page. Reloading forgets it.",
      ],
    },
    {
      heading: "What is kept",
      lines: [
        "Pipefinch's server stores none of your descriptions, profiles, leads or email drafts. It keeps today's count of live calls in its memory, to hold daily limits.",
        "It also keeps in its memory the last number of free monthly credits the lead database and the email service reported, and the number of wrong access codes sent from each network address in the last 15 minutes.",
        "If an AI call fails, the server writes one line of technical detail to its log. The code is made to leave keys, names and the text that was sent out of that line.",
        "If a part of the site breaks, the server writes one line to its log: which part, what kind of error and where in the code. The line holds nothing that was sent.",
        "For each call to an outside service, the server writes one line to its log: which service, whether it worked, how long it took, and how many tokens or records. The line holds no name, company, email address, description, draft, access code or network address.",
        "It also holds which part of the site asked, the AI model, a status number, a cost estimate and a short fingerprint of Pipefinch's own instructions.",
        "Our host, Vercel, keeps these lines for 1 hour.",
        "The company that hosts a copy of this site may keep its own technical logs. Pipefinch's code does not control those.",
        "Your browser keeps, in its own storage: confirmed profiles with your description, the last ranked list of each, email drafts, a log of downloads and sends, and the webhook address you gave. Anyone who can use this browser can see them.",
        "A list ranked from your own CSV file, or from a live search, is saved there too, with the people in it.",
        "Your company's name, website and list of companies to leave out are kept in the same place, inside each confirmed profile, and nowhere else.",
        "The job titles that AI read, with the role and level it gave each, are kept in this browser, so that you can download them from Settings.",
        "The statuses, next step dates and notes of the outreach board stay in this browser and are never sent; a CSV file you export from the board holds them.",
        "For a lead on the board, the kind of draft you last copied (AI draft, prepared draft or template) is kept there too, to count replies by kind. It is never sent, and not in the CSV file.",
        "Your sign-off name is kept in this browser and is never sent to our server.",
        "What you type on Find leads is also kept in this browser for the open tab, so that a reload does not lose it. Closing the tab removes it.",
        "A note you save about wrong research stays in this browser and is never sent.",
        "A light or dark theme you choose is saved there as well.",
        "You can delete one profile on the Saved lists page, or everything on the Settings page.",
        "The access code and the keys for other services are never saved.",
        "Pipefinch sets no cookies and uses no analytics.",
      ],
    },
    {
      heading: "Email",
      lines: [
        "Pipefinch never sends emails. You copy a draft and send it yourself.",
        "Under 'Report a wrong lead' or 'Report a wrong draft', the button 'Open in my email app' opens a message to us with what you chose and wrote, the lead's place in the list, the kind of list and short codes for its reasons. Nothing is sent unless you send it.",
        "'Open on LinkedIn' opens LinkedIn in a new tab, only when you press it.",
        "'View on GitHub' on the first page opens GitHub, only when you press it.",
      ],
    },
  ],
};
