import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export default function ActivateAccountPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { activateAccount } = useAuth();

  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  const [checking, setChecking] = useState(true);
  const [validInfo, setValidInfo] = useState(null);
  const [verifyError, setVerifyError] = useState('');

  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirmation, setShowPasswordConfirmation] =
    useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let active = true;

    async function verifyToken() {
      if (!token || !email) {
        if (active) {
          setVerifyError("Lien d'activation incomplet ou invalide.");
          setChecking(false);
        }
        return;
      }

      try {
        const params = new URLSearchParams({ token, email });
        const data = await apiRequest(`/auth/activation/verify?${params.toString()}`);
        if (active) {
          setValidInfo(data.user);
        }
      } catch (err) {
        if (active) {
          setVerifyError(
            err.message || "Ce lien d'activation est invalide ou a expiré.",
          );
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    verifyToken();
    return () => {
      active = false;
    };
  }, [token, email]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (password.length < 8) {
      setSubmitError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    if (password !== passwordConfirmation) {
      setSubmitError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setSubmitting(true);
    try {
      await activateAccount({
        email,
        token,
        password,
        passwordConfirmation,
      });
      navigate('/formateur/dashboard', { replace: true });
    } catch (err) {
      setSubmitError(err.message || "Impossible d'activer le compte.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <img
              src="/images/fondimage.png"
              alt="Logo CINUD"
              className="h-14 w-auto object-contain"
            />
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              Activation du compte Formateur
            </h1>
          </div>

          {checking ? (
            <div className="mt-8 flex flex-col items-center gap-3 py-6">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
              <p className="text-sm text-slate-600">
                Vérification de votre lien d’activation...
              </p>
            </div>
          ) : verifyError ? (
            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{verifyError}</span>
              </div>
              <p className="text-center text-xs text-slate-500">
                Demandez à l’administrateur de vous renvoyer un nouveau lien
                d’invitation.
              </p>
              <Link
                to="/login"
                className="block w-full rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Aller à la page de connexion
              </Link>
            </div>
          ) : (
            <>
              {validInfo?.email && (
                <p className="mt-3 text-center text-sm font-medium text-slate-500">
                  {validInfo.email}
                </p>
              )}

              <p className="mt-4 text-sm text-slate-600">
                Choisissez votre mot de passe pour finaliser la création de
                votre compte.
              </p>

              {submitError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Nouveau mot de passe (min. 8 caractères)
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-11 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="passwordConfirmation"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Confirmer le mot de passe
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="passwordConfirmation"
                      type={showPasswordConfirmation ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={passwordConfirmation}
                      onChange={(e) => setPasswordConfirmation(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-11 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPasswordConfirmation((prev) => !prev)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPasswordConfirmation ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting
                    ? 'Activation en cours...'
                    : 'Activer mon compte et me connecter'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
