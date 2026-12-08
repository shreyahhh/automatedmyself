import { refreshEmails, refreshCalendar } from "@/lib/email/refresh";

export async function seedEmailsAndCalendar(): Promise<void> {
  const emailResult = await refreshEmails();
  const calResult = await refreshCalendar();
  console.log(`  emails: processed ${emailResult.processed}, hidden ${emailResult.hidden}`);
  console.log(`  calendar: processed ${calResult.processed}`);
}
