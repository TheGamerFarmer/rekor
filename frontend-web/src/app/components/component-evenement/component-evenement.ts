import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { UserDetails } from '../../api/model/userDetails';
import { AuthService } from '../../services/auth.service';
import { EvenementService } from '../../services/evenement.service';
import { Banner } from '../component-banner/banner';
import { Button } from '../component-button/button';
import {
  formatDuration,
  getDateDuJour,
  getDateEvenement,
  getDateTimeEvenement,
  getHeureEvenement,
  getNomGymnase,
} from './evenements.data';

const PAGE_SIZE = 6;

@Component({
  imports: [Banner, Button, DatePipe],
  selector: 'app-component-evenement',
  templateUrl: './component-evenement.html',
  styleUrl: './component-evenement.css',
})
export class ComponentEvenement {
  private readonly evenementService = inject(EvenementService);
  private readonly authService = inject(AuthService);
  protected readonly canManageEvents = computed(() => {
    const role = this.authService.role();
    return (
      role === UserDetails.RoleEnum.Administrateur ||
      role === UserDetails.RoleEnum.Entraineur ||
      role === UserDetails.RoleEnum.Capitaine
    );
  });
  protected readonly evenements = this.evenementService.evenements;
  protected readonly loading = this.evenementService.loading;
  protected readonly loadError = this.evenementService.error;
  protected readonly eventFilter = signal<'past' | 'upcoming'>('upcoming');
  protected readonly currentPage = signal(1);
  private readonly clockTick = toSignal(interval(60_000), { initialValue: 0 });
  protected readonly filteredEvenements = computed(() => {
    this.clockTick();
    const today = this.getToday();
    const isPast = this.eventFilter() === 'past';
    return this.evenements().filter((evenement) =>
      isPast ? getDateEvenement(evenement.date) < today : getDateEvenement(evenement.date) >= today,
    );
  });
  protected readonly getDateTimeEvenement = getDateTimeEvenement;
  protected readonly formatDuration = formatDuration;
  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredEvenements().length / PAGE_SIZE)),
  );
  protected readonly visibleEvenements = computed(() => {
    const start = (Math.min(this.currentPage(), this.pageCount()) - 1) * PAGE_SIZE;
    return this.filteredEvenements().slice(start, start + PAGE_SIZE);
  });

  constructor() {
    this.evenementService.load();
  }

  /** Changes the active event status filter and resets pagination. */
  protected setFilter(filter: 'past' | 'upcoming'): void {
    this.eventFilter.set(filter);
    this.currentPage.set(1);
  }

  /** Moves to a page while keeping the page number within the available range. */
  protected goToPage(page: number): void {
    this.currentPage.set(Math.max(1, Math.min(page, this.pageCount())));
  }

  /** Returns only the venue name from the full stored address. */
  protected getNomGymnase(adresse: string): string {
    return getNomGymnase(adresse);
  }

  /** Returns the hour stored in the event date-time value. */
  protected getHeureEvenement(date: string): string {
    return getHeureEvenement(date);
  }

  /** Returns today's UTC date. */
  private getToday(): string {
    return getDateDuJour();
  }
}
