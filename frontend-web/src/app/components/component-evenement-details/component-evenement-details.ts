import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, finalize, of, startWith, switchMap } from 'rxjs';
import { Banner } from '../component-banner/banner';
import { Button } from '../component-button/button';
import { getDateTimeEvenement, getHeureEvenement } from '../component-evenement/evenements.data';
import { EvenementService, getEventApiErrorMessage } from '../../services/evenement.service';
import type { ParticipantListItem } from '../../api/model/participantListItem';

@Component({
  imports: [Banner, Button, DatePipe],
  selector: 'app-component-evenement-details',
  templateUrl: './component-evenement-details.html',
  styleUrl: './component-evenement-details.css',
})
export class ComponentEvenementDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly evenementService = inject(EvenementService);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly getDateTimeEvenement = getDateTimeEvenement;
  protected readonly participantsLoading = signal(true);
  protected readonly participantsError = signal<string | null>(null);

  /** Loads the event identified by the route's MongoDB identifier. */
  protected readonly evenement = toSignal(
    this.route.paramMap.pipe(
      switchMap((params) => {
        const id = params.get('id');
        this.loadError.set(null);
        if (!id) {
          this.loading.set(false);
          return of(undefined);
        }

        this.loading.set(true);
        return this.evenementService.loadEvent(id).pipe(
          startWith(undefined),
          catchError((error: unknown) => {
            this.loadError.set(getEventApiErrorMessage(error));
            return of(undefined);
          }),
          finalize(() => this.loading.set(false)),
        );
      }),
    ),
    { initialValue: undefined },
  );

  /** Loads participation totals for display only; users cannot change responses on the web. */
  protected readonly participants = toSignal(
    this.route.paramMap.pipe(
      switchMap((params) => {
        const id = params.get('id');
        this.participantsError.set(null);
        if (!id) {
          this.participantsLoading.set(false);
          return of<ParticipantListItem[]>([]);
        }

        this.participantsLoading.set(true);
        return this.evenementService.getParticipants(id).pipe(
          catchError((error: unknown) => {
            this.participantsError.set(getEventApiErrorMessage(error));
            return of<ParticipantListItem[]>([]);
          }),
          finalize(() => this.participantsLoading.set(false)),
        );
      }),
    ),
    { initialValue: [] },
  );
  protected readonly presentCount = computed(
    () => this.participants()?.filter(({ participe }) => participe).length ?? 0,
  );
  protected readonly absentCount = computed(
    () => this.participants()?.filter(({ participe }) => !participe).length ?? 0,
  );

  /** Returns the hour stored in the event date-time value. */
  protected getHeureEvenement(date: string): string {
    return getHeureEvenement(date);
  }

  protected formatDuration(duration: number): string {
    if (duration < 60) return `${duration} min`;

    const hours = Math.floor(duration / 60);
    const minutes = duration % 60;
    return minutes === 0 ? `${hours} h` : `${hours} h ${minutes.toString().padStart(2, '0')} min`;
  }
}
