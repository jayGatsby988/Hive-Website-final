import type { Metadata } from 'next';
import LegalPage from '@/components/marketing/LegalPage';

export const metadata: Metadata = { title: 'Terms of service' };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      updated="October 2026"
      intro="The short version: HIVE helps organizations run volunteering. Use it honestly, keep your account secure, and do not log hours you did not work."
      sections={[
        {
          heading: 'Using HIVE',
          body: (
            <>
              <p>HIVE is a volunteer-management service for organizations such as school clubs, chapters and nonprofits, and for the volunteers who give them time. You may use it only in connection with real volunteering.</p>
              <p>You must be at least 13 years old. If you are under 18, your organization or a parent or guardian should be aware you are using the service.</p>
            </>
          ),
        },
        {
          heading: 'Your account',
          body: (
            <>
              <p>You are responsible for everything that happens under your account. Keep your password private and tell us if you believe someone else has used it.</p>
              <p>Organization administrators are responsible for the members they admit, the roles they assign and the hours they approve.</p>
            </>
          ),
        },
        {
          heading: 'Hours and check-ins',
          body: (
            <>
              <p>Hours recorded in HIVE are a record kept by your organization. Checking in from a location you are not at, or logging hours you did not work, is a breach of these terms and may lead to removal from an organization or from HIVE.</p>
              <p>Organizations decide how hours are verified and approved. HIVE provides the tools; it does not certify hours to third parties.</p>
            </>
          ),
        },
        {
          heading: 'Content and conduct',
          body: (
            <p>Do not upload anything unlawful, abusive or that you do not have the right to share. Do not attempt to access other organizations&apos; data, probe the service for weaknesses or interfere with other users.</p>
          ),
        },
        {
          heading: 'Availability and changes',
          body: (
            <p>HIVE is provided as is, without warranty. We work to keep it available and to keep your data safe, but we cannot promise uninterrupted service. We may change or discontinue features, and will give reasonable notice of changes that matter.</p>
          ),
        },
        {
          heading: 'Ending your use',
          body: (
            <p>You can stop using HIVE at any time by asking an administrator to remove you from an organization or by contacting us to delete your account. We may suspend accounts that break these terms.</p>
          ),
        },
        {
          heading: 'Contact',
          body: <p>Questions about these terms: hello@hive-app.org.</p>,
        },
      ]}
    />
  );
}
