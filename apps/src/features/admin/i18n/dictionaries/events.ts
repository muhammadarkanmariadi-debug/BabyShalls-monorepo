export const eventsEn = {
  'events.subtitle': 'Create workshops, track registrations, and check in attendees via QR ticket.',
  'events.addWorkshop': 'Create Workshop',
  'events.scanQr': 'Open QR Scanner',
  'events.attendees': 'Attendees',
  'events.archiveTitle': 'Archive Workshop',
  'events.archiveDesc': 'Archive "{{title}}"? Existing registrations and tickets will be preserved safely.',
  'events.archiveConfirm': 'Archive Workshop',
  'events.toast.archived': 'Workshop archived successfully.',
  'events.toast.archiveFailed': 'Failed to archive workshop.',
  'events.toast.saved': 'Workshop saved successfully.',
  'events.toast.saveFailed': 'Failed to save workshop.',
  'events.toast.checkedIn': 'Ticket checked in successfully.',
  'events.toast.checkInFailed': 'Check-in failed. Please verify the ticket code.',
  'events.empty': 'No workshops found.',
} as const;

export const eventsId: Record<keyof typeof eventsEn, string> = {
  'events.subtitle': 'Buat workshop, pantau pendaftaran, dan check-in peserta dengan tiket QR.',
  'events.addWorkshop': 'Buat Workshop',
  'events.scanQr': 'Buka Pemindai QR',
  'events.attendees': 'Peserta',
  'events.archiveTitle': 'Arsipkan Workshop',
  'events.archiveDesc': 'Arsipkan "{{title}}"? Data pendaftar dan tiket yang ada tetap tersimpan aman.',
  'events.archiveConfirm': 'Arsipkan Workshop',
  'events.toast.archived': 'Workshop berhasil diarsipkan.',
  'events.toast.archiveFailed': 'Gagal mengarsipkan workshop.',
  'events.toast.saved': 'Workshop berhasil disimpan.',
  'events.toast.saveFailed': 'Gagal menyimpan workshop.',
  'events.toast.checkedIn': 'Tiket berhasil di-check-in.',
  'events.toast.checkInFailed': 'Check-in gagal. Periksa kembali kode tiket.',
  'events.empty': 'Belum ada workshop.',
};

