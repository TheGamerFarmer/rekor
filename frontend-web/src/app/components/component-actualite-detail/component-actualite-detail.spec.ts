import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { ActualiteService } from '../../services/actualite.service';
import { ComponentActualiteDetail } from './component-actualite-detail';

describe('ComponentActualiteDetail', () => {
  let fixture: ComponentFixture<ComponentActualiteDetail>;
  let params: BehaviorSubject<ParamMap>;
  const article = {
    id: '507f1f77bcf86cd799439011',
    titre: 'Collecte solidaire organisée par le club',
    summary: 'Grande collecte solidaire organisée par le club !',
    image: '/images/volley2.jpg',
    date: '2026-09-15T10:00:00.000Z',
    corps: '<p>La <strong>collecte solidaire</strong> du club.</p>',
  };
  const getById = vi.fn();

  beforeEach(async () => {
    params = new BehaviorSubject(convertToParamMap({ id: article.id }));
    getById
      .mockReset()
      .mockImplementation((id: string) =>
        id === article.id ? of(article) : throwError(() => new HttpErrorResponse({ status: 404 })),
      );
    await TestBed.configureTestingModule({
      imports: [ComponentActualiteDetail],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { paramMap: params.asObservable() },
        },
        { provide: ActualiteService, useValue: { getById } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentActualiteDetail);
    fixture.detectChanges();
  });

  it('fetches and renders the publication identified by the route ID', () => {
    expect(getById).toHaveBeenCalledWith(article.id);
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Collecte solidaire organisée par le club',
    );
    expect(fixture.nativeElement.querySelector('.actualite-body strong')?.textContent).toBe(
      'collecte solidaire',
    );
    expect(fixture.nativeElement.querySelector('.banner')?.getAttribute('style')).toContain(
      '/images/volley2.jpg',
    );
    expect(fixture.nativeElement.querySelector('main app-button a')?.getAttribute('href')).toBe(
      '/actualites',
    );
  });

  it('shows a registration action for the registration publication', () => {
    const registration = {
      ...article,
      titre: 'Les inscriptions sont ouvertes !',
    };
    getById.mockReturnValue(of(registration));
    params.next(convertToParamMap({ id: 'registration-id' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Les inscriptions sont ouvertes !',
    );
    expect(fixture.nativeElement.querySelector('a[href="/inscription"]')).not.toBeNull();
  });

  it('shows a not-found page for an unknown backend publication ID', () => {
    params.next(convertToParamMap({ id: 'unknown-id' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Actualité introuvable');
    expect(fixture.nativeElement.querySelector('a[href="/actualites"]')).not.toBeNull();
  });

  it('reports server errors instead of showing a not-found result', () => {
    getById.mockReturnValue(throwError(() => new Error('Serveur indisponible')));
    params.next(convertToParamMap({ id: article.id }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Serveur indisponible',
    );
  });
});
