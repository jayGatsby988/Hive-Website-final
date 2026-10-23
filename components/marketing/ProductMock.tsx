'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Check, MapPin, Clock, Users } from 'lucide-react';

const people = [
  { name: 'Maya Chen', time: '9:02', status: 'in' },
  { name: 'Jordan Ellis', time: '9:04', status: 'in' },
  { name: 'Priya Natarajan', time: '9:11', status: 'in' },
  { name: 'Sam Okafor', time: '—', status: 'out' },
];

/**
 * A believable slice of the product, built from the same tokens as the app.
 * No screenshots, nothing fake-looking: a live event with check-ins.
 */
export default function ProductMock() {
  const reduce = useReducedMotion();
  return (
    <div className="relative w-full max-w-[560px] mx-auto lg:mx-0 lg:ml-auto">
      <motion.div
        className="surface shadow-hive-lift overflow-hidden"
        initial={reduce ? false : { opacity: 0, y: 24, rotate: -1 }}
        animate={{ opacity: 1, y: 0, rotate: -1 }}
        transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1], delay: 0.2 }}
      >
        <div className="flex">
          <div className="hidden sm:flex w-12 flex-col items-center gap-3 py-4 bg-paper-2 border-r border-line">
            <span className="hex w-5 h-5 bg-honey" />
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`w-6 h-6 rounded-md ${i === 1 ? 'bg-ink' : 'bg-paper-3'}`} />
            ))}
          </div>
          <div className="flex-1 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="label-mono mb-1">Key Club · Saturday</p>
                <h3 className="display text-2xl">Riverside clean-up</h3>
                <p className="mt-1 text-xs text-ink-mute flex items-center gap-1.5">
                  <MapPin className="w-3 h-3" /> Riverside Park, north entrance
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-honey text-ink text-2xs font-semibold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-ink animate-pulsate" /> Live
              </span>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              {[
                { l: 'Checked in', v: '18/24', i: Users },
                { l: 'Hours today', v: '36.5', i: Clock },
                { l: 'Verified', v: '100%', i: Check },
              ].map((s) => (
                <div key={s.l} className="rounded-xl border border-line p-3">
                  <p className="label-mono !text-[9px] mb-1.5">{s.l}</p>
                  <p className="display text-xl tnum">{s.v}</p>
                </div>
              ))}
            </div>

            <ul className="mt-5 divide-y divide-line border-t border-line">
              {people.map((p, i) => (
                <motion.li
                  key={p.name}
                  className="flex items-center gap-3 py-2.5"
                  initial={reduce ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.8 + i * 0.12, duration: 0.5 }}
                >
                  <span className="w-7 h-7 rounded-full bg-paper-3 text-ink text-2xs font-bold inline-flex items-center justify-center">
                    {p.name.split(' ').map((n) => n[0]).join('')}
                  </span>
                  <span className="flex-1 text-sm font-medium">{p.name}</span>
                  <span className="text-xs text-ink-mute tnum">{p.time}</span>
                  {p.status === 'in' ? (
                    <span className="inline-flex items-center gap-1 text-2xs font-semibold text-honey-ink">
                      <Check className="w-3 h-3" /> In
                    </span>
                  ) : (
                    <span className="text-2xs text-ink-mute">Expected</span>
                  )}
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </motion.div>

      <motion.div
        className="absolute -bottom-6 -left-2 sm:-left-8 surface shadow-hive-lift p-4 w-[220px]"
        initial={reduce ? false : { opacity: 0, y: 24, rotate: 2 }}
        animate={{ opacity: 1, y: 0, rotate: 2 }}
        transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1], delay: 0.6 }}
      >
        <p className="label-mono mb-2">Hours verified</p>
        <div className="flex items-end justify-between">
          <p className="display text-3xl tnum">4.0h</p>
          <span className="w-8 h-8 rounded-full bg-ink text-honey inline-flex items-center justify-center">
            <Check className="w-4 h-4" />
          </span>
        </div>
        <p className="mt-2 text-2xs text-ink-mute">Logged by GPS check-in · approved by the event lead</p>
      </motion.div>
    </div>
  );
}
