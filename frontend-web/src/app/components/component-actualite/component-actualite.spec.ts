import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserDetails } from '../../api/model/userDetails';
import { AuthService } from '../../services/auth.service';
import { ActualiteService } from '../../services/actualite.service';
import { type Actualite } from './actualites.data';
import { ComponentActualite } from './component-actualite';

describe('ComponentActualite', () => {
  let fixture: ComponentFixture<ComponentActualite>;
  const isAuthenticated = signal(false);
  const role = signal<UserDetails.RoleEnum | null>(null);
  const actualites = signal<Actualite[]>([]);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const load = vi.fn();
  const defaultActualites: Actualite[] = [
    {
      id: 'news-1',
      titre: 'Nouvelle règle de jeu',
      summary: 'Une nouvelle règle de jeu entre en vigueur.',
      image: '/images/volley2.jpg',
      date: '2026-09-01T10:00:00.000Z',
      corps: 'Le contenu.',
    },
    {
      id: 'news-2',
      titre: 'Collecte solidaire organisée par le club',
      summary: 'Grande collecte solidaire organisée par le club !',
      image: '/images/volley2.jpg',
      date: '2026-09-15T10:00:00.000Z',
      corps: 'Le contenu.',
    },
    {
      id: 'news-3',
      titre: 'Les inscriptions sont ouvertes !',
      summary: 'Rejoignez le club.',
      image: '/images/volley2.jpg',
      date: '2026-08-25T10:00:00.000Z',
      corps: 'Le contenu.',
    },
    {
      id: 'news-4',
      titre: 'Le club part en vacances !',
      summary: 'Rendez-vous à la rentrée.',
      image: '/images/volley2.jpg',
      date: '2026-07-10T10:00:00.000Z',
      corps: 'Le contenu.',
    },
  ];

  beforeEach(async () => {
    actualites.set([...defaultActualites]);
    loading.set(false);
    error.set(null);
    isAuthenticated.set(false);
    role.set(null);
    load.mockReset();
    await TestBed.configureTestingModule({
      imports: [ComponentActualite],
      providers: [
        { provide: AuthService, useValue: { isAuthenticated, role } },
        { provide: ActualiteService, useValue: { actualites, loading, error, load } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentActualite);
    fixture.detectChanges();
  });

  it('shows the creation link only to authenticated trainers and administrators', () => {
    const creationLink = () =>
      fixture.nativeElement.querySelector('a[href="/admin/actualites/nouveau"]');
    expect(creationLink()).toBeNull();
    isAuthenticated.set(true);
    for (const otherRole of [UserDetails.RoleEnum.Adhrent, UserDetails.RoleEnum.Capitaine]) {
      role.set(otherRole);
      fixture.detectChanges();
      expect(creationLink()).toBeNull();
    }
    role.set(UserDetails.RoleEnum.Entraineur);
    fixture.detectChanges();
    expect(creationLink()).not.toBeNull();
    role.set(UserDetails.RoleEnum.Administrateur);
    fixture.detectChanges();
    expect(creationLink()).not.toBeNull();
    isAuthenticated.set(false);
    fixture.detectChanges();
    expect(creationLink()).toBeNull();
  });

  it('loads news from the service and links to backend IDs', () => {
    expect(load).toHaveBeenCalledOnce();
    const cards = fixture.nativeElement.querySelectorAll('.news-card');
    const links = fixture.nativeElement.querySelectorAll('.news-link a');

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Actualités');
    expect(cards.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Nouvelle règle de jeu');
    expect(fixture.nativeElement.textContent).toContain('Collecte solidaire');
    expect(Array.from(links, (link: Element) => link.getAttribute('href'))).toEqual([
      '/actualites/news-1',
      '/actualites/news-2',
    ]);
    expect(cards[0].getAttribute('style')).toContain('/images/volley2.jpg');
    expect(fixture.nativeElement.querySelector('.pagination')?.textContent).toContain('1');
    expect(
      (fixture.nativeElement.querySelector('.pagination-previous button') as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (fixture.nativeElement.querySelector('.pagination-next button') as HTMLButtonElement)
        .disabled,
    ).toBe(false);
  });

  it('shows at most two news items and navigates between pages', () => {
    const additionalActualites: Actualite[] = Array.from({ length: 9 }, (_, index) => ({
      ...defaultActualites[0],
      id: `additional-${index + 1}`,
      titre: `Actualité ${index + 1}`,
    }));
    actualites.set([...defaultActualites, ...additionalActualites]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.news-card').length).toBe(2);

    const pageTwo = fixture.nativeElement.querySelector(
      '.pagination-page:nth-child(2) button',
    ) as HTMLButtonElement;
    pageTwo.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.news-card').length).toBe(2);
    expect(fixture.nativeElement.querySelector('.news-card h2')?.textContent).toContain(
      'Les inscriptions',
    );
    expect(
      fixture.nativeElement
        .querySelector('.pagination-page button[aria-current="page"]')
        ?.textContent.trim(),
    ).toBe('2');

    const previousPage = fixture.nativeElement.querySelector(
      '.pagination-previous button',
    ) as HTMLButtonElement;
    previousPage.click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement
        .querySelector('.pagination-page button[aria-current="page"]')
        ?.textContent.trim(),
    ).toBe('1');

    const nextPage = fixture.nativeElement.querySelector(
      '.pagination-next button',
    ) as HTMLButtonElement;
    nextPage.click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement
        .querySelector('.pagination-page button[aria-current="page"]')
        ?.textContent.trim(),
    ).toBe('2');

    let nextPageButton = fixture.nativeElement.querySelector(
      '.pagination-next button',
    ) as HTMLButtonElement;
    while (!nextPageButton.disabled) {
      nextPageButton.click();
      fixture.detectChanges();
      nextPageButton = fixture.nativeElement.querySelector(
        '.pagination-next button',
      ) as HTMLButtonElement;
    }

    expect(fixture.nativeElement.querySelectorAll('.news-card').length).toBe(1);
  });

  it('shows the API loading and error states', () => {
    loading.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Chargement',
    );
    loading.set(false);
    error.set('API indisponible');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'API indisponible',
    );
  });
});
