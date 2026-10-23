import Link from 'next/link';
import { ReactNode } from 'react';
import { HiveMark } from '@/components/layout/Sidebar';

interface LegalPageProps {
  title: string;
  updated: string;
  intro: string;
  sections: { heading: string; body: ReactNode }[];
}

export default function LegalPage({ title, updated, intro, sections }: LegalPageProps) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <HiveMark className="w-6 h-6" />
            <span className="display text-xl tracking-tight">HIVE</span>
          </Link>
          <Link href="/login" className="text-sm font-semibold hover:underline">Sign in</Link>
        </div>
      </header>
      <main className="max-w-[1400px] mx-auto px-5 sm:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4">
          <p className="label-mono">Legal · Updated {updated}</p>
          <h1 className="display text-5xl lg:text-6xl mt-4">{title}</h1>
          <p className="mt-6 text-ink-soft">{intro}</p>
          <nav className="mt-10 hidden lg:block">
            <ul className="space-y-2 text-sm">
              {sections.map((s, i) => (
                <li key={s.heading}>
                  <a href={`#s${i + 1}`} className="text-ink-soft hover:text-ink">
                    <span className="font-mono text-2xs mr-2 text-ink-mute">0{i + 1}</span>
                    {s.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <article className="lg:col-span-7 lg:col-start-6 space-y-12">
          {sections.map((s, i) => (
            <section key={s.heading} id={`s${i + 1}`} className="scroll-mt-24 border-t border-line pt-8">
              <p className="label-mono mb-3">0{i + 1}</p>
              <h2 className="display text-2xl sm:text-3xl">{s.heading}</h2>
              <div className="mt-4 text-ink-soft leading-relaxed space-y-3">{s.body}</div>
            </section>
          ))}
        </article>
      </main>
      <footer className="border-t border-line">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 py-5 flex justify-between label-mono">
          <span>© {new Date().getFullYear()} HIVE</span>
          <span className="space-x-4">
            <Link href="/terms" className="hover:text-ink">Terms</Link>
            <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
