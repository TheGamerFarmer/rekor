import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { ActualiteService } from '../../services/actualite.service';
import { ComponentActualitesAdmin } from './component-actualites-admin';

describe('ComponentActualitesAdmin', () => {
  const actualites = signal([
    {
      id: 'news-1',
      titre: 'Actualité du club',
      summary: 'Un résumé',
      corps: 'Un contenu détaillé',
      date: '2026-12-09T10:00:00.000Z',
      image: '/images/photo.jpg',
    },
  ]);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const load = vi.fn();
  const remove = vi.fn();

  beforeEach(async () => {
    loading.set(false);
    error.set(null);
    load.mockReset();
    remove.mockReset().mockReturnValue(of(undefined));
    await TestBed.configureTestingModule({
      imports: [ComponentActualitesAdmin],
      providers: [
        { provide: ActualiteService, useValue: { actualites, loading, error, load, remove } },
      ],
    }).compileComponents();
  });

  it('shows a summary without the news photo and links to creation and editing', () => {
    const fixture = TestBed.createComponent(ComponentActualitesAdmin);
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('.event-row');
    expect(load).toHaveBeenCalledOnce();
    expect(card.textContent).toContain('Actualité du club');
    expect(card.textContent).toContain('Un résumé');
    expect(card.textContent).not.toContain('Un contenu détaillé');
    expect(card.querySelector('img[src="/images/photo.jpg"]')).toBeNull();
    expect(card.querySelector('.edit-action').getAttribute('href')).toBe(
      '/admin/actualites/news-1/modifier',
    );
    expect(card.querySelector('.edit-action img[src="/icons/crayon.png"]')).not.toBeNull();
    expect(card.querySelector('.delete-action img[src="/icons/corbeille.png"]')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector(
        'a[href="/admin/actualites/nouveau?retour=administration"]',
      ),
    ).not.toBeNull();
  });

  it('shows loading and errors and handles deletion errors', () => {
    const fixture = TestBed.createComponent(ComponentActualitesAdmin);
    loading.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();
    loading.set(false);
    error.set('Liste indisponible');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Liste indisponible',
    );
    error.set(null);
    fixture.detectChanges();
    remove.mockReturnValueOnce(throwError(() => new Error('Suppression impossible')));
    fixture.nativeElement.querySelector('.delete-action').click();
    fixture.detectChanges();
    expect(remove).toHaveBeenCalledWith('news-1');
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Suppression impossible',
    );
    const pending = new Subject<void>();
    remove.mockReturnValueOnce(pending);
    fixture.nativeElement.querySelector('.delete-action').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.delete-action').disabled).toBe(true);
    pending.complete();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('.delete-action').disabled).toBe(false);
  });
});
