import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { apiRequest } from '../services/api';
import { getAdminNavItems } from '../utils/adminNav';

const STATUS_BADGES = {
  pending: {
    label: 'En attente d’activation',
    className: 'bg-[#E8F0FA] text-[#0369A1] border border-[#0369A1]/25',
  },
  active: {
    label: 'Actif',
    className: 'bg-emerald-50 text-[#15803D] border border-emerald-200',
  },
  disabled: {
    label: 'Désactivé',
    className: 'bg-slate-100 text-[#4B5563] border border-slate-200',
  },
};

export default function AdminFormateursPage() {
  const [formateurs, setFormateurs] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState(0);
  const [loadingData, setLoadingData] = useState(true);

  // Add / Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState(null);
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [sendInvitation, setSendInvitation] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingStep, setSavingStep] = useState(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [overviewData, formateursData] = await Promise.all([
        apiRequest('/admin/overview'),
        apiRequest('/admin/formateurs'),
      ]);

      setPendingCorrections(overviewData?.stats?.corrections_en_attente ?? 0);
      setFormateurs(formateursData?.formateurs || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Erreur lors du chargement des formateurs.',
      });
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setFeedback({ type: '', message: '' });
    setEditingTrainer(null);
    setLastName('');
    setFirstName('');
    setEmail('');
    setSpecialty('');
    setSendInvitation(true);
    setShowModal(true);
  };

  const openEditModal = (trainer) => {
    setFeedback({ type: '', message: '' });
    setEditingTrainer(trainer);
    setLastName(trainer.last_name || '');
    setFirstName(trainer.first_name || '');
    setEmail(trainer.email || '');
    setSpecialty(trainer.specialty || '');
    setShowModal(true);
  };

  const handleSaveTrainer = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });
    setSaving(true);
    setSavingStep('saving');

    try {
      if (editingTrainer) {
        const data = await apiRequest(`/admin/formateurs/${editingTrainer.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            last_name: lastName.trim(),
            first_name: firstName.trim(),
            email: email.trim(),
            specialty: specialty.trim(),
          }),
        });
        setFeedback({
          type: 'success',
          message: data.message || 'Informations mises à jour.',
        });
        setShowModal(false);
        await loadData();
      } else {
        const createdData = await apiRequest('/admin/formateurs', {
          method: 'POST',
          body: JSON.stringify({
            last_name: lastName.trim(),
            first_name: firstName.trim(),
            email: email.trim(),
            specialty: specialty.trim(),
            send_invitation: false,
          }),
        });

        const createdId = createdData?.formateur?.id;

        if (sendInvitation && createdId) {
          setSavingStep('saved_sending');
          try {
            await apiRequest(`/admin/formateurs/${createdId}/resend-invitation`, {
              method: 'POST',
            });
            setSavingStep('done');
            await new Promise((resolve) => setTimeout(resolve, 750));
            setFeedback({
              type: 'success',
              message: "Formateur enregistré et e-mail d'activation envoyé.",
            });
          } catch (mailErr) {
            await loadData();
            setShowModal(false);
            setFeedback({
              type: 'error',
              message:
                mailErr.message ||
                "Formateur enregistré, mais l'envoi de l'e-mail d'activation a échoué.",
            });
            return;
          }
        } else {
          setSavingStep('done_no_mail');
          await new Promise((resolve) => setTimeout(resolve, 550));
          setFeedback({
            type: 'success',
            message: createdData.message || 'Formateur créé.',
          });
        }

        setShowModal(false);
        await loadData();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible d’enregistrer le formateur.',
      });
    } finally {
      setSaving(false);
      setSavingStep(null);
    }
  };

  const handleDeleteTrainer = async (id) => {
    setFeedback({ type: '', message: '' });
    setActionLoadingId(id);

    try {
      const data = await apiRequest(`/admin/formateurs/${id}`, {
        method: 'DELETE',
      });
      setConfirmDeleteId(null);
      setFeedback({
        type: 'success',
        message: data.message || 'Formateur supprimé.',
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de supprimer le formateur.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleResendInvitation = async (id) => {
    setFeedback({ type: '', message: '' });
    setActionLoadingId(id);

    try {
      const data = await apiRequest(
        `/admin/formateurs/${id}/resend-invitation`,
        { method: 'POST' },
      );
      setFeedback({
        type: 'success',
        message: data.message || 'Invitation renvoyée.',
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || "Impossible de renvoyer l'invitation.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleStatus = async (id) => {
    setFeedback({ type: '', message: '' });
    setActionLoadingId(id);

    try {
      const data = await apiRequest(`/admin/formateurs/${id}/toggle-status`, {
        method: 'PATCH',
      });
      setFeedback({
        type: 'success',
        message: data.message || 'Statut mis à jour.',
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de modifier le statut.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredFormateurs = formateurs.filter((f) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (f.name || '').toLowerCase().includes(q) ||
      (f.first_name || '').toLowerCase().includes(q) ||
      (f.last_name || '').toLowerCase().includes(q) ||
      (f.specialty || '').toLowerCase().includes(q) ||
      f.email.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout
      panelTitle="ADMIN PANEL"
      navItems={getAdminNavItems(pendingCorrections)}
      pageTitle="Formateurs"
      headerAction={
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Ajouter un formateur
        </button>
      }
    >
      {feedback.message && (
        <div
          role="alert"
          className={`mb-6 flex items-start gap-2.5 rounded-xl border px-4 py-3.5 text-sm font-medium ${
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

      {/* MODAL AJOUT / MODIFICATION FORMATEUR */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1324]/60 px-4 py-6 backdrop-blur-[1px]">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xl sm:p-7">
            {saving && savingStep && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl bg-white/95 p-8 text-center backdrop-blur-sm">
                {savingStep === 'done' || savingStep === 'done_no_mail' ? (
                  <CheckCircle2 className="h-14 w-14 text-[#15803D]" />
                ) : (
                  <Loader2 className="h-14 w-14 animate-spin text-indigo-600" />
                )}

                <p className="mt-5 text-lg font-bold text-[#111827]">
                  {savingStep === 'saving' &&
                    (editingTrainer
                      ? 'Mise à jour en cours...'
                      : 'Enregistrement du formateur...')}
                  {savingStep === 'saved_sending' &&
                    "Envoi de l'e-mail d'activation..."}
                  {savingStep === 'done' && "E-mail d'activation envoyé !"}
                  {savingStep === 'done_no_mail' && 'Formateur enregistré !'}
                </p>

                {!editingTrainer && (
                  <div className="mt-5 w-full max-w-xs space-y-2.5 text-left text-sm">
                    <div className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5">
                      {savingStep === 'saving' ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                      )}
                      <span className="font-semibold text-[#111827]">
                        Formateur enregistré
                      </span>
                    </div>

                    {sendInvitation && (
                      <div className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2.5">
                        {savingStep === 'done' ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                        ) : savingStep === 'saved_sending' ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600" />
                        ) : (
                          <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span
                          className={`font-semibold ${
                            savingStep === 'saving'
                              ? 'text-slate-400'
                              : 'text-[#111827]'
                          }`}
                        >
                          E-mail d’activation envoyé
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  {editingTrainer ? (
                    <Pencil className="h-5 w-5" />
                  ) : (
                    <UserPlus className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#111827]">
                    {editingTrainer
                      ? 'Modifier le formateur'
                      : 'Ajouter un formateur'}
                  </h2>
                  <p className="text-sm text-[#4B5563]">
                    {editingTrainer
                      ? 'Mettez à jour les informations du formateur.'
                      : 'Renseignez les informations du formateur.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1.5 text-[#4B5563] hover:bg-slate-100 hover:text-[#111827] disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTrainer} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="formateur-last-name"
                    className="block text-sm font-semibold text-[#111827]"
                  >
                    Nom
                  </label>
                  <input
                    id="formateur-last-name"
                    type="text"
                    required
                    minLength={2}
                    disabled={saving}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Ex. KPABE"
                    className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-base text-[#111827] placeholder:text-slate-400 focus:border-[#043B7E] focus:outline-none focus:ring-2 focus:ring-[#043B7E]/20 disabled:bg-slate-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="formateur-first-name"
                    className="block text-sm font-semibold text-[#111827]"
                  >
                    Prénom
                  </label>
                  <input
                    id="formateur-first-name"
                    type="text"
                    required
                    minLength={2}
                    disabled={saving}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Ex. Pierre"
                    className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-base text-[#111827] placeholder:text-slate-400 focus:border-[#043B7E] focus:outline-none focus:ring-2 focus:ring-[#043B7E]/20 disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="formateur-email"
                  className="block text-sm font-semibold text-[#111827]"
                >
                  Adresse e-mail
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
                  <input
                    id="formateur-email"
                    type="email"
                    required
                    disabled={saving}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="formateur@gmail.com"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-4 text-base text-[#111827] placeholder:text-slate-400 focus:border-[#043B7E] focus:outline-none focus:ring-2 focus:ring-[#043B7E]/20 disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="formateur-specialty"
                  className="block text-sm font-semibold text-[#111827]"
                >
                  Domaine enseigné
                </label>
                <div className="relative mt-1.5">
                  <BookOpen className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
                  <input
                    id="formateur-specialty"
                    type="text"
                    required
                    minLength={2}
                    disabled={saving}
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="Ex. Développement Web, Journalisme..."
                    className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-4 text-base text-[#111827] placeholder:text-slate-400 focus:border-[#043B7E] focus:outline-none focus:ring-2 focus:ring-[#043B7E]/20 disabled:bg-slate-50"
                  />
                </div>
              </div>

              {!editingTrainer && (
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-4 py-3 text-sm font-medium text-[#111827]">
                  <input
                    type="checkbox"
                    disabled={saving}
                    checked={sendInvitation}
                    onChange={(e) => setSendInvitation(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#043B7E] focus:ring-[#043B7E]"
                  />
                  Envoyer l’e-mail d’activation immédiatement
                </label>
              )}

              <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-80"
                  >
                  {saving ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Enregistrement en cours...
                    </>
                  ) : editingTrainer ? (
                    <>
                      <Pencil className="h-4 w-4" />
                      Enregistrer les modifications
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Ajouter le formateur
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm font-semibold text-[#4B5563] hover:bg-slate-50 disabled:opacity-50"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CARTE TOTAL FORMATEURS */}
      <div className="mb-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#4B5563]">
              Total Formateurs
            </p>
            {loadingData ? (
              <div className="mt-1.5 h-9 w-16 animate-pulse rounded-lg bg-slate-200" />
            ) : (
              <p className="mt-0.5 text-3xl font-extrabold text-[#111827] sm:text-4xl">
                {formateurs.length}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* LISTE DES FORMATEURS */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un formateur..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] py-2.5 pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#4B5563]/70 focus:border-[#043B7E] focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-sm font-medium text-[#4B5563]">
            {filteredFormateurs.length} formateur
            {filteredFormateurs.length > 1 ? 's' : ''}
          </span>
        </div>

        {loadingData ? (
          <>
            <div className="mt-5 space-y-3 lg:hidden">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="animate-pulse rounded-xl border border-[#E2E8F0] bg-[#F7F9FC]/60 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-2">
                      <div className="h-4 w-36 rounded bg-slate-200" />
                      <div className="h-3.5 w-44 rounded bg-slate-100" />
                    </div>
                    <div className="h-6 w-24 rounded bg-slate-200" />
                  </div>
                  <div className="h-4 w-32 rounded bg-slate-200" />
                </div>
              ))}
            </div>
            <div className="mt-6 hidden lg:block">
              <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                  <th className="pb-3.5 pr-4">Formateur</th>
                  <th className="pb-3.5 pr-4">Domaine enseigné</th>
                  <th className="pb-3.5 pr-4">Statut</th>
                  <th className="pb-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]/70">
                {[1, 2, 3, 4].map((row) => (
                  <tr key={row} className="animate-pulse">
                    <td className="py-4 pr-4">
                      <div className="h-4 w-40 rounded-md bg-slate-200" />
                      <div className="mt-2 h-3.5 w-52 rounded-md bg-slate-100" />
                    </td>
                    <td className="py-4 pr-4">
                      <div className="h-4 w-32 rounded-md bg-slate-200" />
                    </td>
                    <td className="py-4 pr-4">
                      <div className="h-7 w-36 rounded-md bg-slate-200" />
                    </td>
                    <td className="py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <div className="h-9 w-9 rounded-lg bg-slate-200" />
                        <div className="h-9 w-9 rounded-lg bg-slate-200" />
                        <div className="h-9 w-9 rounded-lg bg-slate-200" />
                        <div className="h-9 w-9 rounded-lg bg-slate-200" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        ) : filteredFormateurs.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-[#E2E8F0] bg-[#F7F9FC] p-10 text-center">
            <Users className="mx-auto h-9 w-9 text-[#4B5563]" />
            <p className="mt-3 text-base font-semibold text-[#111827]">
              Aucun formateur trouvé
            </p>
            <p className="mt-1 text-sm text-[#4B5563]">
              Cliquez sur « Ajouter un formateur » en haut à droite pour créer
              un formateur.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards (no horizontal scroll) */}
            <div className="mt-5 space-y-3 lg:hidden">
              {filteredFormateurs.map((item) => {
                const badge =
                  STATUS_BADGES[item.status] || STATUS_BADGES.active;
                const isBusy = actionLoadingId === item.id;

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC]/60 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-base font-bold text-[#111827]">
                          {item.last_name || item.first_name
                            ? `${item.last_name || ''} ${item.first_name || ''}`.trim()
                            : item.name}
                        </p>
                        <p className="truncate text-xs text-[#4B5563]">
                          {item.email}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="text-sm font-medium text-[#111827]">
                      <span className="text-xs text-[#4B5563]">Domaine : </span>
                      {item.specialty || '—'}
                    </p>

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E2E8F0] pt-3">
                      {!item.is_activated && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleResendInvitation(item.id)}
                          title={
                            item.invitation_sent_at
                              ? 'Renvoyer l’e-mail d’activation'
                              : 'Envoyer l’e-mail d’activation'
                          }
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : item.invitation_sent_at ? (
                            <RefreshCw className="h-4 w-4" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditModal(item)}
                        title="Modifier les informations"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-50"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleStatus(item.id)}
                        title={
                          item.is_active
                            ? 'Désactiver le compte'
                            : 'Activer le compte'
                        }
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition disabled:opacity-50 ${
                          item.is_active
                            ? 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                            : 'border-emerald-200 bg-emerald-50 text-[#15803D] hover:bg-emerald-100'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Power className="h-4 w-4" />
                        )}
                      </button>
                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteTrainer(item.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                          >
                            {isBusy && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            )}
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4B5563] hover:bg-slate-50"
                          >
                            Non
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(item.id)}
                          title="Supprimer le formateur"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#B91C1C] transition hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="mt-6 hidden max-h-[65vh] overflow-y-auto lg:block">
              <table className="w-full text-left">
                <thead className="sticky top-0 z-10 bg-white">
                <tr className="border-b border-[#E2E8F0] text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                  <th className="pb-3.5 pr-4">Formateur</th>
                  <th className="pb-3.5 pr-4">Domaine enseigné</th>
                  <th className="pb-3.5 pr-4">Statut</th>
                  <th className="pb-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]/70">
                {filteredFormateurs.map((item) => {
                  const badge =
                    STATUS_BADGES[item.status] || STATUS_BADGES.active;
                  const isBusy = actionLoadingId === item.id;

                  return (
                    <tr key={item.id} className="transition hover:bg-[#F7F9FC]">
                      <td className="py-4 pr-4">
                        <p className="text-base font-bold text-[#111827]">
                          {item.last_name || item.first_name
                            ? `${item.last_name || ''} ${item.first_name || ''}`.trim()
                            : item.name}
                        </p>
                        <p className="mt-0.5 text-sm text-[#4B5563]">
                          {item.email}
                        </p>
                      </td>
                      <td className="py-4 pr-4">
                        <span className="text-base font-medium text-[#111827]">
                          {item.specialty || '—'}
                        </span>
                      </td>
                      <td className="py-4 pr-4">
                        <span
                          className={`inline-flex items-center rounded-md px-3 py-1.5 text-sm font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {!item.is_activated && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleResendInvitation(item.id)}
                              title={
                                item.invitation_sent_at
                                  ? 'Renvoyer l’e-mail d’activation'
                                  : 'Envoyer l’e-mail d’activation'
                              }
                              aria-label={
                                item.invitation_sent_at
                                  ? 'Renvoyer l’invitation'
                                  : 'Envoyer l’invitation'
                              }
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : item.invitation_sent_at ? (
                                <RefreshCw className="h-4 w-4" />
                              ) : (
                                <Send className="h-4 w-4" />
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditModal(item)}
                            title="Modifier les informations"
                            aria-label="Modifier"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-50"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleStatus(item.id)}
                            title={
                              item.is_active
                                ? 'Désactiver le compte'
                                : 'Activer le compte'
                            }
                            aria-label={
                              item.is_active ? 'Désactiver' : 'Activer'
                            }
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition disabled:opacity-50 ${
                              item.is_active
                                ? 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                                : 'border-emerald-200 bg-emerald-50 text-[#15803D] hover:bg-emerald-100'
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Power className="h-4 w-4" />
                            )}
                          </button>

                          {confirmDeleteId === item.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteTrainer(item.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                              >
                                {isBusy && (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                )}
                                Confirmer
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4B5563] hover:bg-slate-50"
                              >
                                Non
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(item.id)}
                              title="Supprimer le formateur"
                              aria-label="Supprimer"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#B91C1C] transition hover:bg-red-100 disabled:opacity-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>
    </DashboardLayout>
  );
}
