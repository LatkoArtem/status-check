import { Resend } from "resend";

const client = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  if (!client) return;
  try {
    // The SDK reports a refused email in the result and does not throw.
    const { error } = await client.emails.send({
      from: FROM_EMAIL,
      to,
      subject,
      html,
    });
    if (error) console.error("[email] send failed:", error.message);
  } catch (err) {
    console.error("[email] send failed:", err);
  }
}
