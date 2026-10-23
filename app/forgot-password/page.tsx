'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';
import HiveButton from '@/components/common/HiveButton';
import HiveInput from '@/components/common/HiveInput';
import { supabase } from '@/lib/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/settings/?reset=1`,
      });
      if (error) {
        setError(error.message);
        return;
      }
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={sent ? 'Check your inbox' : 'Reset your password'}
      subtitle={
        sent
          ? `If an account exists for ${email}, a reset link is on its way. It expires in an hour.`
          : 'Enter the email you signed up with and we will send you a link to choose a new password.'
      }
      footer={
        <p>
          Remembered it?{' '}
          <Link href="/login" className="font-semibold text-ink border-b border-ink/30 hover:border-ink">
            Back to sign in
          </Link>
        </p>
      }
    >
      {!sent && (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <HiveInput label="Email" type="email" autoComplete="email" placeholder="you@school.org" value={email} onChange={(e) => setEmail(e.target.value)} required />
          {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3">{error}</p>}
          <HiveButton type="submit" variant="secondary" size="lg" className="w-full" loading={loading}>
            Send reset link <ArrowRight className="w-4 h-4" />
          </HiveButton>
        </form>
      )}
    </AuthShell>
  );
}
