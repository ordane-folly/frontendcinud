import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatMinutesDuration } from './format';

const ARRIVAL_LABELS = {
  present: "À l'heure",
  late: 'En retard',
  absent: 'Absent',
  missing_arrival: 'Arrivée non pointée',
  corrected: "À l'heure",
};

const DEPARTURE_LABELS = {
  present: "À l'heure",
  early: 'Parti tôt',
};

function formatTime(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('fr-FR');
}

function loadLogoImage() {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = '/images/fondimage.png';
  });
}

export async function downloadAttendancePdf({
  trainerName,
  trainerSpecialty,
  subtitle,
  attendances,
  summary,
  includeTrainerColumn = false,
  filename = 'rapport-presence-cinud.pdf',
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  let y = 14;

  // 1. Logo en haut
  const logoImg = await loadLogoImage();
  if (logoImg && logoImg.naturalWidth > 0) {
    const logoWidth = 34;
    const logoHeight = (logoImg.naturalHeight / logoImg.naturalWidth) * logoWidth;
    doc.addImage(logoImg, 'PNG', marginX, y, logoWidth, logoHeight);
    y += logoHeight + 6;
  }

  // 2. Titre + Date & heure de génération
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(4, 59, 126);
  doc.text('Rapport de présences', marginX, y);

  const generatedAt = new Date().toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Généré le ${generatedAt}`, pageWidth - marginX, y, {
    align: 'right',
  });
  y += 6;

  // Ligne séparatrice
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 7;

  // 3. Infos Formateur / Périmètre
  if (trainerName) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(17, 24, 39);
    doc.text(`Formateur : ${trainerName}`, marginX, y);
    y += 5.5;

    if (trainerSpecialty) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(75, 85, 99);
      doc.text(`Domaine enseigné : ${trainerSpecialty}`, marginX, y);
      y += 6;
    }
  } else if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(75, 85, 99);
    doc.text(subtitle, marginX, y);
    y += 6;
  }

  // 4. Bloc Statistiques (3 cartes : À l'heure, Retards, Absences)
  if (summary) {
    y += 2;
    const presentCount = (summary.present ?? 0) + (summary.corrected ?? 0);
    const lateCount = summary.late ?? 0;
    const absentCount = summary.absent ?? 0;

    const cards = [
      { label: "À l'heure", value: String(presentCount), bg: [236, 253, 245], text: [21, 128, 61] },
      { label: 'Retards', value: String(lateCount), bg: [255, 241, 242], text: [185, 28, 28] },
      { label: 'Absences', value: String(absentCount), bg: [226, 232, 240], text: [30, 41, 59] },
    ];

    const gap = 4;
    const cardWidth = (pageWidth - marginX * 2 - gap * 2) / 3;
    const cardHeight = 16;

    cards.forEach((card, idx) => {
      const cardX = marginX + idx * (cardWidth + gap);
      doc.setFillColor(...card.bg);
      doc.roundedRect(cardX, y, cardWidth, cardHeight, 2.5, 2.5, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(card.label, cardX + 4, y + 5.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...card.text);
      doc.text(card.value, cardX + 4, y + 12.5);
    });

    y += cardHeight + 7;
  }

  // 5. Tableau des présences
  const head = includeTrainerColumn
    ? [['Date', 'Formateur', 'Salle', 'Arrivée', 'Départ']]
    : [['Date', 'Arrivée', 'Départ']];

  const body = attendances.map((item) => {
    let arrivalCell = formatTime(item.check_in_at);
    if (item.status === 'absent') {
      arrivalCell = 'Absent';
    } else if (item.status === 'missing_arrival') {
      arrivalCell = 'Arrivée non pointée';
    } else if (item.status !== 'unscheduled') {
      const arrLabel = ARRIVAL_LABELS[item.status] || item.status;
      const arrExtra =
        item.status === 'late' && item.late_minutes > 0
          ? ` (+${formatMinutesDuration(item.late_minutes)})`
          : '';
      arrivalCell = `${formatTime(item.check_in_at)} (${arrLabel}${arrExtra})`;
    }

    let departureCell = '—';
    if (item.check_out_at) {
      if (item.departure_status === 'unscheduled') {
        departureCell = formatTime(item.check_out_at);
      } else {
        const depLabel =
          DEPARTURE_LABELS[item.departure_status] || "À l'heure";
        const depExtra =
          item.departure_status === 'early' && item.early_departure_minutes > 0
            ? ` (-${formatMinutesDuration(item.early_departure_minutes)})`
            : '';
        departureCell = `${formatTime(item.check_out_at)} (${depLabel}${depExtra})`;
      }
    } else if (item.status === 'absent') {
      departureCell = 'Absent';
    } else {
      departureCell =
        item.departure_status === 'missing_departure'
          ? 'Départ non pointé'
          : 'En attente';
    }

    if (includeTrainerColumn) {
      return [
        formatDate(item.work_date),
        item.user?.name || '—',
        item.session?.room_name || '—',
        arrivalCell,
        departureCell,
      ];
    }

    return [formatDate(item.work_date), arrivalCell, departureCell];
  });

  autoTable(doc, {
    startY: y,
    head,
    body,
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: [4, 59, 126],
      textColor: 255,
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  doc.save(filename);
}
