import {
  CalendarDays,
  CalendarRange,
  DoorOpen,
  MapPin,
  QrCode,
  Users,
} from 'lucide-react';

export function getAdminNavItems(pendingCorrectionsCount = 0) {
  return [
    {
      label: 'Formateurs',
      to: '/admin-sgpfcinud/formateurs',
      icon: Users,
    },
    {
      label: 'Salles',
      to: '/admin-sgpfcinud/rooms',
      icon: DoorOpen,
    },
    {
      label: 'Présences',
      to: '/admin-sgpfcinud/attendances',
      icon: CalendarDays,
      badge: pendingCorrectionsCount,
    },
    {
      label: 'Planning',
      to: '/admin-sgpfcinud/planning',
      icon: CalendarRange,
    },
    {
      label: 'QR Code',
      to: '/admin-sgpfcinud/qr-code',
      icon: QrCode,
    },
    {
      label: 'Configuration',
      to: '/admin-sgpfcinud/settings',
      icon: MapPin,
    },
  ];
}
