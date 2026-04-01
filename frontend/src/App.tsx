import { useEffect, useState } from 'react';
import { ApiError } from './api/client';
import { me } from './api/drivebox';
import AuthPage from './pages/AuthPage';
import FilesPage from './pages/FilesPage';

function App() {
  const [authState, setAuthState] = useState<'checking' | 'authed' | 'anon'>('checking');
  const [bootError, setBootError] = useState<string | null>(null);

  useEffect(() => {
    const checkSession = async () => {
      try {
        await me();
        setBootError(null);
        setAuthState('authed');
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          setBootError(null);
        } else if (error instanceof Error) {
          setBootError(error.message);
        } else {
          setBootError('Could not verify session.');
        }

        setAuthState('anon');
      }
    };

    void checkSession();
  }, []);

  const handleAuthSuccess = () => {
    setBootError(null);
    setAuthState('authed');
  };

  const handleLogout = () => {
    setBootError(null);
    setAuthState('anon');
  };

  if (authState === 'checking') {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="rounded-2xl border border-white/80 bg-white/90 px-6 py-5 text-center shadow-[0_20px_50px_-30px_rgba(15,23,42,0.45)] backdrop-blur-xl">
          <div className="mx-auto mb-3 h-10 w-10 animate-pulse rounded-full bg-indigo-100 ring-8 ring-indigo-50" />
          <p className="text-sm font-medium text-slate-700">Checking session...</p>
        </div>
      </main>
    );
  }

  if (authState === 'anon') {
    return <AuthPage onAuthSuccess={handleAuthSuccess} initialError={bootError} />;
  }

  return <FilesPage onLogout={handleLogout} />;
}

export default App;
