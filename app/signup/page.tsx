'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, User, Building2 } from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';
import HiveButton from '@/components/common/HiveButton';
import HiveInput from '@/components/common/HiveInput';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

export default function SignupPage() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) return setError('Please tell us your name.');
    if (password.length < 8) return setError('Your password needs at least 8 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    if (!agreed) return setError('Please accept the terms and privacy policy to continue.');

    setIsLoading(true);
    try {
      const { error, needsEmailConfirmation } = (await signUp(email.trim(), password, name.trim(), role)) as any;
      if (error) {
        const msg: string = error.message || '';
        if (/already|duplicate/i.test(msg)) {
          setError('An account with this email already exists. Sign in instead.');
        } else {
          setError(msg || 'Could not create your account.');
        }
        return;
      }
      if (needsEmailConfirmation) {
        setNeedsConfirmation(true);
        return;
      }
      router.push(role === 'admin' ? '/organizations/create' : '/organizations');
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (needsConfirmation) {
    return (
      <AuthShell title="Check your inbox" subtitle={`We sent a confirmation link to ${email}. Open it to finish creating your account.`}>
        <Link href="/login" className="inline-flex items-center gap-2 font-semibold border-b border-ink/30 hover:border-ink pb-0.5">
          Back to sign in <ArrowRight className="w-4 h-4" />
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Free for volunteers and organizations."
      statement={
        <>
          Set up your chapter. Share one code. <span className="display-italic text-honey">Run your first event this week.</span>
        </>
      }
      footer={
        <p>
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-ink border-b border-ink/30 hover:border-ink">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <p className="label-mono mb-2">I am joining as</p>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-paper-2 border border-line">
            {[
              { v: 'user' as const, l: 'A volunteer', i: User },
              { v: 'admin' as const, l: 'An organization', i: Building2 },
            ].map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => setRole(o.v)}
                className={cn(
                  'h-11 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors',
                  role === o.v ? 'bg-ink text-paper shadow-hive-card' : 'text-ink-soft hover:text-ink'
                )}
                aria-pressed={role === o.v}
              >
                <o.i className="w-4 h-4" /> {o.l}
              </button>
            ))}
          </div>
        </div>

        <HiveInput label="Full name" autoComplete="name" placeholder="Jordan Ellis" value={name} onChange={(e) => setName(e.target.value)} required />
        <HiveInput label="Email" type="email" autoComplete="email" placeholder="you@school.org" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <div className="grid sm:grid-cols-2 gap-4">
          <HiveInput label="Password" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <HiveInput label="Confirm" type="password" autoComplete="new-password" placeholder="Same again" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>

        <label className="flex items-start gap-3 text-sm text-ink-soft cursor-pointer">
          <input type="checkbox" className="mt-0.5 w-4 h-4 accent-ink" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>
            I agree to the{' '}
            <Link href="/terms" className="text-ink border-b border-ink/30 hover:border-ink">Terms of service</Link> and{' '}
            <Link href="/privacy" className="text-ink border-b border-ink/30 hover:border-ink">Privacy policy</Link>.
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3">
            {error}{' '}
            {/already exists/.test(error) && (
              <Link href="/login" className="font-semibold underline">Go to sign in</Link>
            )}
          </p>
        )}

        <HiveButton type="submit" variant="secondary" size="lg" className="w-full" loading={isLoading}>
          Create account <ArrowRight className="w-4 h-4" />
        </HiveButton>
      </form>
    </AuthShell>
  );
}
