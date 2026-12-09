import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, finalize, switchMap, tap } from 'rxjs';
import { Banner } from '../component-banner/banner';
import { Button } from '../component-button/button';
import { ActualiteService, getActualiteApiErrorMessage } from '../../services/actualite.service';
import { type Actualite } from '../component-actualite/actualites.data';

@Component({
  imports: [Banner, Button, DatePipe],
  selector: 'app-component-actualite-detail',
  templateUrl: './component-actualite-detail.html',
  styleUrl: './component-actualite-detail.css',
})
export class ComponentActualiteDetail {
  private readonly route = inject(ActivatedRoute);
  protected readonly actualiteService = inject(ActualiteService);
  protected readonly actualite = signal<Actualite | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);

  constructor() {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = params.get('id');
          this.actualite.set(null);
          this.loadError.set(null);
          this.loading.set(true);
          if (!id) {
            this.loading.set(false);
            return EMPTY;
          }

          return this.actualiteService.getById(id).pipe(
            tap((actualite) => this.actualite.set(actualite)),
            catchError((error: unknown) => {
              if (!(error instanceof HttpErrorResponse && error.status === 404)) {
                this.loadError.set(getActualiteApiErrorMessage(error));
              }
              return EMPTY;
            }),
            finalize(() => this.loading.set(false)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
  }
}
