import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize, forkJoin, interval, map } from 'rxjs';
import { Banner } from '../component-banner/banner';
import { Button } from '../component-button/button';
import { EvenementService, getEventApiErrorMessage } from '../../services/evenement.service';
import {
  getDateDuJour,
  getDateEvenement,
  getDateTimeEvenement,
  getHeureEvenement,
  getNomGymnase,
} from '../component-evenement/evenements.data';

@Component({
  imports: [Banner, Button, DatePipe],
  selector: 'app-component-evenements-admin',
  templateUrl: './component-evenements-admin.html',
  styleUrl: './component-evenements-admin.css',
})
export class ComponentEvenementsAdmin {
  private readonly evenementService = inject(EvenementService);
  protected readonly evenements = this.evenementService.evenements;
  protected readonly loading = this.evenementService.loading;
  protected readonly loadError = this.evenementService.error;
  protected readonly eventFilter = signal<'past' | 'upcoming'>('upcoming');
  private readonly clockTick = toSignal(interval(60_000), { initialValue: 0 });
  protected readonly participantCounts = signal<
    Record<string, { present: number; absent: number }>
  >({});
  protected readonly participantsLoading = signal(false);
  protected readonly participantsError = signal<string | null>(null);
  protected readonly deleteError = signal<string | null>(null);

  protected readonly filteredEvenements = computed(() => {
    this.clockTick();
    const today = this.getToday();
    const isPast = this.eventFilter() === 'past';
    return this.evenements().filter((evenement) =>
      isPast ? getDateEvenement(evenement.date) < today : getDateEvenement(evenement.date) >= today,
    );
  });
  protected readonly getDateTimeEvenement = getDateTimeEvenement;

  constructor() {
    effect((onCleanup) => {
      const events = this.evenements();
      this.participantCounts.set({});
      this.participantsError.set(null);
      if (events.length === 0) {
        this.participantsLoading.set(false);
        return;
      }

      this.participantsLoading.set(true);
      const subscription = forkJoin(
        events.map((event) =>
          this.evenementService.getParticipants(String(event.id)).pipe(
            map((participants) => ({
              id: String(event.id),
              present: participants.filter(({ participe }) => participe).length,
              absent: participants.filter(({ participe }) => !participe).length,
            })),
          ),
        ),
      )
        .pipe(finalize(() => this.participantsLoading.set(false)))
        .subscribe({
          next: (counts) =>
            this.participantCounts.set(
              Object.fromEntries(
                counts.map(({ id, present, absent }) => [id, { present, absent }]),
              ),
            ),
          error: (error: unknown) => this.participantsError.set(getEventApiErrorMessage(error)),
        });
      onCleanup(() => subscription.unsubscribe());
    });
    this.evenementService.load();
  }

  /** Returns the hour stored in the event date-time value. */
  protected getHeureEvenement(date: string): string {
    return getHeureEvenement(date);
  }

  /** Returns only the venue name from the full stored address. */
  protected getNomGymnase(adresse: string): string {
    return getNomGymnase(adresse);
  }

  /** Formats a duration in minutes like the public event list. */
  protected formatDuration(duration: number): string {
    if (duration < 60) return `${duration} min`;

    const hours = Math.floor(duration / 60);
    const minutes = duration % 60;
    return minutes === 0 ? `${hours} h` : `${hours} h ${minutes.toString().padStart(2, '0')} min`;
  }

  /** Changes the active status filter in the administration list. */
  protected setFilter(filter: 'past' | 'upcoming'): void {
    this.eventFilter.set(filter);
  }

  /** Returns today's UTC date. */
  private getToday(): string {
    return getDateDuJour();
  }

  /** Deletes an event through the shared event service. */
  protected deleteEvenement(id: string | number): void {
    this.deleteError.set(null);
    this.evenementService.remove(String(id)).subscribe({
      error: (error: unknown) => this.deleteError.set(getEventApiErrorMessage(error)),
    });
  }

  protected getParticipantCount(id: string | number, status: 'present' | 'absent'): number {
    return this.participantCounts()[String(id)]?.[status] ?? 0;
  }
}
