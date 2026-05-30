'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../lib/auth-context';
import { Rocket } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: 'dev@platform.io', password: 'dev123' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await login(form.email, form.password); router.push('/dashboard'); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-500 rounded-2xl mb-4">
            <Rocket size={28} className="text-gray-900" />
          </div>
          <h1 className="text-2xl font-bold text-white">DeployHub</h1>
          <p className="text-gray-500 text-sm mt-1">Full Stack Deployment Platform</p>
        </div>
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="bg-red-900/40 border border-red-700 text-red-400 text-sm rounded-lg px-4 py-3">{error}</div>}
            <div><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required /></div>
            <div><label className="label">Password</label><input type="password" className="input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required /></div>
            <button type="submit" disabled={loading} className="w-full btn btn-primary justify-center py-2.5">
              {loading ? 'Signing in...' : 'Sign in →'}
            </button>
          </form>
          <div className="mt-4 p-3 bg-gray-800 rounded-lg">
            <p className="text-xs text-gray-500">Demo: dev@platform.io / dev123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
