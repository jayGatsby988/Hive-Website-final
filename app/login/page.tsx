'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';
import HiveButton from '@/components/common/HiveButton';
import HiveInput from '@/components/common/HiveInput';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const { error } = await signIn(email.trim(), password);
      if (error) {
        setError(
          /invalid login credentials/i.test(error.message || '')
            ? 'That email and password do not match. Try again or reset your password.'
            : error.message || 'Could not sign you in.'
        );
        return;
      }
      router.push('/dashboard');
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see your events, hours and organizations."
      footer={
        <p>
          New to HIVE?{' '}
          <Link href="/signup" className="font-semibold text-ink border-b border-ink/30 hover:border-ink">
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <HiveInput
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@school.org"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <div>
          <HiveInput
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <div className="mt-2 text-right">
            <Link href="/forgot-password" className="text-xs text-ink-mute hover:text-ink">
              Forgot your password?
            </Link>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3">
            {error}
          </p>
        )}

        <HiveButton type="submit" variant="secondary" size="lg" className="w-full" loading={isLoading}>
          Sign in <ArrowRight className="w-4 h-4" />
        </HiveButton>
      </form>
    </AuthShell>
  );
}
