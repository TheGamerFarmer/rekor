import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject, of, throwError } from 'rxjs';
import { ComponentEvenementsAdmin } from './component-evenements-admin';
import { EvenementService } from '../../services/evenement.service';
import { type Evenement } from '../component-evenement/evenements.data';
import {
  createTestEvenements,
  dateRelativeToToday,
} from '../component-evenement/evenements.test-data';

describe('ComponentEvenementsAdmin', () => {
  let fixture: ComponentFixture<ComponentEvenementsAdmin>;
  let remove: ReturnType<typeof vi.fn>;
  let getParticipants: ReturnType<typeof vi.fn>;
  let loading = signal(false);
  let error = signal<string | null>(null);
  let events = signal(createTestEvenements());

  beforeEach(async () => {
    events = signal(createTestEvenements());
    loading = signal(false);
    error = signal<string | null>(null);
    remove = vi.fn(() => of(undefined));
    getParticipants = vi.fn(() =>
      of([
        { id: 'p1', event: 'event', participe: true, user: 'user1' },
        { id: 'p2', event: 'event', participe: false, user: 'user2' },
      ]),
    );
    await TestBed.configureTestingModule({
      imports: [ComponentEvenementsAdmin],
      providers: [
        {
          provide: EvenementService,
          useValue: {
            evenements: events,
            loading,
            error,
            load: vi.fn(),
            getParticipants,
            remove,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentEvenementsAdmin);
    fixture.detectChanges();
  });

  it('displays the administration banner and upcoming events', () => {
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Gestion des événements',
    );
    expect(fixture.nativeElement.querySelectorAll('.event-row').length).toBeGreaterThan(0);
    expect(fixture.nativeElement.textContent).toContain('20:00');
    expect(
      fixture.nativeElement.querySelector('a[href="/admin/evenements/nouveau"]'),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/admin/adherents"]')).toBeNull();
  });

  it('calls the service when deleting an event', () => {
    const deleteButton = fixture.nativeElement.querySelector('.delete-action') as HTMLButtonElement;
    deleteButton.click();

    expect(remove).toHaveBeenCalledWith(expect.any(String));
  });

  it('displays events like the public list with centered edit and delete actions', () => {
    events.set([
      {
        ...createTestEvenements()[0],
        date: `${dateRelativeToToday(1)}T20:00`,
        duration: 75,
        place: 'Gymnase de Gières',
      },
    ]);
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('.event-card');
    const meta = card.querySelector('.event-meta');
    expect(card.querySelector('.event-date').textContent).toContain(
      new Date(`${dateRelativeToToday(1)}T20:00Z`).getUTCDate().toString(),
    );
    expect(meta.textContent).toContain('20:00');
    expect(meta.textContent).toContain('1 h 15 min');
    expect(meta.querySelector('img[src="/icons/calendrier.png"]')).not.toBeNull();
    expect(meta.querySelector('img[src="/icons/sablier.png"]')).not.toBeNull();
    expect(meta.querySelector('img[src="/icons/map.png"]')).not.toBeNull();
    expect(meta.textContent).toContain('Gymnase de Gières');
    expect(card.querySelector('.edit-action img[src="/icons/crayon.png"]')).not.toBeNull();
    expect(card.querySelector('.delete-action img[src="/icons/corbeille.png"]')).not.toBeNull();
    expect(card.querySelector('.edit-action')?.getAttribute('href')).toBe(
      `/admin/evenements/${createTestEvenements()[0].id}/modifier`,
    );
    expect(card.querySelector('.event-participants strong').textContent).toContain('Participation');
  });

  it('marks long event descriptions for truncation', () => {
    events.set([
      {
        ...createTestEvenements()[0],
        date: `${dateRelativeToToday(1)}T20:00`,
        description: 'Une description longue qui doit être tronquée dans la liste des événements.',
      },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.event-description').textContent).toContain(
      'description longue',
    );
  });

  it('displays participation counts returned by the API', () => {
    const eventWithParticipants: Evenement = {
      ...createTestEvenements()[0],
      date: `${dateRelativeToToday(1)}T20:00:00`,
    };
    events.set([eventWithParticipants]);
    fixture.detectChanges();

    const participants = fixture.nativeElement.querySelector('.event-participants');
    expect(participants.textContent).toContain('Présents : 1');
    expect(participants.textContent).toContain('Absents : 1');
  });

  it('filters the administration list by event status', () => {
    const buttons = fixture.nativeElement.querySelectorAll('.event-filters button');

    buttons[1].click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Match amical - Gières vs Lyon');
    expect(fixture.nativeElement.textContent).not.toContain('Match - Gières vs Grenoble');

    buttons[0].click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Match - Gières vs Grenoble');
  });

  it('filters by UTC calendar day when offsets cross midnight', () => {
    const [first, second] = createTestEvenements();
    events.set([
      { ...first, name: 'Jour précédent', date: `${dateRelativeToToday(0)}T00:30:00+02:00` },
      { ...second, name: 'Jour courant', date: `${dateRelativeToToday(-1)}T23:30:00-02:00` },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Jour courant');
    expect(fixture.nativeElement.textContent).toContain('01:30');
    expect(fixture.nativeElement.textContent).not.toContain('UTC');
    expect(fixture.nativeElement.textContent).not.toContain('Jour précédent');

    fixture.nativeElement.querySelectorAll('.event-filters button')[1].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Jour précédent');
    expect(fixture.nativeElement.textContent).not.toContain('Jour courant');
  });

  it('shows an empty state when no events match the filter', () => {
    events.set([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.empty-state')?.textContent).toContain(
      'Aucun événement',
    );
  });

  it('displays the event loading and error states', () => {
    loading.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Chargement des événements',
    );
    expect(fixture.nativeElement.querySelector('.event-table')).toBeNull();

    loading.set(false);
    error.set('Liste indisponible');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Liste indisponible',
    );
    expect(fixture.nativeElement.querySelector('.event-table')).toBeNull();
  });

  it('displays participant loading and counts after the request completes', () => {
    const participants = new Subject<
      { id: string; event: string; participe: boolean; user: string }[]
    >();
    getParticipants.mockReturnValue(participants);
    events.set([createTestEvenements()[2]]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.event-participants')?.textContent).toContain(
      'Chargement',
    );
    participants.next([{ id: 'p1', event: 'event', participe: true, user: 'user1' }]);
    participants.complete();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.event-participants')?.textContent).toContain(
      'Présents : 1',
    );
    expect(fixture.nativeElement.querySelector('.event-participants')?.textContent).toContain(
      'Absents : 0',
    );
  });

  it('displays participant errors and defaults counts to zero', () => {
    getParticipants.mockReturnValue(throwError(() => new Error('Participants indisponibles')));
    events.set([createTestEvenements()[2]]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Participants indisponibles',
    );
    expect(fixture.nativeElement.querySelector('.event-participants')?.textContent).toContain(
      'Présents : 0',
    );
  });

  it('displays deletion errors and clears them on a subsequent attempt', () => {
    remove.mockReturnValueOnce(throwError(() => new Error('Suppression impossible')));
    const button = fixture.nativeElement.querySelector('.delete-action') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Suppression impossible',
    );
    button.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });
});
