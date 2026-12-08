import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AssociationsService } from '../api/api/associations.service';
import { Association } from '../api/model/association';

@Injectable()
export class AssociationOptionsService {
  private readonly associationsService = inject(AssociationsService);
  private readonly destroyRef = inject(DestroyRef);
  readonly associations = signal<Association[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  load(control: FormControl<string>): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    this.associations.set([]);
    this.associationsService
      .listAssociations()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (associations) => {
          this.loading.set(false);
          this.associations.set(associations);
          if (!associations.length) {
            control.setValue('');
            this.error.set('Aucune association disponible.');
          } else if (associations.length === 1) {
            control.setValue(associations[0].name);
          } else if (!associations.some((association) => association.name === control.value)) {
            control.setValue('');
          }
        },
        error: () => {
          this.loading.set(false);
          control.setValue('');
          this.error.set('Impossible de charger les associations. Veuillez réessayer.');
        },
      });
  }

  contains(name: string): boolean {
    return (
      !this.loading() && !this.error() && this.associations().some((item) => item.name === name)
    );
  }
}
