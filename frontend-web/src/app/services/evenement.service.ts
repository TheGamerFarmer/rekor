import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { forkJoin, map, Observable, switchMap, tap, finalize } from 'rxjs';
import { EventsService } from '../api/api/events.service';
import { GroupsService } from '../api/api/groups.service';
import { EventInput } from '../api/model/eventInput';
import type { EventDetails } from '../api/model/eventDetails';
import type { EventListItem } from '../api/model/eventListItem';
import type { ParticipantListItem } from '../api/model/participantListItem';
import {
  getDateTimeEvenement,
  type Evenement,
  type EvenementType,
} from '../components/component-evenement/evenements.data';

type EventValues = Omit<Evenement, 'id' | 'groupId' | 'participants'>;

const eventTypesToApi: Record<EvenementType, EventInput.TypeEnum> = {
  Entraînement: EventInput.TypeEnum.Entrainement,
  'Match amical': EventInput.TypeEnum.MatchAmical,
  'Match compétitif': EventInput.TypeEnum.MatchComptitif,
  Réunion: EventInput.TypeEnum.Runion,
  Autre: EventInput.TypeEnum.Autre,
};

const eventTypesFromApi: Record<EventListItem['type'], EvenementType> = {
  Entrainement: 'Entraînement',
  'Match-amical': 'Match amical',
  'Match-compétitif': 'Match compétitif',
  Réunion: 'Réunion',
  Autre: 'Autre',
};

@Injectable({ providedIn: 'root' })
export class EvenementService {
  private readonly api = inject(EventsService);
  private readonly groupsApi = inject(GroupsService);
  private readonly events = signal<Evenement[]>([]);
  readonly evenements = this.events.asReadonly();
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  /** Loads events and resolves their group identifiers to display names. */
  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.refresh()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        error: (error: unknown) => this.error.set(getEventApiErrorMessage(error)),
      });
  }

  /** Fetches the event list and replaces the local view with the API response. */
  refresh(): Observable<void> {
    return forkJoin({
      events: this.api.listEvents(),
      groups: this.groupsApi.listGroups(),
    }).pipe(
      map(({ events, groups }) =>
        events.map((event) => {
          const group = groups.find(({ id }) => id === event.group);
          return toEvenement(event, group?.name ?? event.group);
        }),
      ),
      tap((events) => {
        this.events.set(events);
        this.error.set(null);
      }),
      map(() => undefined),
    );
  }

  /** Loads a single event and resolves its group before exposing it to the UI. */
  loadEvent(id: string): Observable<Evenement> {
    return this.api.getEvent(id).pipe(
      switchMap((event) =>
        this.groupsApi.getGroup(event.group).pipe(map((group) => toEvenement(event, group.name))),
      ),
      tap((event) =>
        this.events.update((events) => [
          ...events.filter((existing) => String(existing.id) !== event.id),
          event,
        ]),
      ),
    );
  }

  /** Creates an event; the backend creates its associated group automatically. */
  add(values: EventValues): Observable<void> {
    return this.api
      .createEvent({
        date: values.date,
        duration: values.duration,
        place: values.place,
        type: eventTypesToApi[values.type],
        name: values.name,
        description: values.description,
      })
      .pipe(switchMap(() => this.refresh()));
  }

  /** Updates an event using its existing group identifier. */
  update(id: string, values: EventValues): Observable<void> {
    const current = this.findById(id);
    if (!current?.groupId) {
      throw new Error('Le groupe associé à cet événement est introuvable.');
    }

    return this.api
      .updateEvent(id, {
        ...(getDateTimeEvenement(values.date).toISOString().slice(0, 16) !==
        getDateTimeEvenement(current.date).toISOString().slice(0, 16)
          ? { date: values.date }
          : {}),
        duration: values.duration,
        place: values.place,
        type: eventTypesToApi[values.type],
        name: values.name,
        description: values.description,
        group: current.groupId,
      })
      .pipe(switchMap(() => this.refresh()));
  }

  /** Deletes an event and refreshes the displayed list after success. */
  remove(id: string): Observable<void> {
    return this.api.deleteEvent(id).pipe(switchMap(() => this.refresh()));
  }

  /** Retrieves the raw attendance records supplied by the backend. */
  getParticipants(id: string): Observable<ParticipantListItem[]> {
    return this.api.listEventParticipants(id);
  }

  /** Finds an event by its API identifier. */
  findById(id: string): Evenement | undefined {
    return this.events().find((event) => String(event.id) === id);
  }
}

function toEvenement(event: EventListItem | EventDetails, groupName: string): Evenement {
  return {
    id: event.id,
    name: event.name,
    type: eventTypesFromApi[event.type],
    date: event.date,
    duration: event.duration,
    place: event.place,
    description: event.description,
    group: groupName,
    groupId: event.group,
  };
}

export function getEventApiErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const message = error.error?.message;
    return typeof message === 'string'
      ? message
      : 'Impossible de communiquer avec le serveur des événements.';
  }

  return error instanceof Error
    ? error.message
    : 'Une erreur inattendue est survenue pendant la gestion des événements.';
}
