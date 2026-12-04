import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';
import { useAuth } from '../../contexts/AuthContext';
import { api, getErrorMessage } from '../../services/api';
import { INDIAN_DISTRICTS } from '../../types';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['worker', 'client']),
  preferredLanguage: z.enum(['en', 'bn', 'hi']),
  district: z.string().min(2, 'District is required'),
  state: z.string().min(2, 'State is required'),
  organizationName: z.string().optional(),
});

export function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setError(null);
    try {
      const user = await login(values.email, values.password);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'client') navigate('/client/dashboard');
      else navigate('/worker/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed.'));
    }
  };

  const fillDemo = (email: string, pw: string) => {
    setValue('email', email);
    setValue('password', pw);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-md px-4 py-12">
        <div className="bharat-card p-7">
          <h1 className="text-2xl font-extrabold text-[#17211C]">{t('auth.loginTitle')}</h1>
          <p className="mt-1 text-xs text-[#4A5A52]">Access your worker, client, or admin dashboard.</p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold">{t('auth.email')}</label>
              <input
                type="email"
                {...register('email')}
                className="w-full rounded-xl border border-[#E7D7B9] px-3.5 py-2.5 text-sm focus:border-[#EA580C] focus:outline-none"
              />
              {errors.email && <p className="mt-1 text-xs text-red-700">{errors.email.message}</p>}
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold">{t('auth.password')}</label>
                <Link to="/forgot-password" className="text-xs font-semibold text-[#EA580C] hover:underline">
                  {t('auth.forgotPassword')}
                </Link>
              </div>
              <input
                type="password"
                {...register('password')}
                className="w-full rounded-xl border border-[#E7D7B9] px-3.5 py-2.5 text-sm focus:border-[#EA580C] focus:outline-none"
              />
              {errors.password && <p className="mt-1 text-xs text-red-700">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-[#EA580C] py-3 text-sm font-extrabold text-white hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? 'Signing in...' : t('auth.submitLogin')}
            </button>
          </form>

          {/* Seeded Demo Quick Fill */}
          <div className="mt-6 rounded-xl border border-[#EFE7D6] bg-[#F9F5EB] p-3.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
              Quick Fill Seeded Accounts (Dev/Demo)
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('arjun.worker@bharatskillgrid.in', 'Worker@1234')}
                className="rounded-lg border border-[#E7D7B9] bg-white px-2 py-1.5 text-[11px] font-bold hover:border-[#EA580C] cursor-pointer"
              >
                Worker
              </button>
              <button
                type="button"
                onClick={() => fillDemo('saurav.client@bharatskillgrid.in', 'Client@1234')}
                className="rounded-lg border border-[#E7D7B9] bg-white px-2 py-1.5 text-[11px] font-bold hover:border-[#047857] cursor-pointer"
              >
                Client
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@bharatskillgrid.in', 'Admin@1234')}
                className="rounded-lg border border-[#E7D7B9] bg-white px-2 py-1.5 text-[11px] font-bold hover:border-[#17211C] cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[#4A5A52]">
            New to BharatSkill-Grid?{' '}
            <Link to="/register" className="font-bold text-[#EA580C] hover:underline">
              {t('nav.signUp')}
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function RegisterPage() {
  const { t } = useTranslation();
  const { register: registerUser } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const defaultRole = searchParams.get('role') === 'client' ? 'client' : 'worker';

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: defaultRole,
      preferredLanguage: 'en',
      district: 'Bankura',
      state: 'West Bengal',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    setError(null);
    try {
      const user = await registerUser(values);
      navigate(user.role === 'client' ? '/client/dashboard' : '/worker/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-lg px-4 py-10">
        <div className="bharat-card p-7">
          <h1 className="text-2xl font-extrabold text-[#17211C]">{t('auth.registerTitle')}</h1>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold">{t('auth.roleLabel')}</label>
              <div className="grid grid-cols-2 gap-3">
                {(['worker', 'client'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setValue('role', r)}
                    className={`rounded-xl border py-2.5 text-xs font-bold cursor-pointer ${
                      selectedRole === r
                        ? r === 'worker'
                          ? 'border-[#EA580C] bg-[#EA580C] text-white'
                          : 'border-[#047857] bg-[#047857] text-white'
                        : 'border-[#E7D7B9] bg-white text-[#17211C]'
                    }`}
                  >
                    {r === 'worker' ? t('roleSwitch.worker') : t('roleSwitch.client')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold">{t('auth.fullName')}</label>
                <input
                  type="text"
                  {...register('name')}
                  className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
                />
                {errors.name && <p className="mt-1 text-xs text-red-700">{errors.name.message}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">{t('auth.phone')}</label>
                <input
                  type="text"
                  {...register('phone')}
                  placeholder="+91-98..."
                  className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold">{t('auth.email')}</label>
              <input
                type="email"
                {...register('email')}
                className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
              />
              {errors.email && <p className="mt-1 text-xs text-red-700">{errors.email.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold">{t('auth.password')}</label>
              <input
                type="password"
                {...register('password')}
                className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
              />
              {errors.password && <p className="mt-1 text-xs text-red-700">{errors.password.message}</p>}
            </div>

            {selectedRole === 'client' && (
              <div>
                <label className="mb-1 block text-xs font-bold">Organization / Business Name</label>
                <input
                  type="text"
                  {...register('organizationName')}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
                />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold">{t('auth.districtLabel')}</label>
                <select
                  {...register('district')}
                  onChange={(e) => {
                    const match = INDIAN_DISTRICTS.find((d) => d.district === e.target.value);
                    setValue('district', e.target.value);
                    if (match) setValue('state', match.state);
                  }}
                  className="w-full rounded-xl border border-[#E7D7B9] bg-white px-2.5 py-2 text-xs"
                >
                  {INDIAN_DISTRICTS.map((d) => (
                    <option key={d.district} value={d.district}>
                      {d.district}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">{t('auth.stateLabel')}</label>
                <input
                  type="text"
                  {...register('state')}
                  className="w-full rounded-xl border border-[#E7D7B9] px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Language</label>
                <select
                  {...register('preferredLanguage')}
                  className="w-full rounded-xl border border-[#E7D7B9] bg-white px-2.5 py-2 text-xs"
                >
                  <option value="en">English</option>
                  <option value="bn">বাংলা</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-[#EA580C] py-3 text-sm font-extrabold text-white hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? 'Creating account...' : t('auth.submitRegister')}
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<{ msg: string; demoToken?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setResult({
        msg: res.data.message,
        demoToken: res.data.data?.demoResetToken,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-md px-4 py-12">
        <div className="bharat-card p-7">
          <h1 className="text-2xl font-extrabold text-[#17211C]">Forgot Password</h1>
          <p className="mt-1 text-xs text-[#4A5A52]">Enter your registered email to request a reset token.</p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.in"
              className="w-full rounded-xl border border-[#E7D7B9] px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#EA580C] py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              {loading ? 'Sending...' : 'Request Reset Link'}
            </button>
          </form>

          {result && (
            <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
              <p className="font-semibold">{result.msg}</p>
              {result.demoToken && (
                <div className="mt-2">
                  <p className="font-bold">Demo Mode Reset Token:</p>
                  <code className="block break-all rounded bg-white p-1.5 text-[11px]">{result.demoToken}</code>
                  <Link
                    to={`/reset-password?token=${result.demoToken}`}
                    className="mt-2 inline-block font-bold text-[#EA580C] underline"
                  >
                    Proceed to Reset Password →
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      const res = await api.post('/auth/reset-password', { token, newPassword });
      setMsg(res.data.message);
    } catch (error) {
      setErr(getErrorMessage(error, 'Failed to reset password.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-md px-4 py-12">
        <div className="bharat-card p-7">
          <h1 className="text-2xl font-extrabold text-[#17211C]">Reset Password</h1>
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Reset Token"
              className="w-full rounded-xl border border-[#E7D7B9] px-3.5 py-2.5 text-xs"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password (min 8 chars)"
              className="w-full rounded-xl border border-[#E7D7B9] px-3.5 py-2.5 text-sm"
            />
            <button type="submit" className="w-full rounded-xl bg-[#047857] py-2.5 text-sm font-bold text-white cursor-pointer">
              Update Password
            </button>
          </form>
          {msg && (
            <p className="mt-4 text-xs font-bold text-[#047857]">
              {msg} <Link to="/login" className="underline">Login now</Link>
            </p>
          )}
          {err && <p className="mt-4 text-xs font-bold text-red-700">{err}</p>}
        </div>
      </main>
      <Footer />
    </div>
  );
}
