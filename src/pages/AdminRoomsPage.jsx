import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  DoorOpen,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { apiRequest } from '../services/api';
import { getAdminNavItems } from '../utils/adminNav';

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState(0);
  const [loading, setLoading] = useState(true);
  const [newRoomName, setNewRoomName] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingRoomId, setEditingRoomId] = useState(null);
  const [editingRoomName, setEditingRoomName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadRooms = useCallback(async () => {
    try {
      const [roomsData, overviewData] = await Promise.all([
        apiRequest('/admin/rooms'),
        apiRequest('/admin/overview'),
      ]);
      setRooms(roomsData?.rooms || []);
      setPendingCorrections(overviewData?.stats?.corrections_en_attente ?? 0);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de charger les salles.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });
    setCreating(true);

    try {
      const data = await apiRequest('/admin/rooms', {
        method: 'POST',
        body: JSON.stringify({ name: newRoomName.trim() }),
      });
      setNewRoomName('');
      setFeedback({
        type: 'success',
        message: data.message || 'Salle créée avec succès.',
      });
      await loadRooms();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de créer la salle.',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateRoom = async (roomId) => {
    if (!editingRoomName.trim()) return;
    setFeedback({ type: '', message: '' });
    setSavingEdit(true);

    try {
      const data = await apiRequest(`/admin/rooms/${roomId}`, {
        method: 'PUT',
        body: JSON.stringify({ name: editingRoomName.trim() }),
      });
      setEditingRoomId(null);
      setEditingRoomName('');
      setFeedback({
        type: 'success',
        message: data.message || 'Salle modifiée.',
      });
      await loadRooms();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de modifier la salle.',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteRoom = async (roomId) => {
    setFeedback({ type: '', message: '' });
    setActionLoadingId(roomId);
    try {
      const data = await apiRequest(`/admin/rooms/${roomId}`, {
        method: 'DELETE',
      });
      setFeedback({
        type: 'success',
        message: data.message || 'Salle supprimée.',
      });
      await loadRooms();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de supprimer la salle.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <DashboardLayout
      panelTitle="ADMIN PANEL"
      navItems={getAdminNavItems(pendingCorrections)}
      pageTitle="Salles de formation"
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

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <DoorOpen className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-500">Total Salles</p>
            {loading ? (
              <div className="mt-1.5 h-8 w-14 animate-pulse rounded-lg bg-slate-200" />
            ) : (
              <p className="mt-0.5 text-3xl font-extrabold text-slate-900">
                {rooms.length}
              </p>
            )}
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Liste des salles
            </h2>
            <p className="text-xs text-slate-500">
              Créez et gérez les salles utilisées lors de la planification.
            </p>
          </div>

          <form
            onSubmit={handleCreateRoom}
            className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center"
          >
            <input
              type="text"
              required
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder="Nom de la salle (ex. Salle A1)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-64"
            />
            <button
              type="submit"
              disabled={creating}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60 sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              {creating ? 'Ajout...' : 'Ajouter une salle'}
            </button>
          </form>
        </div>

        {loading ? (
          <>
            <div className="mt-5 space-y-3 lg:hidden">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="animate-pulse flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="h-4 w-36 rounded bg-slate-200" />
                  <div className="flex gap-2">
                    <div className="h-9 w-9 rounded-lg bg-slate-200" />
                    <div className="h-9 w-9 rounded-lg bg-slate-200" />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 hidden lg:block">
              <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="pb-3 pr-4">Nom de la salle</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[1, 2, 3].map((row) => (
                  <tr key={row} className="animate-pulse">
                    <td className="py-4 pr-4">
                      <div className="h-4 w-40 rounded bg-slate-200" />
                    </td>
                    <td className="py-4 text-right">
                      <div className="inline-flex gap-2">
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
        ) : rooms.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
            <DoorOpen className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              Aucune salle créée pour le moment
            </p>
          </div>
        ) : (
          <>
            {/* Mobile & Tablet Cards (no horizontal scroll) */}
            <div className="mt-5 space-y-3 lg:hidden">
              {rooms.map((room) => {
                const isEditing = editingRoomId === room.id;

                return (
                  <div
                    key={room.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingRoomName}
                          onChange={(e) => setEditingRoomName(e.target.value)}
                          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => handleUpdateRoom(room.id)}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {savingEdit ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRoomId(null);
                            setEditingRoomName('');
                          }}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <span className="truncate text-base font-semibold text-slate-900">
                          {room.name}
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRoomId(room.id);
                              setEditingRoomName(room.name);
                            }}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-indigo-600 hover:bg-indigo-50"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={actionLoadingId === room.id}
                            onClick={() => handleDeleteRoom(room.id)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#B91C1C] hover:bg-red-100 disabled:opacity-50"
                          >
                            {actionLoadingId === room.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="mt-6 hidden max-h-[65vh] overflow-y-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-white">
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="pb-3 pr-4">Nom de la salle</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rooms.map((room) => {
                  const isEditing = editingRoomId === room.id;

                  return (
                    <tr key={room.id} className="transition hover:bg-slate-50">
                      <td className="py-3.5 pr-4">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editingRoomName}
                              onChange={(e) =>
                                setEditingRoomName(e.target.value)
                              }
                              className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium focus:border-indigo-500 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => handleUpdateRoom(room.id)}
                              title="Enregistrer"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                            >
                              {savingEdit ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Check className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRoomId(null);
                                setEditingRoomName('');
                              }}
                              title="Annuler"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-base font-semibold text-slate-900">
                            {room.name}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRoomId(room.id);
                              setEditingRoomName(room.name);
                            }}
                            title="Modifier la salle"
                            aria-label="Modifier la salle"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-indigo-600 transition hover:bg-indigo-50"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={actionLoadingId === room.id}
                            onClick={() => handleDeleteRoom(room.id)}
                            title="Supprimer la salle"
                            aria-label="Supprimer la salle"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#B91C1C] transition hover:bg-red-100 disabled:opacity-50"
                          >
                            {actionLoadingId === room.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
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
