import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  CalendarPlus,
  CalendarRange,
  CheckCircle2,
  Clock,
  DoorOpen,
  Loader2,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { apiRequest } from '../services/api';
import { getAdminNavItems } from '../utils/adminNav';

export default function AdminPlanningPage() {
  const location = useLocation();
  const initialSuccess = location.state?.successMessage || '';

  const [formateurs, setFormateurs] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState(0);
  const [loading, setLoading] = useState(true);

  const [editingSession, setEditingSession] = useState(null);
  const [editDate, setEditDate] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editRoomId, setEditRoomId] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [filterUserId, setFilterUserId] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');

  const [feedback, setFeedback] = useState({
    type: initialSuccess ? 'success' : '',
    message: initialSuccess,
  });

  const loadMeta = useCallback(async () => {
    try {
      const [formateursData, roomsData, overviewData] = await Promise.all([
        apiRequest('/admin/formateurs'),
        apiRequest('/admin/rooms'),
        apiRequest('/admin/overview'),
      ]);
      setFormateurs(formateursData?.formateurs || []);
      setRooms(roomsData?.rooms || []);
      setPendingCorrections(overviewData?.stats?.corrections_en_attente ?? 0);
    } catch {
      // Handled when loading sessions.
    }
  }, []);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterUserId) params.set('user_id', filterUserId);
      if (filterFrom) params.set('from', filterFrom);
      if (filterTo) params.set('to', filterTo);

      const query = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/admin/sessions${query}`);
      setSessions(data?.sessions || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de charger le planning.',
      });
    } finally {
      setLoading(false);
    }
  }, [filterUserId, filterFrom, filterTo]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const openEditSession = (session) => {
    setEditingSession(session);
    setEditDate(
      session.session_date ? String(session.session_date).slice(0, 10) : '',
    );
    setEditStartTime(session.start_time || '');
    setEditEndTime(session.end_time || '');
    setEditRoomId(session.room?.id ? String(session.room.id) : '');
  };

  const handleUpdateSession = async (e) => {
    e.preventDefault();
    if (!editingSession) return;
    setFeedback({ type: '', message: '' });
    setSavingEdit(true);
    try {
      const data = await apiRequest(`/admin/sessions/${editingSession.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          session_date: editDate,
          start_time: editStartTime,
          end_time: editEndTime,
          room_id: editRoomId ? Number(editRoomId) : null,
          title: editingSession.title || null,
        }),
      });
      setFeedback({
        type: 'success',
        message: data.message || 'Séance mise à jour.',
      });
      setEditingSession(null);
      await loadSessions();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de modifier cette séance.',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteSession = async (id) => {
    setFeedback({ type: '', message: '' });
    try {
      const data = await apiRequest(`/admin/sessions/${id}`, {
        method: 'DELETE',
      });
      setFeedback({
        type: 'success',
        message: data.message || 'Séance supprimée.',
      });
      await loadSessions();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de supprimer la séance.',
      });
    }
  };

  return (
    <DashboardLayout
      panelTitle="ADMIN PANEL"
      navItems={getAdminNavItems(pendingCorrections)}
      pageTitle="Planning"
      headerAction={
        <Link
          to="/admin-sgpfcinud/planning/new"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <CalendarPlus className="h-4 w-4" />
          Planifier
        </Link>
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

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <CalendarRange className="h-5 w-5 text-indigo-600" />
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <span>Séances programmées</span>
              {loading ? (
                <span className="inline-block h-5 w-10 animate-pulse rounded-md bg-slate-200" />
              ) : (
                <span>({sessions.length})</span>
              )}
            </h2>
          </div>

          <div className="grid w-full gap-2.5 sm:grid-cols-3 lg:w-auto">
            <select
              value={filterUserId}
              onChange={(e) => setFilterUserId(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Tous les formateurs</option>
              {formateurs.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={filterFrom}
              onChange={(e) => setFilterFrom(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={filterTo}
              onChange={(e) => setFilterTo(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {loading ? (
          <>
            <div className="mt-5 space-y-3 lg:hidden">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="animate-pulse rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-4 w-24 rounded bg-slate-200" />
                    <div className="h-6 w-24 rounded bg-slate-200" />
                  </div>
                  <div className="h-4 w-40 rounded bg-slate-200" />
                  <div className="h-3.5 w-32 rounded bg-slate-100" />
                </div>
              ))}
            </div>
            <div className="mt-6 hidden lg:block">
              <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="pb-3.5 pr-4">Date</th>
                  <th className="pb-3.5 pr-4">Formateur</th>
                  <th className="pb-3.5 pr-4">Domaine enseigné</th>
                  <th className="pb-3.5 pr-4">Horaire</th>
                  <th className="pb-3.5 pr-4">Salle</th>
                  <th className="pb-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[1, 2, 3, 4].map((row) => (
                  <tr key={row} className="animate-pulse">
                    <td className="py-4 pr-4">
                      <div className="h-4 w-24 rounded bg-slate-200" />
                    </td>
                    <td className="py-4 pr-4">
                      <div className="h-4 w-36 rounded bg-slate-200" />
                    </td>
                    <td className="py-4 pr-4">
                      <div className="h-4 w-32 rounded bg-slate-200" />
                    </td>
                    <td className="py-4 pr-4">
                      <div className="h-6 w-28 rounded bg-slate-200" />
                    </td>
                    <td className="py-4 pr-4">
                      <div className="h-4 w-24 rounded bg-slate-200" />
                    </td>
                    <td className="py-4 text-right">
                      <div className="ml-auto h-8 w-8 rounded-lg bg-slate-200" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        ) : sessions.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center">
            <CalendarRange className="mx-auto h-9 w-9 text-slate-400" />
            <p className="mt-3 text-base font-semibold text-slate-800">
              Aucune séance programmée
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Cliquez sur « Planifier » en haut à droite pour programmer des
              séances.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="mt-5 space-y-3 lg:hidden">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {new Date(s.session_date).toLocaleDateString('fr-FR')}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      {s.start_time} – {s.end_time}
                    </span>
                  </div>

                  <div>
                    <p className="text-base font-semibold text-slate-900">
                      {s.user?.name || '—'}
                    </p>
                    <p className="text-xs text-slate-600">
                      {s.user?.specialty || '—'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200 pt-2.5">
                    <div className="text-xs">
                      {s.room ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                          <DoorOpen className="h-3.5 w-3.5" />
                          {s.room.name}
                        </span>
                      ) : (
                        <span className="text-slate-400">Aucune salle</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditSession(s)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSession(s.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#B91C1C]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="mt-6 hidden max-h-[65vh] overflow-y-auto lg:block">
              <table className="w-full text-left">
                <thead className="sticky top-0 z-10 bg-white">
                <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="pb-3.5 pr-4">Date</th>
                  <th className="pb-3.5 pr-4">Formateur</th>
                  <th className="pb-3.5 pr-4">Domaine enseigné</th>
                  <th className="pb-3.5 pr-4">Horaire</th>
                  <th className="pb-3.5 pr-4">Salle</th>
                  <th className="pb-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => (
                  <tr key={s.id} className="transition hover:bg-slate-50">
                    <td className="py-4 pr-4 text-sm font-semibold text-slate-900">
                      {new Date(s.session_date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="py-4 pr-4 text-base font-semibold text-slate-900">
                      {s.user?.name || '—'}
                    </td>
                    <td className="py-4 pr-4 text-sm font-medium text-slate-700">
                      {s.user?.specialty || '—'}
                    </td>
                    <td className="py-4 pr-4">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-sm font-medium text-slate-800">
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                        {s.start_time} – {s.end_time}
                      </span>
                    </td>
                    <td className="py-4 pr-4 text-sm text-slate-700">
                      {s.room && (
                        <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                          <DoorOpen className="h-4 w-4" />
                          {s.room.name}
                        </span>
                      )}
                      {s.title && (
                        <p className="text-xs text-slate-500">{s.title}</p>
                      )}
                      {!s.room && !s.title && '—'}
                    </td>
                    <td className="py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditSession(s)}
                          title="Modifier cette séance"
                          aria-label="Modifier cette séance"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600 transition hover:bg-indigo-100"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(s.id)}
                          title="Supprimer cette séance"
                          aria-label="Supprimer cette séance"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#B91C1C] transition hover:bg-red-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      {editingSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 py-6 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Modifier la séance
                </h2>
                <p className="text-xs text-slate-500">
                  {editingSession.user?.name || 'Formateur'}
                </p>
              </div>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingSession(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSession} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Date
                </label>
                <input
                  type="date"
                  required
                  disabled={savingEdit}
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-800">
                    Début
                  </label>
                  <input
                    type="time"
                    required
                    disabled={savingEdit}
                    value={editStartTime}
                    onChange={(e) => setEditStartTime(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800">
                    Fin
                  </label>
                  <input
                    type="time"
                    required
                    disabled={savingEdit}
                    value={editEndTime}
                    onChange={(e) => setEditEndTime(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Salle
                </label>
                <select
                  disabled={savingEdit}
                  value={editRoomId}
                  onChange={(e) => setEditRoomId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Aucune salle</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
                  {savingEdit ? 'Enregistrement...' : 'Enregistrer'}
                </button>
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => setEditingSession(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
