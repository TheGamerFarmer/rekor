export type EvenementType =
  'Entraînement' | 'Match amical' | 'Match compétitif' | 'Réunion' | 'Autre';

export type ParticipantStatus = 'present' | 'absent' | 'pending';

export interface Participant {
  id: number;
  name: string;
  status: ParticipantStatus;
}

export interface Evenement {
  id: string | number;
  name: string;
  type: EvenementType;
  date: string;
  duration: number;
  place: string;
  description: string;
  group: string;
  groupId?: string;
  participants?: Participant[];
}

/** Extracts the venue name from the first segment of a complete address. */
export function getNomGymnase(adresse: string): string {
  return adresse.split(',')[0].trim();
}

/** Interprets timezone-less event dates as UTC, like event form values. */
export function getDateTimeEvenement(date: string): Date {
  const withTimezone = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(date)
    ? `${date.replace(' ', 'T')}Z`
    : date;
  const parsed = new Date(withTimezone);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Date d'événement invalide : ${date}`);
  }
  return parsed;
}

/** Returns the UTC calendar date for an event. */
export function getDateEvenement(date: string): string {
  return getDateTimeEvenement(date).toISOString().slice(0, 10);
}

/** Returns the event hour and minutes in UTC. */
export function getHeureEvenement(date: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
  return getDateTimeEvenement(date).toISOString().slice(11, 16);
}

/** Returns today's UTC calendar date. */
export function getDateDuJour(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatDuration(duration: number): string {
  if (duration < 60) return `${duration} min`;

  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes.toString().padStart(2, '0')} min`;
}

export const defaultEvenements: readonly Evenement[] = [
  {
    id: 1,
    name: 'Match amical - Gières vs Lyon',
    type: 'Match amical',
    date: '2026-10-10T18:00:00',
    duration: 90,
    place: 'Gymnase de la Plaine des sports, 1 Rue des Sports, 38610 Gières',
    description: "L'équipe A reçoit Lyon pour un match amical.",
    group: 'Equipe A',
  },
  {
    id: 2,
    name: 'Tournoi jeunes',
    type: 'Match compétitif',
    date: '2026-10-18T09:00:00',
    duration: 90,
    place: 'Gymnase de la Plaine des sports, 1 Rue des Sports, 38610 Gières',
    description: 'Une matinée de compétition et de partage pour les équipes jeunes du club.',
    group: 'Jeunes',
  },
  {
    id: 3,
    name: 'Entraînement',
    type: 'Entraînement',
    date: '2026-10-20T20:00:00',
    duration: 90,
    place: 'Gymnase de la Plaine des sports, 1 Rue des Sports, 38610 Gières',
    description: 'Séance collective hebdomadaire.',
    group: 'Tous',
  },
  {
    id: 4,
    name: 'Entraînement',
    type: 'Entraînement',
    date: '2026-11-17T20:00:00',
    duration: 90,
    place: 'Gymnase de la Plaine des sports, 1 Rue des Sports, 38610 Gières',
    description: 'Séance collective hebdomadaire.',
    group: 'Tous',
  },
  {
    id: 5,
    name: 'Entraînement jeunes',
    type: 'Entraînement',
    date: '2026-11-21T10:00:00',
    duration: 90,
    place: 'Gymnase de la Plaine des sports, 1 Rue des Sports, 38610 Gières',
    description: 'Une séance ludique pour progresser ensemble et préparer les tournois.',
    group: 'Jeunes',
  },
  {
    id: 6,
    name: 'Match - Gières vs Grenoble',
    type: 'Match compétitif',
    date: '2026-11-28T20:00:00',
    duration: 90,
    place: 'Gymnase de Grenoble, 12 Avenue des Alpes, 38000 Grenoble',
    description: "L'équipe B rencontre Grenoble pour un match.",
    group: 'Equipe B',
  },
  {
    id: 7,
    name: 'Goûter du club',
    type: 'Autre',
    date: '2026-12-05T17:00:00',
    duration: 90,
    place: 'Salle polyvalente de Gières, 2 Place de la Mairie, 38610 Gières',
    description: 'Un moment convivial pour les licenciés, les familles et les bénévoles du club.',
    group: 'Tous',
  },
];
