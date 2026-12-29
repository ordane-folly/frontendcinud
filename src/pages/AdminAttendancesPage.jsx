import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  Download,
  FileWarning,
  Filter,
  X,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { apiRequest } from '../services/api';
import { getAdminNavItems } from '../utils/adminNav';
import { formatMinutesDuration } from '../utils/format';
import { downloadAttendancePdf } from '../utils/pdfReport';

const STATUS_BADGES = {
  present: {
    label: 'À l’heure',
    className: 'bg-emerald-50 text-[#15803D] ring-emerald-200',
  },
  late: {
    label: 'En retard',
    className: 'bg-rose-50 text-[#B91C1C] ring-rose-200',
  },
  absent: {
    label: 'Absent',
    className: 'bg-slate-200 text-slate-800 ring-slate-300',
  },
  unscheduled: {
    label: 'Horaire non défini',
    className: 'bg-slate-100 text-slate-700 ring-slate-200',
  },
  missing_arrival: {
    label: 'Arrivée non pointée',
    className: 'bg-slate-200 text-slate-800 ring-slate-300',
  },
  corrected: {
    label: 'À l’heure',
    className: 'bg-emerald-50 text-[#15803D] ring-emerald-200',
  },
};

const DEPARTURE_BADGES = {
  present: {
    label: 'À l’heure',
    className: 'bg-emerald-50 text-[#15803D] ring-emerald-200',
  },
  early: {
    label: 'Parti tôt',
    className: 'bg-rose-50 text-[#B91C1C] ring-rose-200',
  },
  missing_departure: {
    label: 'Départ non pointé',
    className: 'bg-slate-200 text-slate-800 ring-slate-300',
  },
  unscheduled: {
    label: 'Horaire non défini',
    className: 'bg-slate-100 text-slate-700 ring-slate-200',
  },
};

const CORRECTION_BADGES = {
  pending: {
    label: 'En attente',
    className: 'bg-[#E8F0FA] text-[#0369A1] ring-[#0369A1]/25',
  },
  approved: {
    label: 'Approuvée',
    className: 'bg-emerald-50 text-[#15803D] ring-emerald-200',
  },
  rejected: {
    label: 'Refusée',
    className: 'bg-rose-50 text-[#B91C1C] ring-rose-200',
  },
};

