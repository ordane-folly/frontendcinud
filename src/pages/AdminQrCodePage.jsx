import { useCallback, useEffect, useState } from 'react';
import jsPDF from 'jspdf';
import QRCode from 'qrcode';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Lock,
  Printer,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { apiRequest } from '../services/api';
import { getAdminNavItems } from '../utils/adminNav';

export default function AdminQrCodePage() {
  const [qrCode, setQrCode] = useState(null);
  const [revokedCount, setRevokedCount] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const renderQrImage = useCallback(async (token) => {
    if (!token) {
      setQrDataUrl('');
      return;
    }

    const url = await QRCode.toDataURL(token, {
      width: 420,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
    setQrDataUrl(url);
  }, []);

  const loadQrCode = useCallback(async () => {
    try {
      const data = await apiRequest('/admin/qr-code');
      setQrCode(data?.qr_code || null);
      setRevokedCount(data?.revoked_count ?? 0);
      await renderQrImage(data?.qr_code?.token);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de charger le QR Code.',
      });
    } finally {
      setLoading(false);
    }
  }, [renderQrImage]);

  useEffect(() => {
    loadQrCode();
  }, [loadQrCode]);

  const handleRegenerate = async () => {
    setFeedback({ type: '', message: '' });
    setRegenerating(true);

    try {
      const data = await apiRequest('/admin/qr-code/regenerate', {
        method: 'POST',
      });
      setQrCode(data?.qr_code || null);
      setRevokedCount(data?.revoked_count ?? 0);
      await renderQrImage(data?.qr_code?.token);
      setConfirmRegenerate(false);
      setFeedback({
        type: 'success',
        message: data.message || 'Nouveau QR Code généré avec succès.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Impossible de générer le QR Code.',
      });
    } finally {
      setRegenerating(false);
    }
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `qr-code-presence-${qrCode?.id || 'cinud'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const loadLogoImage = () =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = '/images/fondimage.png';
    });

  const handleDownloadPdf = async () => {
    if (!qrDataUrl) return;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const logoImg = await loadLogoImage();

    let titleY = 42;
    if (logoImg && logoImg.naturalWidth > 0) {
      const logoWidth = 54;
      const logoHeight = (logoImg.naturalHeight / logoImg.naturalWidth) * logoWidth;
      doc.addImage(
        logoImg,
        'PNG',
        (pageWidth - logoWidth) / 2,
        18,
        logoWidth,
        logoHeight,
      );
      titleY = 18 + logoHeight + 16;
    }

    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text('Pointage de présence, CINUD', pageWidth / 2, titleY, {
      align: 'center',
    });

    doc.setFontSize(11);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Scannez ce QR Code depuis votre espace Formateur après validation GPS.',
      pageWidth / 2,
      titleY + 10,
      { align: 'center' },
    );

    const qrSize = 110;
    const qrX = (pageWidth - qrSize) / 2;
    const qrY = titleY + 24;

    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(qrX - 8, qrY - 8, qrSize + 16, qrSize + 16, 6, 6, 'S');
    doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    const createdLabel = qrCode?.created_at
      ? new Date(qrCode.created_at).toLocaleString('fr-FR', {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : '';
    doc.text(
      `QR Code #${qrCode?.id || ''}  ·  Généré le ${createdLabel}`,
      pageWidth / 2,
      qrY + qrSize + 22,
      { align: 'center' },
    );

    doc.save(`qr-code-presence-${qrCode?.id || 'cinud'}.pdf`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <DashboardLayout
      panelTitle="ADMIN PANEL"
      navItems={getAdminNavItems()}
      pageTitle="QR Code de pointage"
    >
      {feedback.message && (
          <div
            role="alert"
            className={`mb-6 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm print:hidden ${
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

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex animate-pulse flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              <div className="h-6 w-32 rounded-md bg-slate-200" />
              <div className="mt-4 h-5 w-48 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-56 rounded bg-slate-100" />
              <div className="mt-6 h-64 w-64 rounded-2xl bg-slate-200" />
              <div className="mt-4 h-3 w-40 rounded bg-slate-100" />
            </div>
            <div className="flex animate-pulse flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="space-y-4">
                <div className="h-5 w-44 rounded bg-slate-200" />
                <div className="h-3 w-64 rounded bg-slate-100" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="h-11 rounded-xl bg-slate-200" />
                  <div className="h-11 rounded-xl bg-slate-200" />
                </div>
                <div className="h-28 rounded-xl bg-slate-100" />
              </div>
              <div className="mt-6 h-11 rounded-xl bg-slate-200" />
            </div>
          </div>
        ) : !qrCode ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <QrCode className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Aucun QR Code généré pour le moment
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Générez le QR Code officiel de l’entreprise pour permettre aux
              formateurs de pointer leur présence après vérification GPS.
            </p>
            <button
              type="button"
              disabled={regenerating}
              onClick={handleRegenerate}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <QrCode className="h-4 w-4" />
              {regenerating ? 'Génération...' : 'Générer le QR Code'}
            </button>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#15803D] print:hidden">
                <CheckCircle2 className="h-3.5 w-3.5" />
                QR Code actif (#{qrCode.id})
              </span>

              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Pointage de présence, CINUD
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Scannez ce code depuis votre espace Formateur après validation
                GPS.
              </p>

              {qrDataUrl && (
                <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-inner">
                  <img
                    src={qrDataUrl}
                    alt="QR Code de pointage actif"
                    className="h-64 w-64 object-contain"
                  />
                </div>
              )}

              <p className="mt-4 text-xs text-slate-400">
                Généré le{' '}
                {new Date(qrCode.created_at).toLocaleString('fr-FR', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
            </section>

            <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print:hidden">
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Actions sur le QR Code
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Téléchargez ou imprimez ce QR Code pour l’afficher dans
                    l’entreprise.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                  >
                    <Download className="h-4 w-4" />
                    Télécharger (PDF)
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Printer className="h-4 w-4" />
                    Imprimer
                  </button>
                </div>

                <div className="rounded-xl border border-emerald-400 bg-white p-4 shadow-sm">
                  <div className="flex items-start gap-2.5">
                    <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
                    <div className="text-xs text-slate-700">
                      <p className="font-semibold text-slate-900">
                        Sécurité : régénération à usage exclusif
                      </p>
                      <p className="mt-1 leading-relaxed">
                        Si vous régénérez un nouveau QR Code, l’ancien QR Code
                        imprimé ou photographié deviendra{' '}
                        <strong className="text-slate-900">
                          immédiatement invalide
                        </strong>{' '}
                        : personne ne pourra confirmer sa présence avec l’ancien
                        code.
                      </p>
                      <p className="mt-2 text-slate-600">
                        Anciens QR Codes révoqués :{' '}
                        <strong className="text-slate-900">
                          {revokedCount}
                        </strong>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                {!confirmRegenerate ? (
                  <button
                    type="button"
                    onClick={() => setConfirmRegenerate(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Régénérer un nouveau QR Code
                  </button>
                ) : (
                  <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                    <p className="text-xs font-medium text-indigo-900">
                      Confirmer la régénération ? L’ancien QR Code ne
                      fonctionnera plus.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={regenerating}
                        onClick={handleRegenerate}
                        className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                      >
                        {regenerating
                          ? 'Régénération...'
                          : 'Oui, régénérer maintenant'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRegenerate(false)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
    </DashboardLayout>
  );
}
