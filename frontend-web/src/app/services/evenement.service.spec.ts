import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { EventsService } from '../api/api/events.service';
import { GroupsService } from '../api/api/groups.service';
import { EventInput } from '../api/model/eventInput';
import { EvenementService, getEventApiErrorMessage } from './evenement.service';
import type { Evenement } from '../components/component-evenement/evenements.data';

const apiEvent = {
  id: 'event-1',
  name: 'Événement spécial',
  type: 'Match-amical' as const,
  date: '2026-12-20T14:00:00.000Z',
  duration: 90,
  place: 'Gymnase test, 1 Rue Test, Gières',
  description: 'Description test',
  group: 'group-1',
};

const apiGroup = { id: 'group-1', name: 'Seniors', owner: 'user-1' };

const eventValues: Omit<Evenement, 'id' | 'groupId' | 'participants'> = {
  name: 'Événement spécial',
  type: 'Match amical',
  date: '2026-12-20T14:00:00.000Z',
  duration: 90,
  place: 'Gymnase test, 1 Rue Test, Gières',
  description: 'Description test',
  group: 'Seniors',
};

describe('EvenementService', () => {
  let eventsApi: {
    createEvent: ReturnType<typeof vi.fn>;
    deleteEvent: ReturnType<typeof vi.fn>;
    getEvent: ReturnType<typeof vi.fn>;
    listEventParticipants: ReturnType<typeof vi.fn>;
    listEvents: ReturnType<typeof vi.fn>;
    updateEvent: ReturnType<typeof vi.fn>;
  };
  let groupsApi: {
    getGroup: ReturnType<typeof vi.fn>;
    listGroups: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    eventsApi = {
      createEvent: vi.fn(() => of(undefined)),
      deleteEvent: vi.fn(() => of(undefined)),
      getEvent: vi.fn(() => of(apiEvent)),
      listEventParticipants: vi.fn(() => of([])),
      listEvents: vi.fn(() => of([apiEvent])),
      updateEvent: vi.fn(() => of(undefined)),
    };
    groupsApi = {
      getGroup: vi.fn(() => of(apiGroup)),
      listGroups: vi.fn(() => of([apiGroup])),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: EventsService, useValue: eventsApi },
        { provide: GroupsService, useValue: groupsApi },
      ],
    });
  });

  it('loads events from the API and resolves their display group names', () => {
    const service = TestBed.inject(EvenementService);
    service.load();

    expect(service.evenements()).toEqual([
      {
        ...apiEvent,
        type: 'Match amical',
        group: 'Seniors',
        groupId: 'group-1',
      },
    ]);
  });

  it('uses the group identifier when the group is absent from the list', () => {
    groupsApi.listGroups.mockReturnValue(of([]));
    const service = TestBed.inject(EvenementService);

    service.load();

    expect(service.evenements()[0]).toMatchObject({ group: 'group-1', groupId: 'group-1' });
  });

  it('creates events using the backend event type and required duration', () => {
    const service = TestBed.inject(EvenementService);
    let completed = false;

    service.add(eventValues).subscribe(() => (completed = true));

    expect(completed).toBe(true);
    expect(eventsApi.createEvent).toHaveBeenCalledWith({
      date: eventValues.date,
      duration: 90,
      place: eventValues.place,
      type: EventInput.TypeEnum.MatchAmical,
      name: eventValues.name,
      description: eventValues.description,
    });
  });

  it('sends the updated date and time together with the associated group ID', () => {
    const service = TestBed.inject(EvenementService);
    service.load();

    service.update('event-1', { ...eventValues, date: '2026-12-21T15:30:00.000Z' }).subscribe();

    expect(eventsApi.updateEvent).toHaveBeenCalledWith('event-1', {
      date: '2026-12-21T15:30:00.000Z',
      duration: 90,
      place: eventValues.place,
      type: EventInput.TypeEnum.MatchAmical,
      name: eventValues.name,
      description: eventValues.description,
      group: 'group-1',
    });
  });

  it('sends a changed time even if the date is unchanged', () => {
    const service = TestBed.inject(EvenementService);
    service.load();

    service.update('event-1', { ...eventValues, date: '2026-12-20T15:30:00.000Z' }).subscribe();

    expect(eventsApi.updateEvent.mock.calls[0][1]).toHaveProperty(
      'date',
      '2026-12-20T15:30:00.000Z',
    );
  });

  it('propagates backend errors when a changed date and time are rejected', () => {
    eventsApi.updateEvent.mockImplementation(() =>
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Date invalide' } })),
    );
    const service = TestBed.inject(EvenementService);
    service.load();
    let receivedError: unknown;

    service.update('event-1', { ...eventValues, date: '2026-12-20T15:30:00.000Z' }).subscribe({
      error: (error: unknown) => (receivedError = error),
    });

    expect(receivedError).toBeInstanceOf(HttpErrorResponse);
    expect(eventsApi.listEvents).toHaveBeenCalledTimes(1);
  });

  it('omits an unchanged date to preserve the event time', () => {
    const service = TestBed.inject(EvenementService);
    service.load();

    service.update('event-1', eventValues).subscribe();

    expect(eventsApi.updateEvent.mock.calls[0][1]).not.toHaveProperty('date');
  });

  it('omits a date representing the same UTC minute with a different offset', () => {
    eventsApi.listEvents.mockReturnValue(of([{ ...apiEvent, date: '2026-12-20T16:00:30+02:00' }]));
    const service = TestBed.inject(EvenementService);
    service.load();

    service.update('event-1', eventValues).subscribe();

    expect(eventsApi.updateEvent.mock.calls[0][1]).not.toHaveProperty('date');
  });

  it('rejects updates when the event or its associated group cannot be found', () => {
    const service = TestBed.inject(EvenementService);

    expect(() => service.update('unknown', eventValues)).toThrow(
      'Le groupe associé à cet événement est introuvable.',
    );
    expect(eventsApi.updateEvent).not.toHaveBeenCalled();
  });

  it('deletes an event through the API and reloads the list', () => {
    const service = TestBed.inject(EvenementService);

    service.remove('event-1').subscribe();

    expect(eventsApi.deleteEvent).toHaveBeenCalledWith('event-1');
    expect(eventsApi.listEvents).toHaveBeenCalledTimes(1);
  });

  it('loads event details and resolves their group', () => {
    const service = TestBed.inject(EvenementService);

    service.loadEvent('event-1').subscribe((event) => {
      expect(event).toMatchObject({
        id: 'event-1',
        name: 'Événement spécial',
        group: 'Seniors',
        groupId: 'group-1',
      });
    });
    expect(eventsApi.getEvent).toHaveBeenCalledWith('event-1');
    expect(groupsApi.getGroup).toHaveBeenCalledWith('group-1');
  });

  it('replaces previously loaded details for the same event', () => {
    const service = TestBed.inject(EvenementService);
    service.load();
    eventsApi.getEvent.mockReturnValue(of({ ...apiEvent, name: 'Nom actualisé' }));

    service.loadEvent('event-1').subscribe();

    expect(service.evenements()).toHaveLength(1);
    expect(service.findById('event-1')?.name).toBe('Nom actualisé');
  });

  it('surfaces event list failures instead of substituting local defaults', () => {
    eventsApi.listEvents.mockImplementation(() =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: { message: 'Connexion requise' },
          }),
      ),
    );

    const service = TestBed.inject(EvenementService);
    service.load();

    expect(service.evenements()).toEqual([]);
    expect(service.error()).toBe('Connexion requise');
    expect(service.loading()).toBe(false);
  });

  it('returns appropriate messages for HTTP, standard and unknown errors', () => {
    expect(
      getEventApiErrorMessage(new HttpErrorResponse({ error: { message: 'Erreur API' } })),
    ).toBe('Erreur API');
    expect(getEventApiErrorMessage(new HttpErrorResponse({ error: {} }))).toBe(
      'Impossible de communiquer avec le serveur des événements.',
    );
    expect(getEventApiErrorMessage(new Error('Erreur locale'))).toBe('Erreur locale');
    expect(getEventApiErrorMessage(null)).toBe(
      'Une erreur inattendue est survenue pendant la gestion des événements.',
    );
  });
});
