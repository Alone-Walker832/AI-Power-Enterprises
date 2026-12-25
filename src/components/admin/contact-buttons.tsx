import { Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { mailtoHref, whatsappHref } from "@/lib/admin/text";

/** WhatsApp and email with the message already written. Missing details hide the button. */
export function ContactButtons({
  phone,
  email,
  subject,
  message,
}: {
  phone: string | null | undefined;
  email: string | null | undefined;
  subject: string;
  message: string;
}) {
  const whatsapp = whatsappHref(phone, message);
  const mail = mailtoHref(email, subject, message);
  if (!whatsapp && !mail) {
    return <span className="text-xs text-muted-foreground">No phone or email on file</span>;
  }
  return (
    <span className="flex flex-wrap gap-2">
      {whatsapp && (
        <Button asChild size="sm" variant="outline" className="rounded-lg">
          <a href={whatsapp} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden="true" /> WhatsApp
          </a>
        </Button>
      )}
      {mail && (
        <Button asChild size="sm" variant="outline" className="rounded-lg">
          <a href={mail}>
            <Mail aria-hidden="true" /> Email
          </a>
        </Button>
      )}
    </span>
  );
}
