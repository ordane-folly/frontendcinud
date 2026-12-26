import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileWarning,
  MapPin,
  Pencil,
  QrCode,
  Users,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { apiRequest } from '../services/api';
import { getAdminNavItems } from '../utils/adminNav';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    total_formateurs: 0,
    active_formateurs: 0,
    presents_aujourd_hui: 0,
    retards_aujourd_hui: 0,
    corrections_en_attente: 0,
  });
  const [companySettings, setCompanySettings] = useState(null);
  const [qrStatus, setQrStatus] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const [overviewData, settingsData, qrData] = await Promise.all([
        apiRequest('/admin/overview'),
        apiRequest('/admin/settings'),
        apiRequest('/admin/qr-code'),
      ]);

      if (overviewData?.stats) {
        setStats(overviewData.stats);
      }
      if (settingsData?.settings) {
        setCompanySettings(settingsData.settings);
      }
      if (qrData) {
        setQrStatus(qrData.qr_code || null);
      }
      setError('');
    } catch (err) {
      setError(err.message || 'Erreur lors du chargement du tableau de bord.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const statCards = [
    {
      label: 'Formateurs inscrits',
      value: stats.total_formateurs,
      icon: Users,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Présents aujourd’hui',
      value: stats.presents_aujourd_hui,
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Retards aujourd’hui',
      value: stats.retards_aujourd_hui,
      icon: Clock,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Corrections en attente',
      value: stats.corrections_en_attente,
      icon: FileWarning,
      accent: 'bg-rose-50 text-rose-600',
    },
  ];

  return (
    <DashboardLayout
      panelTitle="ADMIN PANEL"
      navItems={getAdminNavItems(stats.corrections_en_attente)}
      pageTitle="Tableau de bord"
      headerAction={
        <Link
          to="/admin/formateurs"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Users className="h-4 w-4" />
          Gérer les formateurs
        </Link>
      }
    >
      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                {label}
              </span>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${accent}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {loadingData ? '—' : value}
            </p>
          </div>
        ))}
      </div>

      {/* Cartes récapitulatives Position GPS & Périmètre + QR Code */}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Position GPS & Périmètre
                </h3>
                <p className="text-xs text-slate-500">
                  {companySettings?.company_name || 'Entreprise'}
                </p>
              </div>
            </div>

            {companySettings?.is_location_configured ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Position enregistrée
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                Non configurée
              </span>
            )}
          </div>

          {companySettings?.is_location_configured ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs">
              <div className="space-y-1">
                <p className="text-slate-600">
                  Coordonnées :{' '}
                  <span className="font-semibold text-slate-900">
                    {companySettings.latitude}, {companySettings.longitude}
                  </span>
                </p>
                <p className="text-slate-600">
                  Périmètre :{' '}
                  <span className="font-semibold text-indigo-700">
                    {companySettings.radius_meters} m
                  </span>
                  {' · '}Tolérance :{' '}
                  <span className="font-semibold text-slate-900">
                    {companySettings.late_tolerance_minutes ?? 5} min
                  </span>
                </p>
                {companySettings.google_maps_url && (
                  <a
                    href={companySettings.google_maps_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Voir sur Google Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <Link
                to="/admin/settings?edit=location"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <Pencil className="h-3.5 w-3.5" />
                Modifier
              </Link>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-amber-200 bg-amber-50/50 px-4 py-3 text-xs">
              <p className="text-amber-800">
                Enregistrez la position GPS et le périmètre de l’entreprise pour
                activer le pointage.
              </p>
              <Link
                to="/admin/settings?edit=location"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                Configurer
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <QrCode className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  QR Code de pointage
                </h3>
                <p className="text-xs text-slate-500">
                  Badge officiel de l’entreprise
                </p>
              </div>
            </div>

            {qrStatus ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Actif
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                Non généré
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs">
            <p className="text-slate-600">
              {qrStatus
                ? `QR Code #${qrStatus.id} prêt à télécharger ou régénérer.`
                : 'Générez le QR Code pour activer le scan.'}
            </p>

            <Link
              to="/admin/qr-code"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <QrCode className="h-3.5 w-3.5" />
              {qrStatus ? 'Gérer / Régénérer' : 'Générer'}
            </Link>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
