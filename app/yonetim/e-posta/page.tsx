import type { Metadata } from "next";
import { EmailComposer } from "@/components/admin/email-composer";
import { requireRole } from "@/lib/auth";
import { emailServiceInfo } from "@/lib/email/send";

export const metadata: Metadata = { title: "E-posta" };

// Alıcılara sırayla gönderilir; server action da bu süreyi kullanır
export const maxDuration = 300;

export default async function EmailAdminPage() {
  const session = await requireRole(["admin", "editor"]);
  if (!session) return null;

  return (
    <div>
      <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">E-posta</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Her alıcıya ayrı e-posta gider; alıcılar birbirinin adresini görmez.</p>
      <EmailComposer service={emailServiceInfo()} ownEmail={session.user.email ?? null} />
    </div>
  );
}
