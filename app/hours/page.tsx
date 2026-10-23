import { redirect } from 'next/navigation';

// This page used to call an external API that was never deployed. Everything lives inside an organization now.
export default function Page() {
  redirect('/volunteer-hours');
}
