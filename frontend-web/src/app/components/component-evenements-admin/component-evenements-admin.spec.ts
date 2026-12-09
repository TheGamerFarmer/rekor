import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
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
  let events = signal(createTestEvenements());

  beforeEach(async () => {
    events = signal(createTestEvenements());
    remove = vi.fn(() => of(undefined));
    await TestBed.configureTestingModule({
      imports: [ComponentEvenementsAdmin],
      providers: [
        {
          provide: EvenementService,
          useValue: {
            evenements: events,
            loading: signal(false),
            error: signal(null),
            load: vi.fn(),
            getParticipants: () =>
              of([
                { id: 'p1', event: 'event', participe: true, user: 'user1' },
                { id: 'p2', event: 'event', participe: false, user: 'user2' },
              ]),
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

  it('displays the event duration', () => {
    events.set([
      { ...createTestEvenements()[0], date: `${dateRelativeToToday(1)}T20:00`, duration: 75 },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.event-date').textContent).toContain(
      'Durée : 75 min',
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
    expect(fixture.nativeElement.textContent).toContain('01:30 UTC');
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
});
