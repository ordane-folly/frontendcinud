import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Pencil,
  Save,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { apiRequest } from '../services/api';
import { getAdminNavItems } from '../utils/adminNav';

function parseGoogleMapsInput(rawValue) {
  const value = rawValue.trim();
  if (!value) {
    return null;
  }

  // Prefer exact place pin (!3d...!4d...) over viewport center (@lat,lng), query (?q=lat,lng), or plain "lat, lng"
  const pinMatch = value.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const urlMatch = value.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  const queryMatch = value.match(
    /[?&](?:q|ll)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
  );
  const plainMatch = value.match(
    /(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)/,
  );

  const match = pinMatch || urlMatch || queryMatch || plainMatch;
  if (!match) {
    return null;
  }

  const lat = Number(match[1]);
  const lng = Number(match[2]);

  if (
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  const isUrl = /^https?:\/\//i.test(value);

  return {
    latitude: Number(lat.toFixed(7)),
    longitude: Number(lng.toFixed(7)),
    exactUrl: isUrl ? value : null,
  };
}

export default function AdminSettingsPage() {
  const [searchParams] = useSearchParams();
  const editParam = searchParams.get('edit');

  const [companyName, setCompanyName] = useState('CINUD');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [radiusMeters, setRadiusMeters] = useState(100);
  const [lateToleranceMinutes, setLateToleranceMinutes] = useState(5);
  const [isLocationConfigured, setIsLocationConfigured] = useState(false);

  const [editing, setEditing] = useState(editParam === 'location');

  const [googleMapsInput, setGoogleMapsInput] = useState('');
  const [gpsStatus, setGpsStatus] = useState('');
  const [locating, setLocating] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const applySettingsState = useCallback((s, forceEditParam) => {
    if (!s) return;
    setCompanyName(s.company_name || 'CINUD');
    setLatitude(
      s.latitude !== null && s.latitude !== undefined ? String(s.latitude) : '',
    );
    setLongitude(
      s.longitude !== null && s.longitude !== undefined
        ? String(s.longitude)
        : '',
    );
    setGoogleMapsUrl(s.google_maps_url || '');
    setRadiusMeters(s.radius_meters ?? 100);
    setLateToleranceMinutes(s.late_tolerance_minutes ?? 5);
    setIsLocationConfigured(Boolean(s.is_location_configured));

    if (!s.is_location_configured || forceEditParam === 'location') {
      setEditing(true);
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const data = await apiRequest('/admin/settings');
      applySettingsState(data?.settings, editParam);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de charger la configuration.',
      });
    } finally {
      setLoading(false);
    }
  }, [applySettingsState, editParam]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const numericLat = latitude !== '' ? Number(latitude) : null;
  const numericLng = longitude !== '' ? Number(longitude) : null;
  const hasValidCoords =
    numericLat !== null &&
    numericLng !== null &&
    !Number.isNaN(numericLat) &&
    !Number.isNaN(numericLng);

  const handleDetectLocation = () => {
    setFeedback({ type: '', message: '' });

    if (!navigator.geolocation) {
      setFeedback({
        type: 'error',
        message:
          'La géolocalisation n’est pas prise en charge par ce navigateur.',
      });
      return;
    }

    setLocating(true);
    setGpsStatus('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(7));
        const lng = Number(position.coords.longitude.toFixed(7));
        const accuracy = Math.round(position.coords.accuracy || 0);

        setLatitude(String(lat));
        setLongitude(String(lng));
        setGoogleMapsUrl('');
        setGpsStatus(`Position détectée (précision estimée : ~${accuracy} m).`);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setGpsStatus('');
        let message = 'Impossible de récupérer votre position.';
        if (err.code === 1) {
          message =
            'Accès à la localisation refusé. Autorisez la géolocalisation dans votre navigateur.';
        } else if (err.code === 3) {
          message = 'Délai dépassé lors de la détection GPS. Réessayez.';
        }
        setFeedback({ type: 'error', message });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  };

  const handleApplyGoogleMaps = () => {
    setFeedback({ type: '', message: '' });
    const parsed = parseGoogleMapsInput(googleMapsInput);

    if (!parsed) {
      setFeedback({
        type: 'error',
        message:
          'Lien Google Maps non reconnu. Collez l’adresse complète copiée depuis Google Maps.',
      });
      return;
    }

    setLatitude(String(parsed.latitude));
    setLongitude(String(parsed.longitude));
    setGoogleMapsUrl(parsed.exactUrl || '');
    setGpsStatus('Position et lien Google Maps extraits avec succès.');
    setGoogleMapsInput('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!hasValidCoords) {
      setFeedback({
        type: 'error',
        message:
          'Veuillez définir la position GPS (via Google Maps, votre position actuelle ou les champs).',
      });
      return;
    }

    setSaving(true);
    try {
      const data = await apiRequest('/admin/settings/location', {
        method: 'PUT',
        body: JSON.stringify({
          company_name: companyName.trim(),
          latitude: numericLat,
          longitude: numericLng,
          google_maps_url: googleMapsUrl || null,
          radius_meters: Number(radiusMeters),
          late_tolerance_minutes: Number(lateToleranceMinutes),
        }),
      });

      applySettingsState(data?.settings, null);
      setEditing(false);
      setGpsStatus('');
      setFeedback({
        type: 'success',
        message:
          data.message ||
          'Configuration du centre de formation enregistrée avec succès.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Erreur lors de l’enregistrement.',
      });
    } finally {
      setSaving(false);
    }
  };

  const effectiveGoogleMapsLink =
    googleMapsUrl ||
    (hasValidCoords
      ? `https://www.google.com/maps?q=${numericLat},${numericLng}`
      : null);

  return (
    <DashboardLayout
      panelTitle="ADMIN PANEL"
      navItems={getAdminNavItems()}
      pageTitle="Configuration du centre de formation"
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

      {loading ? (
        <section className="mx-auto max-w-3xl animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-slate-200" />
              <div>
                <div className="h-4 w-48 rounded bg-slate-200" />
                <div className="mt-2 h-3 w-64 rounded bg-slate-100" />
              </div>
            </div>
            <div className="h-7 w-28 rounded-md bg-slate-200" />
          </div>
          <div className="mt-6 grid gap-4 rounded-xl border border-slate-100 bg-slate-50 p-5 sm:grid-cols-2">
            {[1, 2, 3, 4].map((cell) => (
              <div key={cell}>
                <div className="h-3 w-24 rounded bg-slate-200" />
                <div className="mt-2 h-4 w-40 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Localisation, périmètre & tolérance
                </h2>
                <p className="text-xs text-slate-500">
                  Paramètres utilisés pour valider le pointage GPS des
                  formateurs.
                </p>
              </div>
            </div>

            {!editing ? (
              isLocationConfigured ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#15803D]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Centre configuré
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  Non configuré
                </span>
              )
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  loadSettings();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Voir les informations
              </button>
            )}
          </div>

          {!editing ? (
            <div className="mt-6 space-y-5">
              <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Centre de formation
                  </p>
                  <p className="mt-1 text-base font-bold text-slate-900">
                    {companyName}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Coordonnées GPS
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {isLocationConfigured
                      ? `${latitude}, ${longitude}`
                      : 'Non définies'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Périmètre autorisé
                  </p>
                  <p className="mt-1 text-sm font-semibold text-indigo-600">
                    {radiusMeters} mètres
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Tolérance de retard
                  </p>
                  <p className="mt-1 text-sm font-semibold text-indigo-600">
                    {lateToleranceMinutes} minutes
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {isLocationConfigured && effectiveGoogleMapsLink ? (
                  <a
                    href={effectiveGoogleMapsLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Voir cette position sur Google Maps
                    <ExternalLink className="h-4 w-4" />
                  </a>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                >
                  <Pencil className="h-4 w-4" />
                  {isLocationConfigured ? 'Modifier' : 'Configurer'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-6 space-y-5">
              {/* BOUTON POSITION ACTUELLE + ANIMATION RADAR */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    disabled={locating}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-70"
                  >
                    <Crosshair className="h-4 w-4" />
                    {locating
                      ? 'Détection GPS en cours...'
                      : 'Utiliser ma position actuelle'}
                  </button>

                  {gpsStatus && !locating && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                      <CheckCircle2 className="h-4 w-4" />
                      {gpsStatus}
                    </span>
                  )}
                </div>

                {locating && (
                  <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-indigo-100 bg-white py-6">
                    <div className="relative flex h-20 w-20 items-center justify-center">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400/35" />
                      <span className="absolute inline-flex h-14 w-14 animate-ping rounded-full bg-indigo-500/40 [animation-delay:250ms]" />
                      <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-white shadow-md">
                        <MapPin className="h-5 w-5 animate-bounce" />
                      </div>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      Recherche de votre position GPS...
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Capture de la latitude et de la longitude en cours
                    </p>
                  </div>
                )}
              </div>

              {/* COLLER UN LIEN GOOGLE MAPS */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <label
                  htmlFor="google-maps-import"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Coller un lien Google Maps
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="google-maps-import"
                    type="text"
                    value={googleMapsInput}
                    onChange={(e) => setGoogleMapsInput(e.target.value)}
                    placeholder="https://www.google.com/maps/place/..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    type="button"
                    onClick={handleApplyGoogleMaps}
                    className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    Appliquer
                  </button>
                </div>
              </div>

              {/* LATITUDE & LONGITUDE */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="latitude"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Latitude
                  </label>
                  <input
                    id="latitude"
                    type="number"
                    step="any"
                    required
                    value={latitude}
                    onChange={(e) => {
                      setLatitude(e.target.value);
                      setGoogleMapsUrl('');
                    }}
                    placeholder="Ex. 6.3708716"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="longitude"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Longitude
                  </label>
                  <input
                    id="longitude"
                    type="number"
                    step="any"
                    required
                    value={longitude}
                    onChange={(e) => {
                      setLongitude(e.target.value);
                      setGoogleMapsUrl('');
                    }}
                    placeholder="Ex. 2.4136826"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              {effectiveGoogleMapsLink && (
                <div>
                  <a
                    href={effectiveGoogleMapsLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Voir cette position sur Google Maps
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              {/* PÉRIMÈTRE & TOLÉRANCE DE RETARD */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="radius-meters"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Périmètre autorisé (en mètres)
                  </label>
                  <input
                    id="radius-meters"
                    type="number"
                    min={10}
                    max={5000}
                    required
                    value={radiusMeters}
                    onChange={(e) => setRadiusMeters(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[50, 100, 150, 250].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRadiusMeters(preset)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          Number(radiusMeters) === preset
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {preset} m
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="late-tolerance"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Tolérance de retard (en minutes)
                  </label>
                  <input
                    id="late-tolerance"
                    type="number"
                    min={0}
                    max={120}
                    required
                    value={lateToleranceMinutes}
                    onChange={(e) =>
                      setLateToleranceMinutes(Number(e.target.value))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <p className="mt-1.5 text-xs text-slate-500">
                    Marge accordée après l’heure de début avant d’être compté en
                    retard.
                  </p>
                </div>
              </div>

              {/* DERNIER CHAMP : NOM DU CENTRE DE FORMATION */}
              <div>
                <label
                  htmlFor="company-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Nom du centre de formation
                </label>
                <input
                  id="company-name"
                  type="text"
                  required
                  minLength={2}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ex. CINUD — Centre International du Numérique et du Digital"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Enregistrement...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Enregistrer la configuration
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    loadSettings();
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Voir les informations
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </DashboardLayout>
  );
}
