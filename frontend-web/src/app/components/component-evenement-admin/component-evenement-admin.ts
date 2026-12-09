import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { type Observable } from 'rxjs';
import { Banner } from '../component-banner/banner';
import { Button } from '../component-button/button';
import { EvenementService, getEventApiErrorMessage } from '../../services/evenement.service';
import {
  getDateEvenement,
  getHeureEvenement,
  type Evenement,
  type EvenementType,
} from '../component-evenement/evenements.data';

@Component({
  imports: [Banner, Button, ReactiveFormsModule],
  selector: 'app-component-evenement-admin',
  templateUrl: './component-evenement-admin.html',
  styleUrl: './component-evenement-admin.css',
})
export class ComponentEvenementAdmin {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly evenementService = inject(EvenementService);
  protected readonly isEditing = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly currentEvent = signal<Evenement | null>(null);
  protected readonly eventTypes = [
    'Entraînement',
    'Match amical',
    'Match compétitif',
    'Réunion',
    'Autre',
  ] as const;

  protected readonly eventForm = new FormBuilder().nonNullable.group({
    name: ['', [Validators.required]],
    type: ['Entraînement', [Validators.required]],
    date: ['', [Validators.required]],
    time: ['', [Validators.required]],
    duration: [90, [Validators.required, Validators.min(1)]],
    place: ['', [Validators.required]],
    description: ['', [Validators.required, Validators.minLength(10)]],
  });

  protected currentEventGroup(): string | null {
    return this.currentEvent()?.group ?? null;
  }

  /** Initializes the form with the event addressed by the edit route. */
  constructor() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEditing.set(true);
      this.evenementService.loadEvent(idParam).subscribe({
        next: (evenement) => {
          this.currentEvent.set(evenement);
          this.eventForm.patchValue({
            name: evenement.name,
            type: evenement.type,
            date: getDateEvenement(evenement.date),
            time: getHeureEvenement(evenement.date),
            duration: evenement.duration,
            place: evenement.place,
            description: evenement.description,
          });
        },
        error: (error: unknown) => this.error.set(getEventApiErrorMessage(error)),
      });
    }
  }

  /** Validates the form and delegates creation or update to the event service. */
  protected save(): void {
    if (this.eventForm.invalid || this.isSaving()) {
      this.eventForm.markAllAsTouched();
      return;
    }

    const { date, time, ...values } = this.eventForm.getRawValue();
    const eventValues = {
      ...values,
      date: `${date}T${time}:00.000Z`,
      type: values.type as EvenementType,
      group: this.currentEvent()?.group ?? values.name,
    };
    const idParam = this.route.snapshot.paramMap.get('id');
    let request: Observable<void>;
    if (idParam) {
      if (!this.currentEvent()) {
        if (!this.error()) {
          this.error.set('Les informations de cet événement ne sont pas encore disponibles.');
        }
        return;
      }
      request = this.evenementService.update(idParam, eventValues);
    } else {
      request = this.evenementService.add(eventValues);
    }

    this.error.set(null);
    this.isSaving.set(true);
    request.subscribe({
      next: () => void this.router.navigate(['/admin/evenements']),
      error: (error: unknown) => {
        this.error.set(getEventApiErrorMessage(error));
        this.isSaving.set(false);
      },
      complete: () => this.isSaving.set(false),
    });
  }
}
