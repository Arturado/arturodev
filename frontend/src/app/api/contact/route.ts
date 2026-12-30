import { Resend } from "resend";
import { handleContact } from "@/lib/contact-handler.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type ContactInput = { name: string; email: string; message: string; recaptchaToken: string };

export function POST(req: Request) {
  return handleContact(
    req,
    async (contact: ContactInput) => {
      const base = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:4000/api";
      return fetch(`${base.replace(/\/$/, "")}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contact),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(7000),
      });
    },
    async (id: string, contact: ContactInput) => {
      const apiKey = process.env.RESEND_API_KEY;
      const recipient = process.env.CONTACT_EMAIL;
      const sender = process.env.CONTACT_FROM_EMAIL || recipient;
      if (!apiKey || !recipient || !sender) return false;
      const resend = new Resend(apiKey);
      const { error } = await resend.emails.send({
        from: sender,
        to: recipient,
        subject: "Nuevo mensaje de contacto",
        text: `Nombre: ${contact.name}\nEmail: ${contact.email}\n\n${contact.message}`,
        replyTo: contact.email,
      }, { idempotencyKey: `contact/${id}` });
      return !error;
    },
  );
}
