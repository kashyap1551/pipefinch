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
        "A CSV file you load is read in your browser and is not uploaded. Asking for an email address or a draft for one of its leads sends that lead's details to Pipefinch's server.",
      ],
    },
    {
      heading: "Owner mode, with live features",
      lines: [
        "Live features work only where they are switched on and only with the owner's access code. They are meant for the owner's own computer.",
        "Groq, an AI service, receives your business description when a profile is suggested.",
        "When the AI is asked for an email draft, Groq receives the lead's name, job title, role, level, company name, company size, industry and headquarters, with your business description, your buyers and the language. Pipefinch's instructions to the AI go with each request.",
        "For a person who started in their role in the last three months, Groq also receives the month and year of the start.",
        "If the owner has set OpenRouter for email drafts on their own computer, the details above go to OpenRouter, and to the company that runs the model there, instead of Groq. Every such request asks for no data collection and for Zero Data Retention. The profile suggestion stays with Groq. This public site has no such setting and sends nothing to OpenRouter.",
        "People Data Labs, a lead database, receives the search filters from your confirmed profile: industries, company sizes, headquarters countries, buyer roles and levels, and what to leave out, with the number of leads asked for. It does not receive your description.",
        "Hunter, an email service, receives one picked person's first name, last name and company web address.",
        "The keys for these services are kept in the server's settings. They are never sent to your browser.",
        "The access code you type is sent with your requests to Pipefinch's server and is kept only in the open page. Reloading forgets it.",
      ],
    },
    {
      heading: "What is kept",
      lines: [
        "Pipefinch's server stores none of your descriptions, profiles, leads or email drafts. It keeps today's count of live calls in its memory, to hold daily limits.",
        "If an AI call fails, the server writes one line of technical detail to its log. The code is made to leave keys, names and the text that was sent out of that line.",
        "The company that hosts a copy of this site may keep its own technical logs. Pipefinch's code does not control those.",
        "Your browser keeps, in its own storage: confirmed profiles with your description, the last ranked list of each, email drafts, a log of downloads and sends, and the webhook address you gave. Anyone who can use this browser can see them.",
        "A list ranked from your own CSV file, or from a live search, is saved there too, with the people in it.",
        "The statuses, next step dates and notes of the outreach board stay in this browser and are never sent; a CSV file you export from the board holds them.",
        "For a lead on the board, the kind of draft you last copied (AI draft, prepared draft or template) is kept there too, to count replies by kind. It is never sent, and not in the CSV file.",
        "Your sign-off name is kept in this browser and is never sent to our server.",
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
        "'Open on LinkedIn' opens LinkedIn in a new tab, only when you press it.",
        "'View on GitHub' on the first page opens GitHub, only when you press it.",
      ],
    },
  ],
};
