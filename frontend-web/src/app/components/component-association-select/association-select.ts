import { Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AssociationOptionsService } from '../../services/association-options.service';
import { Button } from '../component-button/button';

@Component({
  selector: 'app-association-select',
  imports: [ReactiveFormsModule, Button],
  templateUrl: './association-select.html',
  styleUrl: './association-select.css',
})
export class AssociationSelect {
  readonly control = input.required<FormControl<string>>();
  readonly options = input.required<AssociationOptionsService>();
  readonly submitted = input(false);
}
