// A sample file for the import page: five INVENTED people at invented companies on reserved example domains, with the column names
// Apollo's contact export uses. Made so that against the United Kingdom example's profile three are High, one Medium and one Low
// (pinned in tests/importPage.test.ts). Pure; the page offers it as a download made in the browser.

export const SAMPLE_FILE_NAME = "pipefinch-sample.csv";

const HEADER = ["First Name", "Last Name", "Title", "Company", "Website", "# Employees", "Industry", "Company Country"];

const ROWS: string[][] = [
  ["Jamie", "Sample", "Operations Director", "Example Dairies Ltd", "exampledairies.example.com", "250", "Dairy", "United Kingdom"],
  ["Sam", "Example", "Chief Operating Officer", "Test Bakehouse plc", "testbakehouse.example.org", "300", "Food Production", "United Kingdom"],
  ["Alex", "Demo", "Head of Ops", "Demo Drinks Ltd", "demodrinks.example.net", "180", "Wine & Spirits", "Ireland"],
  ["Robin", "Test", "Operations Manager", "Sample Freight Ltd", "samplefreight.example.com", "220", "Logistics & Supply Chain", "United Kingdom"],
  ["Kim", "Sample", "Operations Intern", "Example Chill Foods", "examplechillfoods.example.org", "60", "Food Production", "United Kingdom"],
];

const cell = (text: string) => (/[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);

/** The sample as CSV text: a header row and five rows, comma-separated. */
export const sampleCsv = (): string => [HEADER, ...ROWS].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
