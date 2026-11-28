import Link from "next/link";
import { buildMetadata } from "@/services/seo";

export const metadata = buildMetadata({
  path: "/privacy",
  title: "Privacy Policy",
  description:
    "Privacy policy for Mythos Lane complying with the Australian Privacy Principles (APPs), Privacy Act 1988, and Google AdSense advertising disclosures.",
});

export default function PrivacyPage() {
  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-10 text-[var(--foreground)]">
      <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight mb-3">
        Privacy Policy
      </h1>
      <p className="text-xs text-[var(--muted-text)] mb-8">
        Last updated: November 2026 • Compliant with Privacy Act 1988 (Cth) &amp;
        Google Publisher Policies
      </p>

      <div className="space-y-5 text-sm text-[var(--muted-text)] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            1. Australian Privacy Principles (APPs)
          </h2>
          <p>
            Mythos Lane (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;)
            is committed to respecting your privacy and safeguarding your personal
            information in accordance with the 13 Australian Privacy Principles
            under the Privacy Act 1988 (Cth). This Privacy Policy explains how we
            collect, use, and protect information when you visit{" "}
            <strong className="text-[var(--foreground)]">
              https://www.mythoslane.com
            </strong>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            2. Information We Collect
          </h2>
          <p>
            You can browse and read stories on Mythos Lane without creating an
            account. We may collect limited information in the following ways:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-[var(--foreground)]">
                Log &amp; Usage Data:
              </strong>{" "}
              Standard technical information such as browser type, device type,
              referring URL, pages visited, and approximate region to maintain
              site performance and improve content quality.
            </li>
            <li>
              <strong className="text-[var(--foreground)]">
                Local Preferences:
              </strong>{" "}
              Your reading settings (font size, bookmarks, likes, and optional
              guest display name) are stored locally in your browser.
            </li>
            <li>
              <strong className="text-[var(--foreground)]">
                Voluntary Communications:
              </strong>{" "}
              Information you voluntarily provide when submitting a comment,
              content report, or message via our Contact page.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            3. Google AdSense &amp; Third-Party Advertising Cookies
          </h2>
          <p>
            We use <strong className="text-[var(--foreground)]">Google AdSense</strong>{" "}
            and other third-party advertising partners to display advertisements
            on Mythos Lane. Third-party vendors, including Google, use cookies to
            serve ads based on a user&apos;s prior visits to our website or other
            websites on the internet.
          </p>
          <p>
            Google&apos;s use of advertising cookies enables it and its partners
            to serve ads to our readers based on their visit to Mythos Lane
            and/or other sites on the internet.
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              You may opt out of personalized advertising by visiting{" "}
              <a
                href="https://www.google.com/settings/ads"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-700 dark:text-amber-400 font-semibold hover:underline"
              >
                Google Ads Settings
              </a>
              .
            </li>
            <li>
              You can also opt out of third-party vendors&apos; use of cookies for
              personalized advertising by visiting{" "}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-700 dark:text-amber-400 font-semibold hover:underline"
              >
                www.aboutads.info
              </a>
              .
            </li>
            <li>
              To learn more about how Google uses data when you use our site,
              please review{" "}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-700 dark:text-amber-400 font-semibold hover:underline"
              >
                How Google uses information from sites or apps that use our
                services
              </a>
              .
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            4. Analytics &amp; Cookie Management
          </h2>
          <p>
            We use Google Analytics to understand aggregate reading trends and
            improve our library. You can disable or clear cookies at any time
            through your browser settings. Please note that disabling cookies may
            affect certain reader preferences such as saved bookmarks.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            5. Third-Party Links &amp; Children&apos;s Privacy
          </h2>
          <p>
            Our website may contain links to external websites that are not
            operated by us. We have no control over and assume no responsibility
            for the content or privacy practices of any third-party sites. Mythos
            Lane is intended for a general audience and does not knowingly collect
            personally identifiable information from children under the age of 13.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            6. Your Rights &amp; Contact Our Privacy Officer
          </h2>
          <p>
            You have the right to request access to or deletion of any personal
            information you have submitted to us. If you have any questions about
            this Privacy Policy or our data practices, please contact our Privacy
            Officer at{" "}
            <a
              href="mailto:privacy@mythoslane.com"
              className="text-[var(--foreground)] font-semibold hover:underline"
            >
              privacy@mythoslane.com
            </a>{" "}
            or reach us via our{" "}
            <Link
              href="/contact"
              className="text-amber-700 dark:text-amber-400 font-semibold hover:underline"
            >
              Contact page
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
