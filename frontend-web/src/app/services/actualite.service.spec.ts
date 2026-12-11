import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AssociationsService } from '../api/api/associations.service';
import { PublicationsService } from '../api/api/publications.service';
import { ASSOCIATION_NAME } from '../constants';
import { ActualiteService, getActualiteApiErrorMessage } from './actualite.service';

describe('ActualiteService', () => {
  const publication = {
    id: '507f1f77bcf86cd799439011',
    title: 'Nouvelle actualité',
    summary: 'Résumé',
    body: 'Contenu',
    date: '2026-12-01T10:00:00.000Z',
  };
  const listPublications = vi.fn();
  const getPublication = vi.fn();
  const createPublication = vi.fn();
  const updatePublication = vi.fn();
  const deletePublication = vi.fn();
  const listAssociations = vi.fn();

  beforeEach(() => {
    listPublications.mockReset().mockReturnValue(of([publication]));
    getPublication.mockReset().mockReturnValue(of(publication));
    createPublication.mockReset().mockReturnValue(of(undefined));
    updatePublication.mockReset().mockReturnValue(of(undefined));
    deletePublication.mockReset().mockReturnValue(of(undefined));
    listAssociations
      .mockReset()
      .mockReturnValue(of([{ _id: '507f1f77bcf86cd799439022', name: ASSOCIATION_NAME }]));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: PublicationsService,
          useValue: {
            listPublications,
            getPublication,
            createPublication,
            updatePublication,
            deletePublication,
          },
        },
        { provide: AssociationsService, useValue: { listAssociations } },
      ],
    });
  });

  it('loads and maps publications from the backend', () => {
    const service = TestBed.inject(ActualiteService);

    service.load();

    expect(listPublications).toHaveBeenCalledOnce();
    expect(service.actualites()).toEqual([
      {
        id: publication.id,
        titre: publication.title,
        summary: publication.summary,
        image: '/images/volley2.jpg',
        date: publication.date,
        corps: publication.body,
      },
    ]);
    expect(service.loading()).toBe(false);
    expect(service.error()).toBeNull();
  });

  it('creates a publication using its association ID', async () => {
    const service = TestBed.inject(ActualiteService);

    await new Promise<void>((resolve, reject) => {
      service
        .add({
          titre: 'Nouveau titre',
          summary: 'Un résumé',
          corps: 'Le contenu',
          date: '2026-12-09',
          image: '/images/volley2.jpg',
        })
        .subscribe({ complete: resolve, error: reject });
    });

    expect(listAssociations).toHaveBeenCalledOnce();
    expect(createPublication).toHaveBeenCalledWith({
      title: 'Nouveau titre',
      summary: 'Un résumé',
      body: 'Le contenu',
      association: '507f1f77bcf86cd799439022',
      date: '2026-12-09T00:00:00.000Z',
    });
    expect(listPublications).not.toHaveBeenCalled();
  });

  it('does not send a publication when the configured association is unavailable', () => {
    listAssociations.mockReturnValue(of([]));
    const service = TestBed.inject(ActualiteService);
    let error: unknown;

    service
      .add({
        titre: 'Titre',
        summary: 'Résumé',
        corps: 'Contenu',
        date: '2026-12-09',
        image: '/images/volley2.jpg',
      })
      .subscribe({ error: (requestError: unknown) => (error = requestError) });

    expect(error).toEqual(
      new Error(`L'association « ${ASSOCIATION_NAME} » est introuvable sur le serveur.`),
    );
    expect(createPublication).not.toHaveBeenCalled();
  });

  it('surfaces backend errors when loading publications', () => {
    listPublications.mockReturnValue(
      throwError(() => new HttpErrorResponse({ error: { message: 'Serveur indisponible' } })),
    );
    const service = TestBed.inject(ActualiteService);

    service.load();

    expect(service.error()).toBe('Serveur indisponible');
    expect(service.actualites()).toEqual([]);
    expect(service.loading()).toBe(false);
  });

  it('loads an individual publication by its backend ID', () => {
    const service = TestBed.inject(ActualiteService);
    let loaded: unknown;

    service.getById(publication.id).subscribe((actualite) => (loaded = actualite));

    expect(getPublication).toHaveBeenCalledWith(publication.id);
    expect(loaded).toMatchObject({ id: publication.id, titre: publication.title });
  });

  it('updates publication fields without changing the association', () => {
    const service = TestBed.inject(ActualiteService);
    service
      .update(publication.id, {
        titre: 'Titre modifié',
        summary: 'Résumé',
        corps: 'Contenu',
        date: '2026-12-01',
        image: '/images/volley2.jpg',
      })
      .subscribe();
    expect(updatePublication).toHaveBeenCalledWith(publication.id, {
      title: 'Titre modifié',
      summary: 'Résumé',
      body: 'Contenu',
      date: '2026-12-01T00:00:00.000Z',
    });
  });

  it('preserves the original timestamp when updating a publication', () => {
    const service = TestBed.inject(ActualiteService);
    service
      .update(publication.id, {
        titre: 'Titre modifié',
        summary: 'Résumé',
        corps: 'Contenu',
        date: publication.date,
        image: '/images/volley2.jpg',
      })
      .subscribe();
    expect(updatePublication).toHaveBeenCalledWith(
      publication.id,
      expect.objectContaining({ date: publication.date }),
    );
  });

  it('removes a publication from the list only after deletion succeeds', () => {
    const service = TestBed.inject(ActualiteService);
    service.load();
    deletePublication.mockReturnValueOnce(throwError(() => new Error('Échec')));
    service.remove(publication.id).subscribe({ error: () => undefined });
    expect(service.actualites()).toHaveLength(1);
    service.remove(publication.id).subscribe();
    expect(deletePublication).toHaveBeenCalledWith(publication.id);
    expect(service.actualites()).toEqual([]);
  });

  it('provides a fallback message for unexpected API failures', () => {
    expect(getActualiteApiErrorMessage(new Error('Failure'))).toBe('Failure');
    expect(getActualiteApiErrorMessage('Failure')).toContain('erreur inattendue');
  });
});
