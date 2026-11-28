import { buildMetadata } from "@/services/seo";
import { Mail, MapPin } from "lucide-react";
import ContactForm from "@/components/ContactForm";

export const metadata = buildMetadata({
  path: "/contact",
  title: "Contact & Editorial Office",
  description:
    "Get in touch with the Mythos Lane editorial and licensing team in Sydney, Australia.",
});

export default function ContactPage() {
  return (
    <div className="w-full max-w-xl mx-auto px-4 py-10 text-[var(--foreground)]">
      <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight mb-2">
        Contact Editorial
      </h1>
      <p className="text-xs text-[var(--muted-text)] mb-6">
        Have a story pitch, reader feedback, copyright notice, or syndication
        inquiry? We&apos;d love to hear from you.
      </p>

      <div className="space-y-4 mb-8">
        <div className="p-4 rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] flex items-start gap-3">
          <Mail className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs font-bold uppercase text-[var(--foreground)]">
              Editorial Submissions &amp; Support
            </h3>
            <a
              href="mailto:editor@mythoslane.com"
              className="text-xs text-[var(--muted-text)] hover:text-[var(--foreground)] mt-0.5 block"
            >
              editor@mythoslane.com
            </a>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] flex items-start gap-3">
          <MapPin className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs font-bold uppercase text-[var(--foreground)]">
              Sydney Bureau
            </h3>
            <p className="text-xs text-[var(--muted-text)] mt-0.5">
              Level 14, 175 Pitt Street, Sydney NSW 2000, Australia
            </p>
          </div>
        </div>
      </div>

      <ContactForm />
    </div>
  );
}
