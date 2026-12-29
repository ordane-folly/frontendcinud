import { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Camera, FileUp, XCircle } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

async function convertPdfFirstPageToImageFile(pdfFile) {
  const arrayBuffer = await pdfFile.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2.5 });

  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  const context = canvas.getContext('2d');
  await page.render({ canvasContext: context, viewport }).promise;

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  );
  return new File([blob], 'qr-page.png', { type: 'image/png' });
}

export default function QrScanner({ onScanSuccess, onCancel }) {
  const rawId = useId();
  const containerId = `qr-reader-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);
  const handledRef = useRef(false);

  const [cameraError, setCameraError] = useState('');
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    let active = true;
    const html5QrCode = new Html5Qrcode(containerId);
    scannerRef.current = html5QrCode;

    async function startCamera() {
      try {
        await html5QrCode.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText) => {
            if (handledRef.current) return;
            handledRef.current = true;
            try {
              if (html5QrCode.isScanning) {
                await html5QrCode.stop();
              }
            } catch {
              // Ignore stop errors after successful scan.
            }
            onScanSuccess(decodedText);
          },
          () => {
            // Ignore per-frame decode misses.
          },
        );
        if (active) {
          setStarting(false);
        }
      } catch {
        if (active) {
          setStarting(false);
          setCameraError(
            "Impossible d'accéder à la caméra. Vérifiez les permissions ou importez le fichier PDF du QR Code ci-dessous.",
          );
        }
      }
    }

    startCamera();

    return () => {
      active = false;
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
        } catch {
          // Ignore cleanup errors.
        }
      }
    };
  }, [containerId, onScanSuccess]);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !scannerRef.current) return;

    setCameraError('');
    try {
      if (scannerRef.current.isScanning) {
        await scannerRef.current.stop();
      }

      const isPdf =
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf');
      const scanTarget = isPdf
        ? await convertPdfFirstPageToImageFile(file)
        : file;

      const decodedText = await scannerRef.current.scanFile(scanTarget, true);
      if (!handledRef.current) {
        handledRef.current = true;
        onScanSuccess(decodedText);
      }
    } catch {
      setCameraError(
        "Aucun QR Code valide détecté dans ce fichier. Réessayez avec le PDF téléchargé depuis l'Admin.",
      );
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Camera className="h-4 w-4 text-indigo-600" />
          Scanner le QR Code de l’entreprise
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
        >
          <XCircle className="h-4 w-4" />
          Annuler
        </button>
      </div>

      {cameraError && (
        <div className="rounded-xl border border-[#0369A1]/20 bg-[#E8F0FA] px-3.5 py-2.5 text-xs font-medium text-[#043B7E]">
          {cameraError}
        </div>
      )}

      <div className="relative mx-auto max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
        {starting && !cameraError && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-gradient-to-b from-[#0A1324] to-[#111D35] px-6 text-center">
            <div className="relative flex h-16 w-16 items-center justify-center">
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-[#6EA8F7]/25 border-t-[#6EA8F7]" />
              <Camera className="h-6 w-6 animate-pulse text-[#EFBD26]" />
            </div>
            <p className="mt-4 text-sm font-bold text-white">
              Ouverture de la caméra en cours...
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Autorisez l’accès à la caméra si votre navigateur vous le demande.
            </p>
          </div>
        )}

        <div
          id={containerId}
          className={starting && !cameraError ? 'min-h-[240px]' : ''}
        />
      </div>

      <div className="flex flex-col items-center gap-2 pt-1">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf,image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <FileUp className="h-4 w-4 text-indigo-600" />
          Importer le PDF du QR Code (test PC)
        </button>
      </div>
    </div>
  );
}
