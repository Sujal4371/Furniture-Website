import { useState } from 'react';
import { Link, useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Eye, EyeOff } from 'lucide-react';
import api from '../services/api';
import { loginUser, registerUser } from '../redux/slices/authSlice';
import { syncGuestCartToServer } from '../redux/slices/cartSlice';
import { fetchWishlist } from '../redux/slices/wishlistSlice';
import { addToast } from '../redux/slices/uiSlice';

export function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loading, error } = useSelector((s) => s.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const redirect = searchParams.get('redirect') || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser({ email, password }));
    if (loginUser.fulfilled.match(res)) {
      await dispatch(syncGuestCartToServer());
      await dispatch(fetchWishlist());
      dispatch(addToast({ type: 'success', message: `Welcome back, ${res.payload.user.name}` }));
      navigate(res.payload.user.role === 'admin' && redirect === '/' ? '/admin' : redirect);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 space-y-6 shadow-sm">
        <div>
          <h1 className="font-display text-3xl font-bold">Sign In</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Access your saved rooms, wishlist, and orders.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-200 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold mb-1">Email</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
            />
          </div>

          <div>
            <label htmlFor="login-pwd" className="block text-xs font-semibold mb-1">Password</label>
            <div className="relative">
              <input
                id="login-pwd"
                type={showPwd ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
              />
              <button
                type="button"
                aria-pressed={showPwd}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                onClick={() => setShowPwd((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="text-right">
            <Link to="/forgot-password" className="text-xs text-[var(--accent-wood)] hover:underline">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white text-sm font-semibold disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-xs text-center text-[var(--text-secondary)]">
          New to SMF Furnitures?{' '}
          <Link to="/register" className="text-[var(--accent-wood)] font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}

export function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((s) => s.auth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(registerUser({ name, email, phone, password }));
    if (registerUser.fulfilled.match(res)) {
      await dispatch(syncGuestCartToServer());
      dispatch(addToast({ type: 'success', message: 'Account created!' }));
      navigate('/');
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 space-y-6 shadow-sm">
        <div>
          <h1 className="font-display text-3xl font-bold">Create Account</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">Join SMF Furnitures Atelier.</p>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-200 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              id="reg-name"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
            />
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold mb-1">Email</label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
            />
          </div>
          <div>
            <label htmlFor="reg-phone" className="block text-xs font-semibold mb-1">Phone</label>
            <input
              id="reg-phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
            />
          </div>
          <div>
            <label htmlFor="reg-pwd" className="block text-xs font-semibold mb-1">Password (min 8 characters)</label>
            <input
              id="reg-pwd"
              type="password"
              minLength={8}
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[var(--accent-wood)] text-white text-sm font-semibold disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-center text-[var(--text-secondary)]">
          Already have an account?{' '}
          <Link to="/login" className="text-[var(--accent-wood)] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { data } = await api.post('/auth/forgot-password', { email });
    setMessage(data.message);
    if (data.devResetToken) setDevToken(data.devResetToken);
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 space-y-5">
        <h1 className="font-display text-3xl font-bold">Reset Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-xs font-semibold mb-1">Account Email</label>
            <input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
            />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-[var(--accent-wood)] text-white text-sm font-semibold">
            Send Reset Link
          </button>
        </form>
        {message && <p className="text-xs text-emerald-700 dark:text-emerald-400">{message}</p>}
        {devToken && (
          <Link to={`/reset-password/${devToken}`} className="block text-xs underline text-[var(--accent-wood)]">
            Dev Mode: Open Reset Form &rarr;
          </Link>
        )}
      </div>
    </main>
  );
}

export function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      dispatch(addToast({ type: 'success', message: 'Password updated. Please sign in.' }));
      navigate('/login');
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 space-y-5">
        <h1 className="font-display text-3xl font-bold">Set New Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="rp-pwd" className="block text-xs font-semibold mb-1">New Password</label>
            <input
              id="rp-pwd"
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
            />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-[var(--accent-wood)] text-white text-sm font-semibold">
            Save New Password
          </button>
        </form>
      </div>
    </main>
  );
}
