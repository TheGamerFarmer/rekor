import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { ComponentAccueil } from './component-accueil';
import { EvenementService } from '../../services/evenement.service';
import {
  defaultEvenements,
  type Evenement,
  type EvenementType,
} from '../component-evenement/evenements.data';
import { dateRelativeToToday } from '../component-evenement/evenements.test-data';

describe('ComponentAccueil', () => {
  let fixture: ComponentFixture<ComponentAccueil>;
  let page: HTMLElement;
  let events: ReturnType<typeof signal<Evenement[]>>;
  let loading: ReturnType<typeof signal<boolean>>;
  let error: ReturnType<typeof signal<string | null>>;
  let load: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    events = signal<Evenement[]>([]);
    loading = signal(false);
    error = signal<string | null>(null);
    load = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ComponentAccueil],
      providers: [
        provideRouter([]),
        { provide: EvenementService, useValue: { evenements: events, loading, error, load } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentAccueil);
    fixture.detectChanges();
    page = fixture.nativeElement as HTMLElement;
  });

  it('renders the home banner with the next match', () => {
    expect(fixture.componentInstance).toBeTruthy();
    expect(page.querySelector('.banner')?.id).toBe('accueil');
    expect(page.querySelector('app-component-banner h1')?.textContent).toContain('Gières vs Lyon');
    expect(page.querySelector('app-component-banner h1')?.textContent).toContain('10 octobre');
    expect(page.querySelector('app-component-banner .match-strip')).not.toBeNull();
  });

  it('renders links to the club sections', () => {
    const links = Array.from(page.querySelectorAll<HTMLAnchorElement>('.feature-card'));

    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/inscription',
      '/evenements',
      '/regles',
      '/actualites',
      '/presentation-club',
    ]);
    expect(links.map((link) => link.querySelector('h3')?.textContent?.trim())).toEqual([
      'Inscription',
      'Événements',
      'Règles du jeu',
      'Actualités',
      'Le club',
    ]);
  });

  it('renders upcoming events and the link to all events', () => {
    events.set([
      { ...defaultEvenements[2], date: `${dateRelativeToToday(3)}T20:00:00` },
      { ...defaultEvenements[0], date: `${dateRelativeToToday(1)}T18:00:00` },
      { ...defaultEvenements[1], date: `${dateRelativeToToday(2)}T09:00:00` },
      { ...defaultEvenements[6], date: `${dateRelativeToToday(-1)}T17:00:00` },
    ]);
    fixture.detectChanges();
    const appointments = page.querySelector('#rendez-vous');
    const cards = appointments?.querySelectorAll('.evenement-card');

    expect(load).toHaveBeenCalledOnce();
    expect(appointments?.querySelector('a')?.getAttribute('href')).toBe('/evenements');
    expect(cards?.length).toBe(2);
    expect(cards?.[0].getAttribute('href')).toBe('/evenements/1');
    expect(cards?.[1].getAttribute('href')).toBe('/evenements/2');
    expect(cards?.[0].querySelector('h3')?.textContent).toContain('Match amical - Gières vs Lyon');
    expect(cards?.[1].querySelector('h3')?.textContent).toContain('Tournoi jeunes');
    expect(cards?.[0].querySelector('.tag')?.textContent).toContain('Match amical');
    expect(cards?.[0].textContent).toContain('18:00');
    expect(cards?.[0].textContent).toContain('1 h 30 min');
    expect(cards?.[0].textContent).toContain(defaultEvenements[0].place);
    expect(cards?.[0].textContent).toContain(
      new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(
        new Date(`${dateRelativeToToday(1)}T18:00:00Z`),
      ),
    );
    expect(
      Array.from(cards![0].querySelectorAll('p img')).map((img) => img.getAttribute('src')),
    ).toEqual([
      '/icons/calendrier.png',
      '/icons/horloge.png',
      '/icons/sablier.png',
      '/icons/map.png',
    ]);
    expect(cards?.[0].textContent).not.toContain(defaultEvenements[0].description);
  });

  it('navigates to the selected event details when a card is clicked', () => {
    events.set([{ ...defaultEvenements[0], date: '2999-01-01T18:00:00' }]);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    page.querySelector<HTMLAnchorElement>('.evenement-card')?.click();

    expect(navigate).toHaveBeenCalledOnce();
    expect(navigate.mock.calls[0][0].toString()).toBe('/evenements/1');
  });

  it('uses the UTC date and chronological order when event offsets cross midnight', () => {
    events.set([
      { ...defaultEvenements[0], date: `${dateRelativeToToday(0)}T00:30:00+02:00` },
      { ...defaultEvenements[1], date: `${dateRelativeToToday(0)}T12:00:00Z` },
      { ...defaultEvenements[2], date: `${dateRelativeToToday(-1)}T23:30:00-02:00` },
    ]);
    fixture.detectChanges();

    const cards = page.querySelectorAll('.evenement-card');
    expect(cards.length).toBe(2);
    expect(cards[0].querySelector('h3')?.textContent).toContain(defaultEvenements[2].name);
    expect(cards[0].textContent).toContain('01:30');
    expect(cards[1].querySelector('h3')?.textContent).toContain(defaultEvenements[1].name);
  });

  it.each<[EvenementType, string, string]>([
    ['Match amical', 'blue', '/icons/trophee.png'],
    ['Match compétitif', 'yellow', '/icons/trophee.png'],
    ['Entraînement', 'blue', '/icons/volleyball.png'],
    ['Réunion', 'yellow', '/icons/idee.png'],
    ['Autre', 'blue', '/icons/calendrier.png'],
  ])('uses the icon and badge for %s', (type, color, icon) => {
    events.set([{ ...defaultEvenements[0], type, date: `${dateRelativeToToday(0)}T12:00:00` }]);
    fixture.detectChanges();

    const card = page.querySelector('.evenement-card');
    expect(card?.querySelector('.tag')?.textContent).toContain(type);
    expect(card?.querySelector('.tag')?.classList.contains(`${color}-tag`)).toBe(true);
    expect(card?.querySelector('.evenement-badge')?.classList.contains(color)).toBe(true);
    expect(card?.querySelector('.evenement-badge img')?.getAttribute('src')).toBe(icon);
  });

  it('displays loading, errors, and an empty state without stale cards', () => {
    events.set([{ ...defaultEvenements[0], date: '2999-01-01T18:00:00' }]);
    loading.set(true);
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('Chargement');
    expect(page.querySelector('.evenement-card')).toBeNull();

    loading.set(false);
    error.set('Erreur de chargement');
    fixture.detectChanges();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Erreur de chargement');
    expect(page.querySelector('.evenement-card')).toBeNull();

    error.set(null);
    events.set([]);
    fixture.detectChanges();
    expect(page.querySelector('#rendez-vous')?.textContent).toContain(
      "Aucun événement n'est prévu",
    );
  });
});
