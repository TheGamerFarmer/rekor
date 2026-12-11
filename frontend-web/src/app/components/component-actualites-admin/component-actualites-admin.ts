import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActualiteService, getActualiteApiErrorMessage } from '../../services/actualite.service';
import { Banner } from '../component-banner/banner';
import { Button } from '../component-button/button';

@Component({
  imports: [Banner, Button, DatePipe],
  selector: 'app-component-actualites-admin',
  templateUrl: './component-actualites-admin.html',
  styleUrl: '../component-evenements-admin/component-evenements-admin.css',
})
export class ComponentActualitesAdmin {
  private readonly actualiteService = inject(ActualiteService);
  protected readonly actualites = this.actualiteService.actualites;
  protected readonly loading = this.actualiteService.loading;
  protected readonly loadError = this.actualiteService.error;
  protected readonly deleteError = signal<string | null>(null);
  protected readonly deleting = signal<string | null>(null);

  constructor() {
    this.actualiteService.load();
  }

  protected deleteActualite(id: string): void {
    if (this.deleting()) return;
    this.deleteError.set(null);
    this.deleting.set(id);
    this.actualiteService.remove(id).subscribe({
      error: (error: unknown) => {
        this.deleteError.set(getActualiteApiErrorMessage(error));
        this.deleting.set(null);
      },
      complete: () => this.deleting.set(null),
    });
  }
}
