import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { Banner } from '../component-banner/banner';
import { RouterLink } from '@angular/router';
import { EvenementService } from '../../services/evenement.service';
import {
  formatDuration,
  getDateDuJour,
  getDateEvenement,
  getDateTimeEvenement,
  getHeureEvenement,
  type EvenementType,
} from '../component-evenement/evenements.data';

const eventStyles: Record<EvenementType, { color: 'blue' | 'yellow'; icon: string }> = {
  'Match amical': { color: 'blue', icon: '/icons/trophee.png' },
  'Match compétitif': { color: 'yellow', icon: '/icons/trophee.png' },
  Entraînement: { color: 'blue', icon: '/icons/volleyball.png' },
  Réunion: { color: 'yellow', icon: '/icons/idee.png' },
  Autre: { color: 'blue', icon: '/icons/calendrier.png' },
};

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

@Component({
  imports: [Banner, RouterLink],
  selector: 'app-component-accueil',
  styleUrl: './component-accueil.css',
  templateUrl: './component-accueil.html',
})
export class ComponentAccueil {
  private readonly evenementService = inject(EvenementService);
  private readonly clockTick = toSignal(interval(60_000), { initialValue: 0 });
  protected readonly loading = this.evenementService.loading;
  protected readonly loadError = this.evenementService.error;
  protected readonly prochainsEvenements = computed(() => {
    this.clockTick();
    const today = getDateDuJour();
    return this.evenementService
      .evenements()
      .filter((evenement) => getDateEvenement(evenement.date) >= today)
      .sort(
        (a, b) => getDateTimeEvenement(a.date).getTime() - getDateTimeEvenement(b.date).getTime(),
      )
      .slice(0, 2);
  });
  protected readonly eventStyles = eventStyles;
  protected readonly getHeureEvenement = getHeureEvenement;
  protected readonly formatDuration = formatDuration;

  constructor() {
    this.evenementService.load();
  }

  protected formatDate(date: string): string {
    return dateFormatter.format(getDateTimeEvenement(date));
  }
}
