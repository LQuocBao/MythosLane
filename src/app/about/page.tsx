import Link from "next/link";
import { buildMetadata } from "@/services/seo";
import { BookOpen, Feather, ShieldCheck } from "lucide-react";

export const metadata = buildMetadata({
  path: "/about",
  title: "About Mythos Lane",
  description:
    "Learn about Mythos Lane — our editorial mission, storytelling standards, and dedication to heartwarming dramas and Australian fiction.",
});

export default function AboutPage() {
  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-10 text-[var(--foreground)]">
      <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight mb-3">
        About Mythos Lane
      </h1>
      <p className="text-xs text-[var(--muted-text)] mb-8">
        Independent Digital Storytelling &amp; Literary Drama • Sydney, NSW, Australia
      </p>

      <div className="space-y-6 text-sm text-[var(--muted-text)] leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-600" />
            Our Mission
          </h2>
          <p>
            <strong className="text-[var(--foreground)]">Mythos Lane</strong> is an
            independent online reading platform dedicated to heartfelt human stories,
            family dramas, emotional turning points, and Outback-inspired fiction.
            We believe great storytelling connects people across generations and
            offers a quiet, thoughtful escape from the noise of everyday life.
          </p>
          <p>
            Every story published on Mythos Lane is carefully formatted for
            comfortable long-form reading across mobile and desktop devices,
            complete with customizable typography and built-in audio narration.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <Feather className="w-4 h-4 text-amber-600" />
            Editorial Standards
          </h2>
          <p>
            Our editorial team curates and publishes serialized fiction and
            standalone short stories focused on resilience, family bonds, justice,
            and personal growth. All works published on our platform are reviewed
            for readability, narrative coherence, and adherence to community
            guidelines.
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-[var(--foreground)]">Reader-First Experience:</strong>{" "}
              Clean layouts with adjustable font sizes, serif/sans-serif themes,
              and distraction-free reading.
            </li>
            <li>
              <strong className="text-[var(--foreground)]">Respectful Community:</strong>{" "}
              Moderated comments and transparent content reporting so readers of
              all backgrounds feel welcome.
            </li>
            <li>
              <strong className="text-[var(--foreground)]">Creative Fiction:</strong>{" "}
              Stories are works of creative fiction and dramatized narrative
              intended solely for entertainment and reflection.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-600" />
            Transparency &amp; Privacy
          </h2>
          <p>
            Mythos Lane is free to read. To support our writers, hosting, and
            editorial operations, we may display contextual advertisements from
            trusted partners such as Google AdSense. We respect reader privacy in
            accordance with the Australian Privacy Principles (APPs). You can
            review our full{" "}
            <Link
              href="/privacy"
              className="text-amber-700 dark:text-amber-400 font-semibold hover:underline"
            >
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link
              href="/terms"
              className="text-amber-700 dark:text-amber-400 font-semibold hover:underline"
            >
              Terms of Service
            </Link>{" "}
            at any time.
          </p>
        </section>
      </div>
    </div>
  );
}
