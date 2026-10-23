import type { Metadata } from 'next';
import LegalPage from '@/components/marketing/LegalPage';

export const metadata: Metadata = { title: 'Privacy policy' };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="October 2026"
      intro="We collect what is needed to run volunteering and nothing more. We do not sell your data, and we do not run ads."
      sections={[
        {
          heading: 'What we collect',
          body: (
            <>
              <p><strong className="text-ink">Account details</strong> — your name, email address and password (stored hashed), plus an optional phone number, job title and bio if you add them.</p>
              <p><strong className="text-ink">Volunteering records</strong> — the organizations you belong to, your roles, events you sign up for, check-in and check-out times, and the hours logged or approved for you.</p>
              <p><strong className="text-ink">Location at check-in</strong> — when you check in to an event, we record your coordinates at that moment to confirm you were at the event. We do not track your location at any other time.</p>
              <p><strong className="text-ink">Audit entries</strong> — administrative actions inside an organization (for example approving hours) are recorded with who did them and when.</p>
            </>
          ),
        },
        {
          heading: 'How we use it',
          body: (
            <p>To run the service: showing you your events and hours, letting administrators manage their organizations, verifying attendance, and sending account emails such as password resets. We do not use your data for advertising.</p>
          ),
        },
        {
          heading: 'Who can see it',
          body: (
            <>
              <p>Administrators and moderators of an organization you belong to can see your name, email, roles, event sign-ups, check-ins and hours within that organization. Other members can see your name and roles.</p>
              <p>We do not share your data with third parties except the infrastructure providers that host the service (our database and authentication run on Supabase; the website is served by Vercel).</p>
            </>
          ),
        },
        {
          heading: 'Where it lives and how long',
          body: (
            <p>Data is stored in the United States. We keep it for as long as your account or your organization&apos;s records exist. When you ask us to delete your account we remove your personal details; organizations may keep anonymised hour totals.</p>
          ),
        },
        {
          heading: 'Your choices',
          body: (
            <p>You can edit your profile and change your password in Settings, leave an organization at any time, and ask us to export or delete your data by emailing hello@hive-app.org.</p>
          ),
        },
        {
          heading: 'Cookies',
          body: (
            <p>HIVE uses only the cookies and local storage needed to keep you signed in and remember interface preferences. There are no tracking or advertising cookies.</p>
          ),
        },
        {
          heading: 'Contact',
          body: <p>Privacy questions: hello@hive-app.org.</p>,
        },
      ]}
    />
  );
}
