import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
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
  private readonly router = inject(Router);
  private readonly actualiteService = inject(ActualiteService);
  protected readonly saveError = signal<string | null>(null);
  protected readonly isSaving = signal(false);
  protected readonly photos = [
    '/images/volley1.jpg',
    '/images/volley2.jpg',
    '/images/volley3.jpg',
    '/images/volley4.jpg',
    '/images/volley5.jpg',
  ];
  protected readonly newsForm = new FormBuilder().nonNullable.group({
    titre: ['', [Validators.required, Validators.pattern(/\S/)]],
    summary: ['', [Validators.required, Validators.pattern(/\S/)]],
    corps: ['', [Validators.required, Validators.pattern(/\S/)]],
    date: [new Date().toISOString().slice(0, 10), Validators.required],
    image: [DEFAULT_ACTUALITE_IMAGE, Validators.required],
  });

  protected save(): void {
    if (this.newsForm.invalid || this.isSaving()) {
      this.newsForm.markAllAsTouched();
      return;
    }

    this.saveError.set(null);
    this.isSaving.set(true);
    this.actualiteService.add(this.newsForm.getRawValue()).subscribe({
      next: () => void this.router.navigate(['/actualites']),
      error: (error: unknown) => {
        this.saveError.set(getActualiteApiErrorMessage(error));
        this.isSaving.set(false);
      },
      complete: () => this.isSaving.set(false),
    });
  }
}
