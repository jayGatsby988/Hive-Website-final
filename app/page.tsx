'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Check, MapPin, Shield, Clock, Users, Calendar, FileText, KeyRound } from 'lucide-react';
import Reveal from '@/components/marketing/Reveal';
import ProductMock from '@/components/marketing/ProductMock';
import { HiveMark } from '@/components/layout/Sidebar';
import { useAuth } from '@/contexts/AuthContext';

const marquee = ['Events', 'GPS check-in', 'Verified hours', 'Organizations', 'Join codes', 'Roles', 'Audit log', 'Calendar'];

const steps = [
  {
    n: '01',
    title: 'Create your organization',
    body: 'A chapter, a club, a nonprofit. Set it up in a minute and get a join code to share.',
  },
  {
    n: '02',
    title: 'Volunteers join with the code',
    body: 'No invitations to chase. Members enter the code, pick their roles and see every upcoming event.',
  },
  {
    n: '03',
    title: 'Hours log themselves',
    body: 'Check in at the event, check out when it ends. Hours are recorded, verified and ready to export.',
  },
];

const features = [
  {
    icon: MapPin,
    title: 'Check-in that proves presence',
    body: 'Volunteers check in from the event itself. GPS confirms they were there, admins can check anyone in or out, and every action is recorded.',
    span: 'lg:col-span-2',
    demo: 'checkin',
  },
  {
    icon: Clock,
    title: 'Hours you can stand behind',
    body: 'Every hour ties back to a person, an event and a timestamp. Approve, adjust, export.',
    demo: 'hours',
  },
  {
    icon: KeyRound,
    title: 'Join codes, not spreadsheets',
    body: 'One short code brings a whole chapter in. Members land in the right organization with the right role.',
    demo: 'code',
  },
  {
    icon: Shield,
    title: 'Roles that fit how clubs run',
    body: 'Admins, moderators who can run events but not members, custom roles like Treasurer or Shift lead, and events restricted to the roles they are for.',
    span: 'lg:col-span-2',
    demo: 'roles',
  },
  {
    icon: FileText,
    title: 'An audit log for the adviser',
    body: 'Who changed what, when. Searchable, filterable, exportable.',
    demo: 'audit',
  },
  {
    icon: Calendar,
    title: 'One calendar across organizations',
    body: 'Volunteer with three clubs and see one schedule. Register from the calendar.',
    demo: 'calendar',
  },
];

const team = [
  { name: 'Darshan Rengarajan', initials: 'DR', role: 'Founder' },
  { name: 'Trishank Methukula', initials: 'TM', role: 'Co-founder' },
  { name: 'Aavi Singh', initials: 'AS', role: 'Co-founder' },
];

