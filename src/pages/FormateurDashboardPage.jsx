import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Download,
  FileWarning,
  LayoutGrid,
  MapPin,
  QrCode,
  Send,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import QrScanner from '../components/QrScanner';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { formatMinutesDuration } from '../utils/format';
import { downloadAttendancePdf } from '../utils/pdfReport';

const ATTENDANCE_BADGES = {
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
    className: 'bg-[#E8F0FA] text-[#0369A1] ring-[#0369A1]/20',
  },
  approved: {
    label: 'Approuvée',
    className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  rejected: {
    label: 'Refusée',
    className: 'bg-rose-50 text-rose-700 ring-rose-200',
  },
};

function formatTime(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function FormateurDashboardPage() {
  const { user, setUser } = useAuth();
  const [activeSection, setActiveSection] = useState('pointage');

  const [stats, setStats] = useState({
    presents_mois: 0,
    retards_mois: 0,
    absences_mois: 0,
    corrections_en_attente: 0,
  });
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [todaySessions, setTodaySessions] = useState([]);
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [recentAttendances, setRecentAttendances] = useState([]);
  const [clockReady, setClockReady] = useState(false);
  const [schedule, setSchedule] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Flow states: idle | checking_gps | scanning_qr | submitting
  const [clockStep, setClockStep] = useState('idle');
  const [clockMode, setClockMode] = useState('check_in');
  const [verifiedCoords, setVerifiedCoords] = useState(null);
  const [gpsMessage, setGpsMessage] = useState('');
  const [clockFeedback, setClockFeedback] = useState({ type: '', message: '' });

  // Corrections & PDF report states
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidateKeys, setSelectedCandidateKeys] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [corrReason, setCorrReason] = useState('');
  const [corrSubmitting, setCorrSubmitting] = useState(false);
  const [corrFeedback, setCorrFeedback] = useState({ type: '', message: '' });
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const fetchOverview = useCallback(async () => {
    try {
      const [data, corrData, candData] = await Promise.all([
        apiRequest('/formateur/overview'),
        apiRequest('/formateur/corrections'),
        apiRequest('/formateur/correction-candidates'),
      ]);
      if (data?.user) setUser(data.user);
      if (data?.stats) setStats(data.stats);
      setTodayAttendance(data?.today_attendance || null);
      setTodaySessions(data?.today_sessions || []);
      setUpcomingSessions(data?.upcoming_sessions || []);
      setRecentAttendances(data?.recent_attendances || []);
      setClockReady(Boolean(data?.clock_ready));
      setSchedule(data?.schedule || null);
      setCorrections(corrData?.corrections || []);
      setCandidates(candData?.candidates || []);
    } catch {
      // Handled cleanly by AuthContext/ProtectedRoute if unauthorized.
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
    const timer = setInterval(() => {
      fetchOverview();
    }, 30000);
    return () => clearInterval(timer);
  }, [fetchOverview, activeSection]);

  const handleStartClock = (mode = 'check_in') => {
    setClockMode(mode);
    setClockFeedback({ type: '', message: '' });
    setGpsMessage('');

    if (!navigator.geolocation) {
      setClockFeedback({
        type: 'error',
        message: 'La géolocalisation n’est pas prise en charge par ce navigateur.',
      });
      return;
    }

    setClockStep('checking_gps');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = Number(position.coords.latitude.toFixed(7));
        const longitude = Number(position.coords.longitude.toFixed(7));

        try {
          const data = await apiRequest('/formateur/attendance/verify-gps', {
            method: 'POST',
            body: JSON.stringify({ latitude, longitude }),
          });

          setVerifiedCoords({ latitude, longitude });
          setGpsMessage(data.message || 'Position GPS confirmée.');
          setClockStep('scanning_qr');
        } catch (err) {
          setClockStep('idle');
          setClockFeedback({
            type: 'error',
            message: err.message || 'Position GPS hors de la zone autorisée.',
          });
        }
      },
      (err) => {
        setClockStep('idle');
        let message = 'Impossible de récupérer votre position GPS.';
        if (err.code === 1) {
          message =
            'Accès GPS refusé. Autorisez la localisation dans votre navigateur.';
        } else if (err.code === 3) {
          message = 'Délai dépassé lors de la recherche GPS. Réessayez.';
        }
        setClockFeedback({ type: 'error', message });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  };

  const handleQrDecoded = useCallback(
    async (qrToken) => {
      if (!verifiedCoords) {
        setClockStep('idle');
        return;
      }

      setClockStep('submitting');
      try {
        const data = await apiRequest('/formateur/attendance/clock', {
          method: 'POST',
          body: JSON.stringify({
            latitude: verifiedCoords.latitude,
            longitude: verifiedCoords.longitude,
            qr_token: qrToken,
            mode: clockMode,
          }),
        });

        setClockFeedback({
          type: 'success',
          message: data.message || 'Pointage enregistré avec succès.',
        });
        setClockStep('idle');
        setVerifiedCoords(null);
        setGpsMessage('');
        await fetchOverview();
      } catch (err) {
        setClockStep('idle');
        setVerifiedCoords(null);
        setGpsMessage('');
        setClockFeedback({
          type: 'error',
          message: err.message || 'Impossible de valider le pointage.',
        });
      }
    },
    [verifiedCoords, clockMode, fetchOverview],
  );

  const toggleCandidate = (key) => {
    setSelectedCandidateKeys((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  const handleOpenJustifyFromHistory = (attendanceId) => {
    const key = `att_${attendanceId}`;
    setSelectedCandidateKeys((prev) =>
      prev.includes(key) ? prev : [...prev, key],
    );
    setActiveSection('corrections');
  };

  const handleSubmitCorrection = async (e) => {
    e.preventDefault();
    setCorrFeedback({ type: '', message: '' });

    const chosenItems = candidates
      .filter((c) => selectedCandidateKeys.includes(c.key))
      .map((c) => ({
        attendance_id: c.attendance_id,
        trainer_session_id: c.trainer_session_id,
        target: c.target,
      }));

    if (chosenItems.length === 0) {
      setCorrFeedback({
        type: 'error',
        message: 'Veuillez cocher au moins un retard ou une absence.',
      });
      return;
    }

    setCorrSubmitting(true);

    try {
      const data = await apiRequest('/formateur/corrections', {
        method: 'POST',
        body: JSON.stringify({
          items: chosenItems,
          reason: corrReason.trim(),
        }),
      });

      setSelectedCandidateKeys([]);
      setCorrReason('');
      setCorrFeedback({
        type: 'success',
        message: data.message || 'Demande envoyée.',
      });
      await fetchOverview();
    } catch (err) {
      setCorrFeedback({
        type: 'error',
        message: err.message || 'Impossible d’envoyer la demande.',
      });
    } finally {
      setCorrSubmitting(false);
    }
  };

  const handleDownloadMyPdf = async () => {
    setDownloadingPdf(true);
    try {
      const data = await apiRequest('/formateur/attendances');
      await downloadAttendancePdf({
        trainerName: user?.name || 'Formateur',
        trainerSpecialty: user?.specialty || '',
        attendances: data?.attendances || [],
        summary: data?.summary,
        includeTrainerColumn: false,
        filename: 'mon-rapport-presence-cinud.pdf',
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const hasCheckedIn = Boolean(todayAttendance?.check_in_at);
  const hasCheckedOut = Boolean(todayAttendance?.check_out_at);

  const hasScheduledToday = todaySessions.length > 0;
  const openSession = todaySessions.find(
    (s) => s.attendance?.check_in_at && !s.attendance?.check_out_at,
  );
  const nextUnstartedSession = todaySessions.find((s) => !s.attendance);
  const allTodaySessionsDone =
    hasScheduledToday && !openSession && !nextUnstartedSession;

  const canCheckIn = hasScheduledToday
    ? Boolean(!openSession && nextUnstartedSession)
    : !hasCheckedIn && !hasCheckedOut;
  const canCheckOut = hasScheduledToday
    ? Boolean(openSession || nextUnstartedSession)
    : !hasCheckedOut;

  const formateurNavItems = [
    {
      label: 'Pointage',
      icon: LayoutGrid,
      active: activeSection === 'pointage',
      onClick: () => setActiveSection('pointage'),
    },
    {
      label: 'Mes cours',
      icon: BookOpen,
      active: activeSection === 'cours',
      onClick: () => setActiveSection('cours'),
    },
    {
      label: 'Présences',
      icon: CalendarDays,
      active: activeSection === 'presences',
      onClick: () => setActiveSection('presences'),
    },
    {
      label: 'Corrections',
      icon: FileWarning,
      active: activeSection === 'corrections',
      badge: stats.corrections_en_attente,
      onClick: () => setActiveSection('corrections'),
    },
  ];

  return (
    <DashboardLayout
      panelTitle="ESPACE FORMATEUR"
      navItems={formateurNavItems}
      pageTitle={`Bonjour, ${user?.name || 'Formateur'}`}
    >
      {user?.room && (
        <div className="mb-5">
          <span className="inline-flex items-center rounded-md bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Salle attribuée : {user.room.name}
          </span>
        </div>
      )}

        {/* SECTION POINTAGE GPS -> QR CODE */}
        {activeSection === 'pointage' && (
        <>
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Pointage du jour (GPS puis QR Code)
                </h3>
                <p className="text-xs text-slate-500">
                  1. Vérification de votre position GPS · 2. Scan automatique du
                  QR Code
                </p>
              </div>
            </div>
          </div>

          {clockFeedback.message && (
            <div
              role="alert"
              className={`mt-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                clockFeedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {clockFeedback.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{clockFeedback.message}</span>
            </div>
          )}

          {loadingStats ? (
            <div className="mt-5 flex flex-wrap gap-3 animate-pulse">
              <div className="h-11 w-44 rounded-xl bg-slate-200" />
              <div className="h-11 w-44 rounded-xl bg-slate-200" />
            </div>
          ) : !clockReady ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Le pointage n’est pas encore disponible : l’administrateur doit
              d’abord configurer la position GPS et générer le QR Code.
            </div>
          ) : clockStep === 'checking_gps' ? (
            <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
              <p className="text-sm font-medium text-indigo-900">
                Étape 1/2 : Vérification de votre position GPS...
              </p>
            </div>
          ) : clockStep === 'scanning_qr' ? (
            <div className="mt-6 space-y-4">
              {gpsMessage && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>{gpsMessage}</span>
                </div>
              )}
              <QrScanner
                onScanSuccess={handleQrDecoded}
                onCancel={() => {
                  setClockStep('idle');
                  setVerifiedCoords(null);
                  setGpsMessage('');
                }}
              />
            </div>
          ) : clockStep === 'submitting' ? (
            <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
              <p className="text-sm font-medium text-indigo-900">
                Validation du QR Code et enregistrement en cours...
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {!hasScheduledToday && (
                <div className="rounded-xl border border-[#0369A1]/20 bg-[#E8F0FA] px-4 py-3 text-sm font-medium text-[#043B7E]">
                  Vous n’avez pas d’horaire de cours programmé actuellement.
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleStartClock('check_in')}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  <MapPin className="h-4 w-4" />
                  Pointer mon arrivée
                </button>
                <button
                  type="button"
                  onClick={() => handleStartClock('check_out')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#166534]"
                >
                  <MapPin className="h-4 w-4" />
                  Pointer mon départ
                </button>
              </div>
            </div>
          )}
        </section>

        {/* SECTION MES COURS (DOMAINE + HORAIRES FIXES) */}
        </>
        )}
        {activeSection === 'cours' && (
          <div className="mt-8 space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Domaine enseigné
                  </p>
                  {loadingStats ? (
                    <div className="mt-1.5 h-6 w-48 animate-pulse rounded bg-slate-200" />
                  ) : (
                    <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                      {user?.specialty || 'Non renseigné'}
                    </h3>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">
                Horaires fixés ({loadingStats ? '...' : upcomingSessions.length})
              </h3>

              {loadingStats ? (
                <div className="mt-4 space-y-3 animate-pulse">
                  <div className="h-10 rounded-lg bg-slate-100" />
                  <div className="h-10 rounded-lg bg-slate-100" />
                  <div className="h-10 rounded-lg bg-slate-100" />
                </div>
              ) : upcomingSessions.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  Aucun horaire fixé pour le moment.
                </p>
              ) : (
                <>
                  {/* Mobile Cards (Mes cours) */}
                  <div className="mt-4 space-y-3 lg:hidden">
                    {upcomingSessions.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                      >
                        <p className="text-sm font-semibold capitalize text-slate-900">
                          {new Date(s.session_date).toLocaleDateString(
                            'fr-FR',
                            {
                              weekday: 'long',
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            },
                          )}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-700">
                            {s.start_time} – {s.end_time}
                          </span>
                          {s.room?.name ? (
                            <span className="inline-flex items-center rounded-md bg-[#E8F0FA] px-2.5 py-0.5 font-semibold text-[#043B7E]">
                              {s.room.name}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table (Mes cours) */}
                  <div className="mt-4 hidden max-h-[60vh] overflow-y-auto lg:block">
                    <table className="w-full text-left text-sm">
                      <thead className="sticky top-0 z-10 bg-white">
                      <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <th className="pb-3 pr-4">Date / Jour</th>
                        <th className="pb-3 pr-4">Horaires</th>
                        <th className="pb-3">Salle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {upcomingSessions.map((s) => (
                        <tr key={s.id}>
                          <td className="py-3.5 pr-4 font-medium capitalize text-slate-900">
                            {new Date(s.session_date).toLocaleDateString(
                              'fr-FR',
                              {
                                weekday: 'long',
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              },
                            )}
                          </td>
                          <td className="py-3.5 pr-4 font-semibold text-slate-700">
                            {s.start_time} – {s.end_time}
                          </td>
                          <td className="py-3.5 text-slate-700">
                            {s.room?.name ? (
                              <span className="inline-flex items-center rounded-md bg-[#E8F0FA] px-2.5 py-0.5 text-xs font-semibold text-[#043B7E]">
                                {s.room.name}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              )}
            </section>
          </div>
        )}

        {/* HISTORIQUE RECENT + RAPPORT PDF */}
        {activeSection === 'presences' && (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900">
              Mes dernières présences
            </h3>
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDownloadMyPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {downloadingPdf
                ? 'Génération...'
                : 'Télécharger mon rapport PDF'}
            </button>
          </div>

          {loadingStats ? (
            <div className="mt-4 space-y-3 animate-pulse">
              <div className="h-10 rounded-lg bg-slate-100" />
              <div className="h-10 rounded-lg bg-slate-100" />
              <div className="h-10 rounded-lg bg-slate-100" />
            </div>
          ) : recentAttendances.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Aucun pointage enregistré pour le moment.
            </p>
          ) : (
            <>
              {/* Mobile Cards (Mes présences) */}
              <div className="mt-4 space-y-3 lg:hidden">
                {recentAttendances.map((item) => {
                  const arrBadge =
                    item.status === 'unscheduled'
                      ? null
                      : ATTENDANCE_BADGES[item.status] ||
                        ATTENDANCE_BADGES.present;
                  const depBadge =
                    item.check_out_at &&
                    item.departure_status !== 'unscheduled'
                      ? DEPARTURE_BADGES[item.departure_status] ||
                        DEPARTURE_BADGES.present
                      : null;

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                    >
                      <p className="text-sm font-bold text-slate-900">
                        {new Date(item.work_date).toLocaleDateString('fr-FR')}
                      </p>

                      <div className="space-y-2 border-t border-slate-200 pt-2.5 text-xs">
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

              {/* Desktop Table (Mes présences) */}
              <div className="mt-4 hidden max-h-[60vh] overflow-y-auto lg:block">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-white">
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="pb-3 pr-4">Date</th>
                    <th className="pb-3 pr-4">Arrivée</th>
                    <th className="pb-3">Départ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentAttendances.map((item) => {
                    const arrBadge =
                      item.status === 'unscheduled'
                        ? null
                        : ATTENDANCE_BADGES[item.status] ||
                          ATTENDANCE_BADGES.present;
                    const depBadge =
                      item.check_out_at &&
                      item.departure_status !== 'unscheduled'
                        ? DEPARTURE_BADGES[item.departure_status] ||
                          DEPARTURE_BADGES.present
                        : null;

                    return (
                      <tr key={item.id}>
                        <td className="py-3.5 pr-4 font-medium text-slate-900">
                          {new Date(item.work_date).toLocaleDateString('fr-FR')}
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
        )}

        {/* DEMANDES DE CORRECTION */}
        {activeSection === 'corrections' && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">
              Demander une correction de présence
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Vous étiez présent mais vous n’avez pas pu pointer (oubli, souci
              de téléphone ou de connexion) ? Sélectionnez les anomalies
              enregistrées pour demander la correction à l’administrateur.
            </p>

            {corrFeedback.message && (
              <div
                role="alert"
                className={`mt-4 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  corrFeedback.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {corrFeedback.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{corrFeedback.message}</span>
              </div>
            )}

            {loadingStats ? (
              <div className="mt-4 space-y-3 animate-pulse">
                <div className="h-11 rounded-xl bg-slate-100" />
                <div className="h-11 rounded-xl bg-slate-100" />
              </div>
            ) : candidates.length === 0 ? (
              <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>
                  Aucune anomalie (retard ou absence) à corriger pour le moment.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmitCorrection} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Retards et absences constatés ({selectedCandidateKeys.length}{' '}
                    sélectionné{selectedCandidateKeys.length > 1 ? 's' : ''})
                  </label>
                  <div className="mt-2 max-h-60 space-y-2 overflow-y-auto pr-1">
                    {candidates.map((cand) => {
                      const checked = selectedCandidateKeys.includes(cand.key);
                      const isLate = cand.item_type === 'late';
                      return (
                        <label
                          key={cand.key}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                            checked
                              ? 'border-indigo-300 bg-indigo-50 text-indigo-950'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCandidate(cand.key)}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                          />
                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              isLate
                                ? 'bg-[#E8F0FA] text-[#0369A1]'
                                : 'bg-rose-100 text-[#B91C1C]'
                            }`}
                          >
                            {isLate ? 'Retard' : 'Absence'}
                          </span>
                          <span className="font-medium">{cand.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Explication (pourquoi le pointage n’a pas pu être fait)
                  </label>
                  <textarea
                    required
                    minLength={5}
                    rows={3}
                    value={corrReason}
                    onChange={(e) => setCorrReason(e.target.value)}
                    placeholder="Ex. J’étais bien présent en salle mais mon téléphone était déchargé / souci de scan..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={corrSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {corrSubmitting ? 'Envoi...' : 'Envoyer à l’administrateur'}
                </button>
              </form>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">
              Mes demandes envoyées ({corrections.length})
            </h3>

            {corrections.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Aucune demande envoyée pour le moment.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {corrections.map((corr) => {
                  const badge =
                    CORRECTION_BADGES[corr.status] || CORRECTION_BADGES.pending;
                  return (
                    <div
                      key={corr.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">
                          Envoyée le{' '}
                          {new Date(corr.created_at).toLocaleDateString(
                            'fr-FR',
                          )}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      {corr.items?.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {corr.items.map((it) => (
                            <li
                              key={it.id}
                              className="text-xs font-semibold text-slate-800"
                            >
                              • {it.label}
                            </li>
                          ))}
                        </ul>
                      )}

                      <p className="mt-2 text-xs text-slate-700">
                        Motif : {corr.reason}
                      </p>
                      {corr.admin_comment && (
                        <p className="mt-1.5 text-xs text-slate-500">
                          Admin : <strong>{corr.admin_comment}</strong>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
        )}
    </DashboardLayout>
  );
}
