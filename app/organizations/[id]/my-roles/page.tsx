'use client';

import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import RoleSelector from '@/components/organizations/RoleSelector';
import { useOrganization } from '@/contexts/OrganizationContext';

export default function MyRolesPage() {
  const params = useParams();
  const orgId = params?.id as string;
  const { selectedOrg } = useOrganization();

  const reasons = [
    { t: 'Relevant events', d: 'Some events are open only to certain roles; pick yours to see them.' },
    { t: 'A clearer picture for organizers', d: 'They can see which skills the community already has.' },
    { t: 'Change any time', d: 'Roles are not permanent. Add or remove them whenever your situation changes.' },
  ];

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <p className="label-mono">{selectedOrg?.name || 'Organization'}</p>
        <h2 className="display text-4xl sm:text-5xl mt-2">Your roles</h2>
        <p className="mt-3 text-ink-soft max-w-xl">
          Choose the roles that describe how you take part in this organization. Organizers use them to show you the right
          events and opportunities.
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-12 gap-6 lg:gap-8">
        <motion.div
          className="lg:col-span-8"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
        >
          <RoleSelector organizationId={orgId} />
        </motion.div>

        <motion.aside
          className="lg:col-span-4 surface p-6 shadow-hive-card h-fit"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
        >
          <p className="label-mono">Why roles</p>
          <dl className="mt-4 space-y-4 text-sm">
            {reasons.map((r) => (
              <div key={r.t} className="flex gap-3">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-honey shrink-0" aria-hidden />
                <div>
                  <dt className="font-semibold text-ink">{r.t}</dt>
                  <dd className="text-ink-soft">{r.d}</dd>
                </div>
              </div>
            ))}
          </dl>
        </motion.aside>
      </div>
    </div>
  );
}
