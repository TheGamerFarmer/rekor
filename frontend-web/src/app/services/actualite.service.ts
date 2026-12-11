import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, map, switchMap, tap } from 'rxjs';
import { AssociationsService } from '../api/api/associations.service';
import { PublicationsService } from '../api/api/publications.service';
import type { PublicationDetails } from '../api/model/publicationDetails';
import { ASSOCIATION_NAME } from '../constants';
import {
  type Actualite,
  type ActualiteInput,
  DEFAULT_ACTUALITE_IMAGE,
} from '../components/component-actualite/actualites.data';

@Injectable({ providedIn: 'root' })
export class ActualiteService {
  private readonly publicationsApi = inject(PublicationsService);
  private readonly associationsApi = inject(AssociationsService);
  private readonly news = signal<Actualite[]>([]);
  readonly actualites = this.news.asReadonly();
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  /** Loads publications from the backend and exposes any request failure to the UI. */
  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.refresh()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        error: (error: unknown) => this.error.set(getActualiteApiErrorMessage(error)),
      });
  }

  /** Fetches the publication list and replaces the current view with the API response. */
  refresh(): Observable<void> {
    return this.publicationsApi.listPublications().pipe(
      map((publications) =>
        publications
          .map(toActualite)
          .sort((first, second) => Date.parse(second.date) - Date.parse(first.date)),
      ),
      tap((actualites) => {
        this.news.set(actualites);
        this.error.set(null);
      }),
      map(() => undefined),
    );
  }

  /** Creates a publication using the configured club association. */
  add(values: ActualiteInput): Observable<void> {
    return this.associationsApi.listAssociations().pipe(
      switchMap((associations) => {
        const association = associations.find(({ name }) => name === ASSOCIATION_NAME);
        if (!association) {
          throw new Error(`L'association « ${ASSOCIATION_NAME} » est introuvable sur le serveur.`);
        }

        return this.publicationsApi
          .createPublication({
            title: values.titre,
            summary: values.summary,
            body: values.corps,
            association: association._id,
            date: toPublicationDate(values.date),
          })
          .pipe(map(() => undefined));
      }),
    );
  }

  update(id: string, values: ActualiteInput): Observable<void> {
    return this.publicationsApi
      .updatePublication(id, {
        title: values.titre,
        summary: values.summary,
        body: values.corps,
        date: toPublicationDate(values.date),
      })
      .pipe(map(() => undefined));
  }

  remove(id: string): Observable<void> {
    return this.publicationsApi.deletePublication(id).pipe(
      tap(() =>
        this.news.update((actualites) => actualites.filter((actualite) => actualite.id !== id)),
      ),
      map(() => undefined),
    );
  }

  /** Retrieves a publication directly so deep links work without first loading the list. */
  getById(id: string): Observable<Actualite> {
    return this.publicationsApi.getPublication(id).pipe(map(toActualite));
  }
}

function toPublicationDate(date: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00.000Z` : date;
}

function toActualite(publication: PublicationDetails): Actualite {
  return {
    id: publication.id,
    titre: publication.title,
    summary: publication.summary,
    image: DEFAULT_ACTUALITE_IMAGE,
    date: publication.date,
    corps: publication.body,
  };
}

export function getActualiteApiErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const message = error.error?.message;
    return typeof message === 'string'
      ? message
      : 'Impossible de communiquer avec le serveur des actualités.';
  }

  return error instanceof Error
    ? error.message
    : 'Une erreur inattendue est survenue pendant la gestion des actualités.';
}
