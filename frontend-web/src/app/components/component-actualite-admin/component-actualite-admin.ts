import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ActualiteService, getActualiteApiErrorMessage } from '../../services/actualite.service';
import { DEFAULT_ACTUALITE_IMAGE } from '../component-actualite/actualites.data';
import { Banner } from '../component-banner/banner';
import { Button } from '../component-button/button';

@Component({
  imports: [Banner, Button, ReactiveFormsModule],
  selector: 'app-component-actualite-admin',
  templateUrl: './component-actualite-admin.html',
  styleUrl: '../component-evenement-admin/component-evenement-admin.css',
})
export class ComponentActualiteAdmin {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly actualiteService = inject(ActualiteService);
  private readonly id = this.route.snapshot.paramMap.get('id');
  private originalDate: string | null = null;
  protected readonly isEditing = !!this.id;
  protected readonly returnUrl =
    this.isEditing || this.route.snapshot.queryParamMap.get('retour') === 'administration'
      ? '/admin/actualites'
      : '/actualites';
  protected readonly isLoading = signal(this.isEditing);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly isSaving = signal(false);
  protected readonly newsForm = new FormBuilder().nonNullable.group({
    titre: ['', [Validators.required, Validators.pattern(/\S/)]],
    summary: ['', [Validators.required, Validators.pattern(/\S/)]],
    corps: ['', [Validators.required, Validators.pattern(/\S/)]],
    date: [new Date().toISOString().slice(0, 10), Validators.required],
    image: [DEFAULT_ACTUALITE_IMAGE, Validators.required],
  });

  constructor() {
    if (this.id) {
      this.actualiteService.getById(this.id).subscribe({
        next: (actualite) => {
          this.originalDate = actualite.date;
          this.newsForm.setValue({
            titre: actualite.titre,
            summary: actualite.summary,
            corps: actualite.corps,
            date: actualite.date.slice(0, 10),
            image: actualite.image,
          });
          this.isLoading.set(false);
        },
        error: (error: unknown) => {
          this.loadError.set(getActualiteApiErrorMessage(error));
          this.isLoading.set(false);
        },
      });
    }
  }

  protected save(): void {
    if (this.newsForm.invalid || this.isSaving() || this.isLoading() || this.loadError()) {
      this.newsForm.markAllAsTouched();
      return;
    }

    this.saveError.set(null);
    this.isSaving.set(true);
    const values = this.newsForm.getRawValue();
    const request = this.id
      ? this.actualiteService.update(this.id, {
          ...values,
          date:
            this.originalDate && values.date === this.originalDate.slice(0, 10)
              ? this.originalDate
              : values.date,
        })
      : this.actualiteService.add(values);
    request.subscribe({
      next: () => void this.router.navigate([this.returnUrl]),
      error: (error: unknown) => {
        this.saveError.set(getActualiteApiErrorMessage(error));
        this.isSaving.set(false);
      },
      complete: () => this.isSaving.set(false),
    });
  }
}
