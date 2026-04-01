import { useEffect, useState } from 'react';
import { login, register } from '../api/drivebox';
import Alert from '../components/ui/Alert';
import { buttonStyles, surfaceStyles } from '../styles';

type AuthMode = 'login' | 'register';

type AuthPageProps = {
  onAuthSuccess: () => void;
  initialError?: string | null;
};

type FieldErrors = {
  email?: string;
  password?: string;
};

type AuthAlert = {
  title: string;
  message: string;
  details?: string;
};

function getRawErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return '';
}

function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  const atIndex = trimmed.indexOf('@');
  const dotIndex = trimmed.lastIndexOf('.');

  return atIndex > 0 && dotIndex > atIndex + 1 && dotIndex < trimmed.length - 1;
}

function validateFields(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};

  if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }

  const trimmedPassword = password.trim();
  if (!trimmedPassword) {
    errors.password = 'Password is required.';
  } else if (trimmedPassword.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
}

function normalizeAuthError(error: unknown, source: 'session' | 'submit'): AuthAlert {
  const rawMessage = getRawErrorMessage(error).trim();
  const lower = rawMessage.toLowerCase();

  if (lower.includes('invalid credentials')) {
    return {
      title: 'Sign-in failed',
      message: 'Invalid email or password.',
    };
  }

  if (source === 'session') {
    return {
      title: 'Session check failed',
      message: 'Something went wrong. Please try again.',
      details: rawMessage || undefined,
    };
  }

  return {
    title: 'Unable to continue',
    message: 'Something went wrong. Please try again.',
    details: rawMessage || undefined,
  };
}

export default function AuthPage({ onAuthSuccess, initialError = null }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [authError, setAuthError] = useState<AuthAlert | null>(
    initialError
      ? normalizeAuthError(
          {
            message: initialError,
          },
          'session',
        )
      : null,
  );

  useEffect(() => {
    if (!initialError) {
      setAuthError(null);
      return;
    }

    setAuthError(
      normalizeAuthError(
        {
          message: initialError,
        },
        'session',
      ),
    );
  }, [initialError]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError(null);

    const validationErrors = validateFields(email, password);
    setFieldErrors(validationErrors);

    if (validationErrors.email || validationErrors.password) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password);
        await login(email.trim(), password);
      }

      onAuthSuccess();
    } catch (submitError) {
      setAuthError(normalizeAuthError(submitError, 'submit'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <section className={`w-full max-w-md ${surfaceStyles.authCard}`}>
        <div className="pointer-events-none absolute -top-16 -right-16 h-36 w-36 rounded-full bg-indigo-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-32 w-32 rounded-full bg-sky-300/20 blur-3xl" />

        <div className="relative mb-6">
          <div className="mb-4 inline-flex items-center gap-3">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-lg shadow-indigo-500/30">
              <span className="h-4 w-4 rounded bg-white/95" />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-sky-300 ring-2 ring-white/90" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-slate-800">Drivebox</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-800">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in to access your files, or create an account in seconds.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100/85 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setFieldErrors({});
              setAuthError(null);
            }}
            disabled={isSubmitting}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
              mode === 'login'
                ? 'bg-white text-slate-800 shadow-sm shadow-slate-300/40 ring-1 ring-slate-200'
                : 'text-slate-600 hover:bg-white/60 hover:text-slate-800'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-70`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setFieldErrors({});
              setAuthError(null);
            }}
            disabled={isSubmitting}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
              mode === 'register'
                ? 'bg-white text-slate-800 shadow-sm shadow-slate-300/40 ring-1 ring-slate-200'
                : 'text-slate-600 hover:bg-white/60 hover:text-slate-800'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-70`}
          >
            Register
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          {authError ? (
            <Alert
              title={authError.title}
              message={authError.message}
              details={authError.details}
            />
          ) : null}

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setAuthError(null);
                setFieldErrors((previous) => ({
                  ...previous,
                  email: undefined,
                }));
              }}
              disabled={isSubmitting}
              placeholder="you@example.com"
              className={`w-full rounded-xl border bg-white/95 px-3.5 py-2.5 text-sm text-slate-800 shadow-sm shadow-slate-200/60 outline-none transition-all duration-200 placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100/80 ${
                fieldErrors.email
                  ? 'border-red-300 focus:border-red-400 focus:ring-4 focus:ring-red-100'
                  : 'border-slate-300/90 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100'
              }`}
            />
            {fieldErrors.email ? <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p> : null}
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setAuthError(null);
                setFieldErrors((previous) => ({
                  ...previous,
                  password: undefined,
                }));
              }}
              disabled={isSubmitting}
              placeholder="••••••••"
              className={`w-full rounded-xl border bg-white/95 px-3.5 py-2.5 text-sm text-slate-800 shadow-sm shadow-slate-200/60 outline-none transition-all duration-200 placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100/80 ${
                fieldErrors.password
                  ? 'border-red-300 focus:border-red-400 focus:ring-4 focus:ring-red-100'
                  : 'border-slate-300/90 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100'
              }`}
            />
            {fieldErrors.password ? (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
            ) : null}
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full ${buttonStyles.primaryMd}`}
          >
            {isSubmitting ? (mode === 'login' ? 'Logging in...' : 'Creating account...') : mode === 'login' ? 'Login' : 'Create Account'}
          </button>

          <p className="text-center text-xs text-slate-500">
            Your session is secured with httpOnly cookies for safer authentication.
          </p>
        </form>
      </section>
    </main>
  );
}