function Demo({ kind }: { kind: string }) {
  if (kind === 'checkin')
    return (
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {['Maya C.', 'Jordan E.', 'Priya N.'].map((n) => (
          <span key={n} className="inline-flex items-center gap-1.5 rounded-full bg-white border border-line px-3 py-1.5 text-xs font-medium">
            <Check className="w-3 h-3 text-honey-ink" /> {n} · in
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink text-paper px-3 py-1.5 text-xs font-medium">
          <MapPin className="w-3 h-3 text-honey" /> within 120 m
        </span>
      </div>
    );
  if (kind === 'hours')
    return (
      <div className="mt-6 space-y-2">
        {[
          ['Food bank shift', '3.0h'],
          ['Riverside clean-up', '4.0h'],
          ['Tutoring', '1.5h'],
        ].map(([a, b]) => (
          <div key={a} className="flex items-center justify-between text-sm border-b border-line pb-2">
            <span className="text-ink-soft">{a}</span>
            <span className="display text-lg tnum">{b}</span>
          </div>
        ))}
      </div>
    );
  if (kind === 'code')
    return (
      <div className="mt-6 inline-flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3">
        <span className="label-mono">Join code</span>
        <span className="font-mono text-xl tracking-[0.3em] text-ink">H7K2PQ</span>
      </div>
    );
  if (kind === 'roles')
    return (
      <div className="mt-6 flex flex-wrap gap-2">
        {['Admin', 'Moderator', 'Treasurer', 'Shift lead', 'Member'].map((r, i) => (
          <span
            key={r}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${i === 0 ? 'bg-ink text-paper' : i === 1 ? 'bg-honey text-ink' : 'bg-white border border-line text-ink-soft'}`}
          >
            {r}
          </span>
        ))}
      </div>
    );
  if (kind === 'audit')
    return (
      <ul className="mt-6 space-y-1.5 font-mono text-2xs text-ink-mute">
        <li>09:14 · event.started · Riverside clean-up</li>
        <li>09:31 · checkin.admin · Sam O. by J. Alvarez</li>
        <li>12:02 · hours.approved · 18 records</li>
      </ul>
    );
  return (
    <div className="mt-6 grid grid-cols-7 gap-1">
      {Array.from({ length: 14 }).map((_, i) => (
        <span key={i} className={`h-7 rounded-md text-2xs inline-flex items-center justify-center ${[3, 9, 12].includes(i) ? 'bg-honey text-ink font-semibold' : 'bg-white border border-line text-ink-mute'}`}>
          {i + 1}
        </span>
      ))}
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const reduce = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 600], [0, reduce ? 0 : -60]);
  const mockY = useTransform(scrollY, [0, 600], [0, reduce ? 0 : 40]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const appHref = user ? '/dashboard' : '/signup';

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Nav */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 border-b ${
          scrolled ? 'bg-paper/85 backdrop-blur-md border-line' : 'bg-transparent border-transparent'
        }`}
      >
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="HIVE home">
            <HiveMark className="w-6 h-6" />
            <span className="display text-xl tracking-tight">HIVE</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-ink-soft">
            <a href="#product" className="hover:text-ink transition-colors">Product</a>
            <a href="#how" className="hover:text-ink transition-colors">How it works</a>
            <a href="#organizations" className="hover:text-ink transition-colors">For organizations</a>
            <a href="#team" className="hover:text-ink transition-colors">Team</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link href="/dashboard" className="h-10 px-5 rounded-full bg-ink text-paper text-sm font-semibold inline-flex items-center gap-2 hover:bg-ink-soft transition-colors">
                Open HIVE <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden sm:inline-flex h-10 px-4 rounded-full text-sm font-semibold text-ink hover:bg-paper-2 transition-colors items-center">
                  Sign in
                </Link>
                <Link href="/signup" className="h-10 px-5 rounded-full bg-honey text-ink text-sm font-semibold inline-flex items-center gap-2 hover:bg-honey-deep transition-colors">
                  Get started <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative pt-32 sm:pt-40 lg:pt-44 pb-20 lg:pb-28 overflow-hidden">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            <motion.div style={{ y: heroY }} className="lg:col-span-7 relative z-10">
              <motion.p
                className="label-mono mb-6"
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                Volunteer management &nbsp;·&nbsp; Partner of Key Club
              </motion.p>
              <h1 className="display text-[2.9rem] leading-[0.95] sm:text-7xl lg:text-[6.2rem] xl:text-[7rem] text-balance">
                <motion.span
                  className="block"
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1], delay: 0.05 }}
                >
                  Every hour
                </motion.span>
                <motion.span
                  className="block"
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1], delay: 0.15 }}
                >
                  of good,
                </motion.span>
                <motion.span
                  className="block display-italic text-honey-ink"
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1], delay: 0.25 }}
                >
                  counted.
                </motion.span>
              </h1>
              <motion.p
                className="mt-8 max-w-xl text-lg sm:text-xl text-ink-soft leading-relaxed"
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.4 }}
              >
                HIVE is where organizations run volunteering: events with GPS check-in, hours that verify themselves, roles that match how clubs actually work, and an audit log your adviser will love.
              </motion.p>
              <motion.div
                className="mt-10 flex flex-col sm:flex-row gap-3"
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.5 }}
              >
                <Link href={appHref} className="h-13 px-7 rounded-full bg-ink text-paper text-base font-semibold inline-flex items-center justify-center gap-2 hover:bg-ink-soft transition-colors">
                  {user ? 'Open your dashboard' : 'Start for free'} <ArrowRight className="w-4 h-4" />
                </Link>
                <a href="#product" className="h-13 px-7 rounded-full border border-line-strong text-base font-semibold inline-flex items-center justify-center gap-2 hover:border-ink hover:bg-white transition-colors">
                  See how it works
                </a>
              </motion.div>
              <motion.dl
                className="mt-12 grid grid-cols-3 gap-6 max-w-md border-t border-line pt-6"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.7 }}
              >
                {[
                  ['400+', 'volunteers'],
                  ['Key Club', 'partner'],
                  ['GPS', 'check-in'],
                ].map(([v, l]) => (
                  <div key={l}>
                    <dt className="display text-2xl sm:text-3xl">{v}</dt>
                    <dd className="label-mono mt-1">{l}</dd>
                  </div>
                ))}
              </motion.dl>
            </motion.div>
            <motion.div style={{ y: mockY }} className="lg:col-span-5 relative pb-8">
              <ProductMock />
            </motion.div>
          </div>
        </section>

        {/* Marquee */}
        <div className="border-y border-line py-4 overflow-hidden" aria-hidden>
          <div className="flex w-max animate-marquee">
            {[0, 1].map((k) => (
              <div key={k} className="flex items-center shrink-0">
                {marquee.map((m) => (
                  <span key={m + k} className="flex items-center">
                    <span className="display text-2xl sm:text-3xl px-6 whitespace-nowrap">{m}</span>
                    <span className="hex w-3 h-3 bg-honey" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* How it works */}
        <section id="how" className="py-24 lg:py-32 scroll-mt-20">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8">
            <Reveal className="grid lg:grid-cols-12 gap-8 mb-16">
              <p className="label-mono lg:col-span-3">01 / How it works</p>
              <h2 className="display text-4xl sm:text-5xl lg:text-6xl lg:col-span-9 text-balance">
                Three steps from a group chat to a chapter that runs itself.
              </h2>
            </Reveal>
            <div className="grid md:grid-cols-3 border-t border-line">
              {steps.map((s, i) => (
                <Reveal key={s.n} delay={i * 0.1} className="py-10 md:pr-10 md:border-r border-line last:border-r-0 border-b md:border-b-0">
                  <p className="display text-6xl lg:text-7xl text-paper-3 leading-none">{s.n}</p>
                  <h3 className="display text-2xl mt-6">{s.title}</h3>
                  <p className="mt-3 text-ink-soft leading-relaxed">{s.body}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="product" className="py-24 lg:py-32 bg-paper-2 border-y border-line scroll-mt-20">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8">
            <Reveal className="grid lg:grid-cols-12 gap-8 mb-16">
              <p className="label-mono lg:col-span-3">02 / The product</p>
              <div className="lg:col-span-9">
                <h2 className="display text-4xl sm:text-5xl lg:text-6xl text-balance">Built around the moment a volunteer shows up.</h2>
                <p className="mt-6 max-w-2xl text-lg text-ink-soft">Not a CRM with a volunteer tab. Everything in HIVE exists to make an event easy to run and an hour easy to prove.</p>
              </div>
            </Reveal>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {features.map((f, i) => (
                <Reveal key={f.title} delay={(i % 3) * 0.08} className={`${f.span || ''}`}>
                  <article className="surface h-full p-7 sm:p-8 flex flex-col hover:border-ink/30 transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="w-10 h-10 rounded-full bg-paper-2 inline-flex items-center justify-center">
                        <f.icon className="w-5 h-5" />
                      </span>
                      <span className="label-mono">0{i + 1}</span>
                    </div>
                    <h3 className="display text-2xl sm:text-[1.7rem] mt-8 text-balance">{f.title}</h3>
                    <p className="mt-3 text-ink-soft leading-relaxed">{f.body}</p>
                    <div className="mt-auto">
                      <Demo kind={f.demo} />
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Proof */}
        <section id="organizations" className="py-24 lg:py-32 scroll-mt-20">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-10">
            <Reveal className="lg:col-span-3">
              <p className="label-mono">03 / Who uses it</p>
            </Reveal>
            <div className="lg:col-span-9">
              <Reveal>
                <h2 className="display text-4xl sm:text-5xl lg:text-6xl text-balance">
                  Built with Key Club chapters, for every club with hours to keep.
                </h2>
              </Reveal>
              <div className="mt-14 grid sm:grid-cols-3 gap-px bg-line border border-line rounded-2xl overflow-hidden">
                {[
                  { v: '400+', l: 'volunteers on HIVE' },
                  { v: 'Key Club', l: 'official partner' },
                  { v: '1 code', l: 'to onboard a chapter' },
                ].map((s, i) => (
                  <Reveal key={s.l} delay={i * 0.08} className="bg-paper p-8">
                    <p className="display text-4xl sm:text-5xl">{s.v}</p>
                    <p className="label-mono mt-3">{s.l}</p>
                  </Reveal>
                ))}
              </div>
              <Reveal className="mt-10 grid sm:grid-cols-2 gap-4">
                <div className="surface p-7">
                  <Users className="w-5 h-5 mb-6" />
                  <h3 className="display text-2xl">For volunteers</h3>
                  <p className="mt-3 text-ink-soft">One account, every organization you give time to. Your hours follow you.</p>
                  <Link href="/signup" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold border-b border-ink/30 hover:border-ink pb-0.5">
                    Create a volunteer account <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="surface p-7 bg-ink text-paper border-ink">
                  <Shield className="w-5 h-5 mb-6 text-honey" />
                  <h3 className="display text-2xl">For organizations</h3>
                  <p className="mt-3 text-paper/70">Set up your chapter, share the code, run your first event this week.</p>
                  <Link href="/signup" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-honey border-b border-honey/40 hover:border-honey pb-0.5">
                    Set up an organization <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Team */}
        <section id="team" className="py-24 lg:py-32 border-t border-line scroll-mt-20">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-10">
            <Reveal className="lg:col-span-3">
              <p className="label-mono">04 / The team</p>
            </Reveal>
            <div className="lg:col-span-9">
              <Reveal>
                <h2 className="display text-4xl sm:text-5xl lg:text-6xl text-balance">
                  Built by volunteers who got tired of the spreadsheet.
                </h2>
              </Reveal>
              <ul className="mt-12 border-t border-line">
                {team.map((person, i) => (
                  <Reveal key={person.name} delay={i * 0.06}>
                    <li className="group grid grid-cols-[2.5rem_1fr_auto] sm:grid-cols-[4rem_1fr_auto] items-center gap-4 py-5 border-b border-line">
                      <span className="label-mono">0{i + 1}</span>
                      <span className="flex items-center gap-4 min-w-0">
                        <span className="w-10 h-10 rounded-full bg-paper-2 group-hover:bg-honey transition-colors inline-flex items-center justify-center text-xs font-bold shrink-0">
                          {person.initials}
                        </span>
                        <span className="display text-2xl sm:text-3xl truncate">{person.name}</span>
                      </span>
                      <span className="label-mono hidden sm:inline">{person.role}</span>
                    </li>
                  </Reveal>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-ink text-paper">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 py-28 lg:py-40">
            <Reveal>
              <p className="label-mono !text-paper/50 mb-8">Ready when you are</p>
              <h2 className="display text-[3rem] leading-[0.95] sm:text-7xl lg:text-[7.5rem] text-balance">
                Run your next event <span className="display-italic text-honey">on HIVE.</span>
              </h2>
            </Reveal>
            <Reveal delay={0.1} className="mt-12 flex flex-col sm:flex-row gap-3">
              <Link href={appHref} className="h-13 px-8 rounded-full bg-honey text-ink text-base font-semibold inline-flex items-center justify-center gap-2 hover:bg-honey-deep transition-colors">
                {user ? 'Open your dashboard' : 'Create a free account'} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/login" className="h-13 px-8 rounded-full border border-paper/25 text-base font-semibold inline-flex items-center justify-center hover:bg-paper/10 transition-colors">
                Sign in
              </Link>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 py-14 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="flex items-center gap-2.5">
              <HiveMark className="w-6 h-6" />
              <span className="display text-xl tracking-tight">HIVE</span>
            </Link>
            <p className="mt-4 max-w-sm text-ink-soft">Volunteer management for organizations that want their hours to mean something.</p>
          </div>
          <div className="md:col-span-2">
            <p className="label-mono mb-4">Product</p>
            <ul className="space-y-2 text-sm text-ink-soft">
              <li><a href="#product" className="hover:text-ink">Features</a></li>
              <li><a href="#how" className="hover:text-ink">How it works</a></li>
              <li><a href="#team" className="hover:text-ink">Team</a></li>
              <li><Link href="/signup" className="hover:text-ink">Get started</Link></li>
            </ul>
          </div>
          <div className="md:col-span-2">
            <p className="label-mono mb-4">Account</p>
            <ul className="space-y-2 text-sm text-ink-soft">
              <li><Link href="/login" className="hover:text-ink">Sign in</Link></li>
              <li><Link href="/signup" className="hover:text-ink">Create account</Link></li>
              <li><Link href="/forgot-password" className="hover:text-ink">Reset password</Link></li>
            </ul>
          </div>
          <div className="md:col-span-3">
            <p className="label-mono mb-4">Legal</p>
            <ul className="space-y-2 text-sm text-ink-soft">
              <li><Link href="/terms" className="hover:text-ink">Terms of service</Link></li>
              <li><Link href="/privacy" className="hover:text-ink">Privacy policy</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row justify-between gap-2 label-mono">
            <span>© {new Date().getFullYear()} HIVE</span>
            <span>hive-app.org</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
