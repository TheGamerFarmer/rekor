import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import { ComponentEvenementDetails } from './component-evenement-details';
import { EvenementService } from '../../services/evenement.service';
import { defaultEvenements, type Evenement } from '../component-evenement/evenements.data';

describe('ComponentEvenementDetails', () => {
  let fixture: ComponentFixture<ComponentEvenementDetails>;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let pendingEvent: Subject<Evenement>;

  beforeEach(async () => {
    params = new BehaviorSubject(convertToParamMap({ id: '6' }));
    pendingEvent = new Subject<Evenement>();
    await TestBed.configureTestingModule({
      imports: [ComponentEvenementDetails],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { paramMap: params.asObservable() },
        },
        {
          provide: EvenementService,
          useValue: {
            getParticipants: () =>
              of([
                { id: 'p1', event: '6', participe: true, user: 'user-1' },
                { id: 'p2', event: '6', participe: false, user: 'user-2' },
                { id: 'p3', event: '6', participe: true, user: 'user-3' },
              ]),
            loadEvent: (id: string) => {
              if (id === 'pending') {
                return pendingEvent;
              }
              const event =
                id === 'offset'
                  ? { ...defaultEvenements[0], date: '2026-11-13T01:30:00+02:00' }
                  : defaultEvenements.find((candidate) => String(candidate.id) === id);
              return event
                ? of(event)
                : throwError(() => new Error('Cet événement est introuvable.'));
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentEvenementDetails);
    fixture.detectChanges();
  });

  it('renders the event details with the formatted date and metadata', () => {
    expect(fixture.nativeElement.textContent).toContain('Match - Gières vs Grenoble');
    expect(fixture.nativeElement.textContent).toContain('28/11/2026');
    expect(fixture.nativeElement.textContent).toContain('20:00');
    expect(fixture.nativeElement.textContent).toContain('Durée : 1 h 30 min');
    const time = fixture.nativeElement.querySelector('img[src="/icons/horloge.png"]').parentElement;
    const duration = time.nextElementSibling;
    expect(duration.textContent).toContain('Durée : 1 h 30 min');
    expect(duration.querySelector('img[src="/icons/sablier.svg"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Gymnase de Grenoble');
    expect(fixture.nativeElement.querySelector('.back-button a')?.getAttribute('href')).toBe(
      '/evenements',
    );
    expect(fixture.nativeElement.textContent).toContain('2 présent(s) · 1 absent(s)');
    expect(fixture.nativeElement.textContent).not.toContain('Je participe');
    expect(fixture.nativeElement.textContent).not.toContain('Je ne participe pas');
  });

  it.each([
    [0, '0 min'],
    [59, '59 min'],
    [60, '1 h'],
    [61, '1 h 01 min'],
    [90, '1 h 30 min'],
    [120, '2 h'],
  ])('formats a duration of %i minutes as %s', (minutes, expected) => {
    params.next(convertToParamMap({ id: 'pending' }));
    pendingEvent.next({ ...defaultEvenements[0], duration: minutes });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(`Durée : ${expected}`);
  });

  it('shows a fallback for an unknown event ID', () => {
    params.next(convertToParamMap({ id: '999' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Événement introuvable');
    expect(fixture.nativeElement.textContent).toContain('Cet événement est introuvable.');
  });

  it('displays the date and time without a timezone label for an event with an offset', () => {
    params.next(convertToParamMap({ id: 'offset' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('12/11/2026');
    expect(fixture.nativeElement.textContent).toContain('23:30');
    expect(fixture.nativeElement.textContent).not.toContain('UTC');
  });

  it('shows a fallback when the route has no ID parameter', () => {
    params.next(convertToParamMap({}));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Événement introuvable');
    expect(fixture.nativeElement.textContent).toContain(
      'Cet événement n’existe pas ou n’est plus disponible.',
    );
    expect(fixture.nativeElement.querySelector('a[href="/evenements"]')).not.toBeNull();
  });

  it('shows the loading state until the event request completes', () => {
    params.next(convertToParamMap({ id: 'pending' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Chargement de l’événement');
    expect(fixture.nativeElement.textContent).toContain(
      'Récupération des informations depuis le serveur.',
    );
    expect(fixture.nativeElement.querySelector('a[href="/evenements"]')).toBeNull();

    pendingEvent.next(defaultEvenements[0]);
    pendingEvent.complete();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(defaultEvenements[0].name);
    expect(fixture.nativeElement.textContent).not.toContain('Chargement de l’événement');
  });

  it('shows a fallback for a non-numeric event ID', () => {
    params.next(convertToParamMap({ id: 'invalid' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Événement introuvable');
  });
});
