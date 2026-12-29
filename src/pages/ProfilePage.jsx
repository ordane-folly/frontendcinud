import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  FileWarning,
  KeyRound,
  LayoutGrid,
  Loader2,
  Lock,
  Mail,
  Save,
  User,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { getAdminNavItems } from '../utils/adminNav';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [currentEmail, setCurrentEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirmation, setNewPasswordConfirmation] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showNewPasswordConfirm, setShowNewPasswordConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const isAdmin = user?.role === 'admin';

  const navItems = isAdmin
    ? getAdminNavItems()
    : [
        {
          label: 'Pointage & Planning',
          icon: LayoutGrid,
          onClick: () => navigate('/formateur/dashboard'),
        },
        {
          label: 'Mes présences',
          icon: CalendarDays,
          onClick: () => navigate('/formateur/dashboard'),
        },
        {
          label: 'Corrections',
          icon: FileWarning,
          onClick: () => navigate('/formateur/dashboard'),
        },
      ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!newEmail.trim() && !newPassword) {
      setFeedback({
        type: 'error',
        message:
          'Veuillez renseigner un nouvel e-mail et/ou un nouveau mot de passe.',
      });
      return;
    }

    if (newPassword && newPassword !== newPasswordConfirmation) {
      setFeedback({
        type: 'error',
        message: 'La confirmation du nouveau mot de passe ne correspond pas.',
      });
      return;
    }

    setSaving(true);
    try {
      const data = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          current_email: currentEmail.trim(),
          current_password: currentPassword,
          new_email: newEmail.trim() || null,
          new_password: newPassword || null,
          new_password_confirmation: newPassword ? newPasswordConfirmation : null,
        }),
      });

      if (data?.user) {
        setUser(data.user);
      }
      setCurrentEmail('');
      setCurrentPassword('');
      setNewEmail('');
      setNewPassword('');
      setNewPasswordConfirmation('');
      setFeedback({
        type: 'success',
        message: data.message || 'Vos identifiants ont été mis à jour.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de modifier vos identifiants.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      panelTitle={isAdmin ? 'ADMIN PANEL' : 'ESPACE FORMATEUR'}
      navItems={navItems}
      pageTitle="Mon Profil"
    >
      {feedback.message && (
        <div
          role="alert"
          className={`mx-auto mb-6 flex max-w-2xl items-start gap-2.5 rounded-xl border px-4 py-3.5 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-[#15803D]'
              : 'border-red-200 bg-red-50 text-[#B91C1C]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {user?.name || 'Mon compte'}
            </h2>
            <p className="text-xs text-slate-500">
              Modification sécurisée de vos identifiants
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" className="mt-6 space-y-6">
          {/* ÉTAPE 1 : ANCIENS IDENTIFIANTS OBLIGATOIRES */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <KeyRound className="h-4 w-4 text-indigo-600" />
              1. Confirmez vos anciens identifiants
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="current-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Ancien e-mail
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="current-email"
                    name="cinud_current_email"
                    type="email"
                    required
                    autoComplete="off"
                    value={currentEmail}
                    onChange={(e) => setCurrentEmail(e.target.value)}
                    placeholder="ancien@exemple.com"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="current-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Ancien mot de passe
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="current-password"
                    name="cinud_current_password"
                    type={showCurrentPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ÉTAPE 2 : NOUVEAUX IDENTIFIANTS */}
          <div className="space-y-4">
            <p className="text-sm font-bold text-slate-900">
              2. Nouveaux identifiants (modifiez l’un, l’autre ou les deux)
            </p>

            <div>
              <label
                htmlFor="new-email"
                className="block text-xs font-semibold text-slate-700"
              >
                Nouvel e-mail (optionnel)
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="new-email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="nouveau@exemple.com"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="new-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nouveau mot de passe (optionnel, min. 8 car.)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="new-password"
                    name="cinud_new_password"
                    type={showNewPassword ? 'text' : 'password'}
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-password-confirm"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Confirmer le nouveau mot de passe
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="new-password-confirm"
                    name="cinud_new_password_confirm"
                    type={showNewPasswordConfirm ? 'text' : 'password'}
                    minLength={8}
                    autoComplete="new-password"
                    value={newPasswordConfirmation}
                    onChange={(e) => setNewPasswordConfirmation(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPasswordConfirm((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPasswordConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Mise à jour...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Enregistrer les nouveaux identifiants
              </>
            )}
          </button>
        </form>
      </section>
    </DashboardLayout>
  );
}
