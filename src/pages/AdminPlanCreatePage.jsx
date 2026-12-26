import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { apiRequest } from '../services/api';
import { getAdminNavItems } from '../utils/adminNav';

export default function AdminPlanCreatePage() {
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  const [formateurs, setFormateurs] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState(0);

  const [defaultEnd, setDefaultEnd] = useState('17:00');
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [trainerSearch, setTrainerSearch] = useState('');

  const [dateInput, setDateInput] = useState('');
  const [specificDates, setSpecificDates] = useState([]);

  const [slots, setSlots] = useState([
    { start_time: '08:00', end_time: '17:00', room_id: '' },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadMeta = useCallback(async () => {
    setLoadingMeta(true);
    try {
      const [formateursData, roomsData, settingsData, overviewData] =
        await Promise.all([
          apiRequest('/admin/formateurs'),
          apiRequest('/admin/rooms'),
          apiRequest('/admin/settings'),
          apiRequest('/admin/overview'),
        ]);

      setFormateurs(formateursData?.formateurs || []);
      setRooms(roomsData?.rooms || []);
      setPendingCorrections(overviewData?.stats?.corrections_en_attente ?? 0);

      if (settingsData?.settings) {
        const arr = settingsData.settings.arrival_time || '08:00';
        const dep = settingsData.settings.departure_time || '17:00';
        setDefaultEnd(dep);
        setSlots([{ start_time: arr, end_time: dep, room_id: '' }]);
      }
    } catch {
      // Errors handled on submit if needed.
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleTrainer = (id) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleAllFiltered = (filteredList) => {
    const filteredIds = filteredList.map((f) => f.id);
    const allSelected =
      filteredIds.length > 0 &&
      filteredIds.every((id) => selectedUserIds.includes(id));

    if (allSelected) {
      setSelectedUserIds((prev) =>
        prev.filter((id) => !filteredIds.includes(id)),
      );
    } else {
      setSelectedUserIds((prev) =>
        Array.from(new Set([...prev, ...filteredIds])),
      );
    }
  };

  const filteredFormateurs = useMemo(() => {
    const q = trainerSearch.trim().toLowerCase();
    if (!q) return formateurs;
    return formateurs.filter(
      (f) =>
        (f.name || '').toLowerCase().includes(q) ||
        (f.specialty || '').toLowerCase().includes(q) ||
        (f.email || '').toLowerCase().includes(q),
    );
  }, [formateurs, trainerSearch]);

  const selectedTrainers = useMemo(
    () => formateurs.filter((f) => selectedUserIds.includes(f.id)),
    [formateurs, selectedUserIds],
  );

  const handleAddSpecificDate = () => {
    if (!dateInput) return;
    if (!specificDates.includes(dateInput)) {
      setSpecificDates((prev) => [...prev, dateInput].sort());
    }
    setDateInput('');
  };

  const computedDates = useMemo(() => {
    const list = [...specificDates];
    if (dateInput && !list.includes(dateInput)) {
      list.push(dateInput);
    }
    return list.sort();
  }, [specificDates, dateInput]);

  const handleAddSlot = () => {
    setSlots((prev) => [
      ...prev,
      { start_time: '14:00', end_time: defaultEnd, room_id: '' },
    ]);
  };

  const handleUpdateSlot = (index, field, value) => {
    setSlots((prev) =>
      prev.map((slot, i) => (i === index ? { ...slot, [field]: value } : slot)),
    );
  };

  const handleRemoveSlot = (index) => {
    setSlots((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateSessions = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (selectedUserIds.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Veuillez sélectionner au moins un formateur.',
      });
      return;
    }

    if (computedDates.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Veuillez sélectionner au moins une date.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/admin/sessions', {
        method: 'POST',
        body: JSON.stringify({
          user_ids: selectedUserIds,
          dates: computedDates,
          slots: slots.map((s) => ({
            start_time: s.start_time,
            end_time: s.end_time,
            room_id: s.room_id ? Number(s.room_id) : null,
          })),
        }),
      });

      navigate('/admin-sgpfcinud/planning', {
        replace: true,
        state: { successMessage: data.message || 'Séances programmées.' },
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de programmer les séances.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const totalToCreate =
    selectedUserIds.length * computedDates.length * slots.length;

  return (
    <DashboardLayout
      panelTitle="ADMIN PANEL"
      navItems={getAdminNavItems(pendingCorrections)}
      pageTitle="Planifier des séances"
      headerAction={
        <Link
          to="/admin-sgpfcinud/planning"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour au planning
        </Link>
      }
    >
      {feedback.message && (
        <div
          role="alert"
          className={`mb-6 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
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

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <CalendarPlus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Nouvelle planification
            </h2>
            <p className="text-sm text-slate-500">
              Choisissez les formateurs, les dates et les créneaux horaires.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateSessions} className="mt-6 space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* 1. LISTE DÉROULANTE MULTI-SÉLECTION AVEC RECHERCHE */}
            <div
              ref={dropdownRef}
              className="relative rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Users className="h-4 w-4 text-indigo-600" />
                1. Formateurs ({selectedUserIds.length} sélectionné
                {selectedUserIds.length > 1 ? 's' : ''})
              </label>

              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                className="mt-3 flex w-full items-center justify-between rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm text-slate-700 shadow-sm transition hover:border-indigo-400 focus:border-indigo-500 focus:outline-none"
              >
                <span className="truncate">
                  {selectedUserIds.length === 0
                    ? 'Choisir un ou plusieurs formateurs...'
                    : `${selectedUserIds.length} formateur${selectedUserIds.length > 1 ? 's' : ''} sélectionné${selectedUserIds.length > 1 ? 's' : ''}`}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute left-4 right-4 z-30 mt-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={trainerSearch}
                      onChange={(e) => setTrainerSearch(e.target.value)}
                      placeholder="Rechercher par nom ou domaine..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  </div>

                  {filteredFormateurs.length > 0 && (
                    <div className="mt-2 flex items-center justify-between border-b border-slate-100 pb-2 text-xs">
                      <span className="text-slate-500">
                        {filteredFormateurs.length} résultat
                        {filteredFormateurs.length > 1 ? 's' : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleAllFiltered(filteredFormateurs)}
                        className="font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        {filteredFormateurs.every((f) =>
                          selectedUserIds.includes(f.id),
                        )
                          ? 'Tout désélectionner'
                          : 'Tout sélectionner'}
                      </button>
                    </div>
                  )}

                  <div className="mt-2 max-h-56 space-y-1 overflow-y-auto">
                    {loadingMeta ? (
                      <div className="flex items-center justify-center gap-2 py-6 text-xs font-medium text-slate-500">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                        Chargement des formateurs...
                      </div>
                    ) : filteredFormateurs.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">
                        Aucun formateur trouvé.
                      </p>
                    ) : (
                      filteredFormateurs.map((f) => {
                        const checked = selectedUserIds.includes(f.id);
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => toggleTrainer(f.id)}
                            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                              checked
                                ? 'bg-indigo-50 font-semibold text-indigo-900'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <p className="truncate">{f.name}</p>
                              {f.specialty && (
                                <p className="truncate text-xs font-normal text-slate-500">
                                  {f.specialty}
                                </p>
                              )}
                            </div>
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                                checked
                                  ? 'border-indigo-600 bg-indigo-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {checked && <Check className="h-3.5 w-3.5" />}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Badges des formateurs sélectionnés */}
              {selectedTrainers.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {selectedTrainers.map((t) => (
                    <span
                      key={t.id}
                      className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200"
                    >
                      {t.name}
                      <button
                        type="button"
                        onClick={() => toggleTrainer(t.id)}
                        className="text-indigo-500 hover:text-indigo-800"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 2. CHOIX DES DATES */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  2. Dates ({computedDates.length} date
                  {computedDates.length > 1 ? 's' : ''})
                </span>
              </div>

              <div className="mt-3 space-y-3">
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddSpecificDate}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Ajouter
                  </button>
                </div>
                {specificDates.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {specificDates.map((d) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200"
                      >
                        {new Date(d).toLocaleDateString('fr-FR')}
                        <button
                          type="button"
                          onClick={() =>
                            setSpecificDates((prev) =>
                              prev.filter((item) => item !== d),
                            )
                          }
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. CRÉNEAUX HORAIRES & SALLES (SANS MODULE) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">
                3. Créneaux horaires & Salles ({slots.length})
              </span>
              <button
                type="button"
                onClick={handleAddSlot}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-sm ring-1 ring-slate-200 hover:bg-indigo-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter un créneau dans la journée
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {slots.map((slot, index) => (
                <div
                  key={index}
                  className="grid items-end gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:grid-cols-4"
                >
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Heure début
                    </label>
                    <input
                      type="time"
                      required
                      value={slot.start_time}
                      onChange={(e) =>
                        handleUpdateSlot(index, 'start_time', e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Heure fin
                    </label>
                    <input
                      type="time"
                      required
                      value={slot.end_time}
                      onChange={(e) =>
                        handleUpdateSlot(index, 'end_time', e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Salle
                    </label>
                    <select
                      value={slot.room_id}
                      onChange={(e) =>
                        handleUpdateSlot(index, 'room_id', e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                    >
                      <option value="">Aucune salle</option>
                      {rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-end">
                    {slots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(index)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Retirer
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">
              {totalToCreate > 0
                ? `${totalToCreate} séance${totalToCreate > 1 ? 's' : ''} prête${totalToCreate > 1 ? 's' : ''} à être programmée${totalToCreate > 1 ? 's' : ''}.`
                : 'Sélectionnez les formateurs et les dates ci-dessus.'}
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Programmation...
                </>
              ) : (
                <>
                  <CalendarPlus className="h-4 w-4" />
                  Programmer les séances
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </DashboardLayout>
  );
}
