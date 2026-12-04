import type { AdminEventDto, EventAgendaItem } from '@/hooks/useAdminEvents';
import { plainTextToRichHtml } from '@/lib/rich-text';
import type { RichTextTemplate } from '@/components/admin/RichTextEditor';

export const EVENT_CATEGORIES = [
  'Storytelling & Art',
  'Sensory Play',
  'Parenting Talk',
  'Wooden Craft',
  'Book Club',
];

export const EVENT_SECTIONS = [
  { id: 'ev-basic', label: 'Event Information' },
  { id: 'ev-agenda', label: 'Agenda & Schedule' },
  { id: 'ev-tickets', label: 'Tickets & Distribution' },
];

export const EVENT_DESCRIPTION_TEMPLATES: RichTextTemplate[] = [
  {
    label: 'Storytelling & Craft',
    html: '<h2>About This Workshop</h2><p>Join our cozy weekend storytelling &amp; hands-on craft session at BabyShalls Boutique Malang.</p><h3>What Children Will Experience</h3><ul><li>Interactive read-aloud session with curated picture books</li><li>Guided wooden or paper craft project to take home</li><li>Complimentary light snack &amp; reading corner access</li></ul>',
  },
  {
    label: 'Sensory Play Session',
    html: '<h2>Sensory Play Exploration</h2><p>An intimate small-group sensory session designed for toddlers to explore textures, colors, and open-ended wooden materials safely.</p><h3>Parent &amp; Child Benefits</h3><ul><li>Supports fine-motor and tactile development</li><li>Materials sanitized and facilitator-guided throughout</li></ul>',
  },
];

export interface EventEditorFormState {
  title: string;
  category: string;
  speaker: string;
  ageRecommendation: string;
  description: string;
  agenda: EventAgendaItem[];
  bannerImages: string[];
  eventDate: string;
  timeString: string;
  location: string;
  price: string;
  quota: string;
  broadcastEmail: boolean;
}

export function buildInitialEventState(editingEvent?: AdminEventDto | null): EventEditorFormState {
  if (!editingEvent) {
    return {
      title: '',
      category: 'Storytelling & Art',
      speaker: '',
      ageRecommendation: '3–6 years',
      description: '',
      agenda: [
        { time: '10:00', activity: 'Registration & check-in' },
        { time: '10:15', activity: 'Story time & main activity' },
      ],
      bannerImages: ['/images/event-craft.jpg'],
      eventDate: '',
      timeString: '10:00 - 12:00 WIB',
      location: 'BabyShalls Boutique, Citraland Puncak Tidar Blok HH-26, Malang',
      price: '0',
      quota: '20',
      broadcastEmail: false,
    };
  }

  return {
    title: editingEvent.title,
    category: editingEvent.category || 'Storytelling & Art',
    speaker: editingEvent.speaker || '',
    ageRecommendation: editingEvent.ageRecommendation || '',
    description: editingEvent.description ? plainTextToRichHtml(editingEvent.description) : '',
    agenda:
      Array.isArray(editingEvent.agenda) && editingEvent.agenda.length > 0
        ? editingEvent.agenda
        : [{ time: '10:00', activity: 'Registration & check-in' }],
    bannerImages: editingEvent.bannerImage
      ? [editingEvent.bannerImage]
      : ['/images/event-craft.jpg'],
    eventDate: editingEvent.eventDate
      ? new Date(editingEvent.eventDate).toISOString().slice(0, 10)
      : '',
    timeString: editingEvent.timeString || '10:00 - 12:00 WIB',
    location: editingEvent.location || 'BabyShalls Boutique Malang',
    price: String(editingEvent.price ?? 0),
    quota: String(editingEvent.quota ?? 20),
    broadcastEmail: false,
  };
}

