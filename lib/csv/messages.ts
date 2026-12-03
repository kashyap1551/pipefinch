// DRAFT wording: every sentence here is listed in docs/WORDING.md and waits for the owner's approval.

export const IMPORT_MESSAGES = {
  empty_file: "The file is empty.",
  no_name_column: "The file has no column with a person's name.",
  no_company_column: "The file has no column with a company name.",
  no_name: "No name in this row.",
  no_company: "No company name in this row.",
  too_many_cells: "This row has more cells than the header row.",
  broken_quotes: "The quotation marks in this row are broken.",
  unclosed_quote: "A quotation mark is opened here and never closed. This row and the rest of the file could not be read.",
  unreadable: "This row could not be read.",
} as const;