function formatTime(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminAttendancesPage() {
  const [activeTab, setActiveTab] = useState('attendances');

  const [attendances, setAttendances] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    present: 0,
    late: 0,
    absent: 0,
    unscheduled: 0,
  });
  const [formateurs, setFormateurs] = useState([]);
  const [corrections, setCorrections] = useState([]);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [comments, setComments] = useState({});
  const [actionId, setActionId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);
      if (selectedUserId) params.set('user_id', selectedUserId);
      if (selectedStatus) params.set('status', selectedStatus);

      const query = params.toString() ? `?${params.toString()}` : '';

      const [attData, formateursData, corrData] = await Promise.all([
        apiRequest(`/admin/attendances${query}`),
        apiRequest('/admin/formateurs'),
        apiRequest('/admin/corrections'),
      ]);

      setAttendances(attData?.attendances || []);
      if (attData?.summary) setSummary(attData.summary);
      setFormateurs(formateursData?.formateurs || []);
      setCorrections(corrData?.corrections || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Erreur lors du chargement des présences.',
      });
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, selectedUserId, selectedStatus]);

  useEffect(() => {
    loadData();
    const timer = setInterval(() => {
      loadData();
    }, 30000);
    return () => clearInterval(timer);
  }, [loadData]);

  const handleDecision = async (id, action) => {
    setFeedback({ type: '', message: '' });
    setActionId(id);

    try {
      const data = await apiRequest(`/admin/corrections/${id}/${action}`, {
        method: 'POST',
        body: JSON.stringify({
          admin_comment: comments[id] || '',
        }),
      });

      setFeedback({
        type: 'success',
        message: data.message || 'Décision enregistrée.',
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de traiter la demande.',
      });
    } finally {
      setActionId(null);
    }
  };

  const handleDownloadPdf = async () => {
    const selectedTrainer = formateurs.find(
      (f) => String(f.id) === String(selectedUserId),
    );
    const periodText =
      fromDate || toDate
        ? `Période : ${fromDate || '...'} au ${toDate || '...'}`
        : 'Toutes les dates';

    await downloadAttendancePdf({
      trainerName: selectedTrainer?.name || '',
      trainerSpecialty: selectedTrainer?.specialty || '',
      subtitle: `Tous les formateurs  |  ${periodText}`,
      attendances,
      summary,
      includeTrainerColumn: !selectedTrainer,
      filename: selectedTrainer
        ? `rapport-presence-${selectedTrainer.name.toLowerCase().replace(/\s+/g, '-')}.pdf`
        : 'rapport-presences-global.pdf',
    });
  };

  const pendingCount = corrections.filter((c) => c.status === 'pending').length;

  return (
    <DashboardLayout
      panelTitle="ADMIN PANEL"
      navItems={getAdminNavItems(pendingCount)}
      pageTitle="Présences"
      headerAction={
        activeTab === 'attendances' ? (
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={attendances.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {selectedUserId
              ? 'Rapport du formateur (PDF)'
              : 'Rapport global (PDF)'}
          </button>
        ) : null
      }
    >
      {feedback.message && (
        <div
          role="alert"
          className={`mb-6 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${feedback.type === 'success'
            ? 'border-emerald-200 bg-emerald-50 text-[#15803D]'
            : 'border-red-200 bg-red-50 text-[#B91C1C]'
            }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('attendances')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${activeTab === 'attendances'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-50'
              }`}
          >
            <CalendarDays className="h-4 w-4" />
            Présences ({attendances.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('corrections')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${activeTab === 'corrections'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-50'
              }`}
          >
            <FileWarning className="h-4 w-4" />
            Demandes de correction
            {pendingCount > 0 && (
              <span className="rounded-md bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">
                {pendingCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'attendances' ? (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              Filtres (et sélection pour rapport individuel PDF)
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Du
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Au
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Formateur
                </label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Tous les formateurs</option>
                  {formateurs.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Statut
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Tous les statuts</option>
                  <option value="present">À l’heure</option>
                  <option value="late">En retard</option>
                  <option value="absent">Absent</option>
                </select>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-md bg-slate-100 px-3 py-1.5 font-semibold text-slate-700">
                Total : {summary.total}
              </span>
              <span className="rounded-md bg-emerald-50 px-3 py-1.5 font-semibold text-[#15803D]">
                À l’heure : {summary.present}
              </span>
              <span className="rounded-md bg-rose-50 px-3 py-1.5 font-semibold text-[#B91C1C]">
                En retard : {summary.late}
              </span>
              <span className="rounded-md bg-slate-200 px-3 py-1.5 font-semibold text-slate-800">
                Absences : {summary.absent ?? 0}
              </span>
            </div>

            {loading ? (
              <div className="space-y-3 py-2 animate-pulse">
                <div className="h-10 rounded-lg bg-slate-100" />
                <div className="h-12 rounded-lg bg-slate-100" />
                <div className="h-12 rounded-lg bg-slate-100" />
                <div className="h-12 rounded-lg bg-slate-100" />
              </div>
            ) : attendances.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Aucune présence trouvée pour ces critères.
              </p>
            ) : (
              <>
                {/* Mobile & Tablet Cards (no horizontal scroll) */}
                <div className="space-y-3 lg:hidden">
                  {attendances.map((item) => {
                    const arrBadge =
                      item.status === 'unscheduled'
                        ? null
                        : STATUS_BADGES[item.status] || STATUS_BADGES.present;
                    const depBadge =
                      item.check_out_at &&
                      item.departure_status !== 'unscheduled'
                        ? DEPARTURE_BADGES[item.departure_status] ||
                          DEPARTURE_BADGES.present
                        : null;

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">
                              {item.user?.name || '—'}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {item.user?.email}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs font-semibold text-slate-700">
                            {new Date(item.work_date).toLocaleDateString(
                              'fr-FR',
                            )}
                          </span>
                        </div>

                        {item.session?.room_name && (
                          <p className="text-xs font-medium text-[#043B7E]">
                            Salle : {item.session.room_name}
                          </p>
                        )}

                        <div className="grid gap-2 border-t border-slate-200 pt-2.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-slate-500">
                              Arrivée
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              {item.status !== 'absent' &&
                                item.status !== 'missing_arrival' && (
                                <span className="font-semibold text-slate-900">
                                  {formatTime(item.check_in_at)}
                                </span>
                              )}
                              {arrBadge && (
                                <span
                                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${arrBadge.className}`}
                                >
                                  {arrBadge.label}
                                  {item.status === 'late' && item.late_minutes > 0
                                    ? ` (+${formatMinutesDuration(item.late_minutes)})`
                                    : ''}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-slate-500">
                              Départ
                            </span>
                            {item.check_out_at ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-slate-900">
                                  {formatTime(item.check_out_at)}
                                </span>
                                {depBadge && (
                                  <span
                                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${depBadge.className}`}
                                  >
                                    {depBadge.label}
                                    {item.departure_status === 'early' &&
                                    item.early_departure_minutes > 0
                                      ? ` (-${formatMinutesDuration(item.early_departure_minutes)})`
                                      : ''}
                                  </span>
                                )}
                              </div>
                            ) : item.status === 'absent' ? (
                              <span className="inline-flex items-center rounded-md bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-800 ring-1 ring-inset ring-slate-300">
                                Absent
                              </span>
                            ) : item.departure_status === 'missing_departure' ? (
                              <span className="inline-flex items-center rounded-md bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-800 ring-1 ring-inset ring-slate-300">
                                Départ non pointé
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                                En attente
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden max-h-[65vh] overflow-y-auto lg:block">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-white">
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <th className="pb-3 pr-4">Date</th>
                      <th className="pb-3 pr-4">Formateur</th>
                      <th className="pb-3 pr-4">Salle</th>
                      <th className="pb-3 pr-4">Arrivée</th>
                      <th className="pb-3">Départ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendances.map((item) => {
                      const arrBadge =
                        item.status === 'unscheduled'
                          ? null
                          : STATUS_BADGES[item.status] || STATUS_BADGES.present;
                      const depBadge =
                        item.check_out_at &&
                          item.departure_status !== 'unscheduled'
                          ? DEPARTURE_BADGES[item.departure_status] ||
                          DEPARTURE_BADGES.present
                          : null;

                      return (
                        <tr key={item.id}>
                          <td className="py-3.5 pr-4 font-medium text-slate-900">
                            {new Date(item.work_date).toLocaleDateString(
                              'fr-FR',
                            )}
                          </td>
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-slate-900">
                              {item.user?.name || '—'}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.user?.email}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4 text-xs font-medium text-slate-700">
                            {item.session?.room_name || '—'}
                          </td>
                          <td className="py-3.5 pr-4">
                            <div className="flex flex-wrap items-center gap-2">
                              {item.status !== 'absent' &&
                                item.status !== 'missing_arrival' && (
                                <span className="font-semibold text-slate-900">
                                  {formatTime(item.check_in_at)}
                                </span>
                              )}
                              {arrBadge && (
                                <span
                                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${arrBadge.className}`}
                                >
                                  {arrBadge.label}
                                  {item.status === 'late' && item.late_minutes > 0
                                    ? ` (+${formatMinutesDuration(item.late_minutes)})`
                                    : ''}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5">
                            {item.check_out_at ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-slate-900">
                                  {formatTime(item.check_out_at)}
                                </span>
                                {depBadge && (
                                  <span
                                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${depBadge.className}`}
                                  >
                                    {depBadge.label}
                                    {item.departure_status === 'early' &&
                                      item.early_departure_minutes > 0
                                      ? ` (-${formatMinutesDuration(item.early_departure_minutes)})`
                                      : ''}
                                  </span>
                                )}
                              </div>
                            ) : item.status === 'absent' ? (
                              <span className="inline-flex items-center rounded-md bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-800 ring-1 ring-inset ring-slate-300">
                                Absent
                              </span>
                            ) : item.departure_status === 'missing_departure' ? (
                              <span className="inline-flex items-center rounded-md bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-800 ring-1 ring-inset ring-slate-300">
                                Départ non pointé
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                                En attente
                              </span>
                            )}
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
        </div>
      ) : (
        <section className="space-y-4">
          {corrections.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              Aucune demande de correction reçue pour le moment.
            </div>
          ) : (
            corrections.map((corr) => {
              const badge =
                CORRECTION_BADGES[corr.status] || CORRECTION_BADGES.pending;
              const isBusy = actionId === corr.id;

              return (
                <div
                  key={corr.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {corr.user?.name}{' '}
                        <span className="font-normal text-slate-500">
                          ({corr.user?.email})
                        </span>
                      </p>
                      {corr.items?.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {corr.items.map((it) => (
                            <span
                              key={it.id}
                              className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ${it.item_type === 'late'
                                ? 'bg-[#E8F0FA] text-[#0369A1] ring-1 ring-inset ring-[#0369A1]/25'
                                : 'bg-rose-50 text-[#B91C1C] ring-1 ring-inset ring-rose-200'
                                }`}
                            >
                              {it.label}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-slate-600">
                          Date concernée :{' '}
                          <strong>
                            {new Date(corr.work_date).toLocaleDateString(
                              'fr-FR',
                            )}
                          </strong>
                        </p>
                      )}
                    </div>

                    <span
                      className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                    {corr.reason}
                  </p>

                  {corr.status === 'pending' ? (
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={comments[corr.id] || ''}
                        onChange={(e) =>
                          setComments((prev) => ({
                            ...prev,
                            [corr.id]: e.target.value,
                          }))
                        }
                        placeholder="Commentaire optionnel..."
                        className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDecision(corr.id, 'approve')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Accorder la présence
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDecision(corr.id, 'reject')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-[#B91C1C] transition hover:bg-rose-100 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          Refuser
                        </button>
                      </div>
                    </div>
                  ) : (
                    corr.admin_comment && (
                      <p className="mt-3 text-xs text-slate-500">
                        Réponse admin : <strong>{corr.admin_comment}</strong>
                      </p>
                    )
                  )}
                </div>
              );
            })
          )}
        </section>
      )}
    </DashboardLayout>
  );
}
