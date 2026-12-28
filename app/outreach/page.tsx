import type { Metadata } from "next";
import { UI } from "../wording";
import { OutreachScreen } from "./OutreachScreen";

export const metadata: Metadata = { title: UI.outreachTitle, description: UI.describeOutreach };

export default function OutreachPage() {
  return <OutreachScreen />;
}
