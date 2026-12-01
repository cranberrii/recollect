'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export function TryItOutButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const supabase = createClient();

  const handleTryItOut = async () => {
    setLoading(true);
    setError('');
    try {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError("Couldn't start a guest session. Try again, or sign in.");
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        onClick={handleTryItOut}
        disabled={loading}
        className="inline-flex items-center h-12 px-7 rounded-xl bg-accent-500 text-surface-950 font-semibold text-[15px] shadow-soft hover:bg-accent-400 hover:shadow-lifted active:translate-y-px transition-[background-color,box-shadow,transform] duration-200 disabled:opacity-60 disabled:cursor-wait focus-visible:focus-ring"
      >
        {loading ? 'Starting your session…' : 'Try it, no account needed'}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
