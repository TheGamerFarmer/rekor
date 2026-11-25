import { Component, inject } from '@angular/core';
import { DocumentInterface } from '../../interfaces/documentInterface';
import { MockDocumentsService } from '../../services/mock-documents.service';

@Component({
  imports: [],
  selector: 'app-component-archive-documents',
  styleUrl: './component-archive-documents.css',
  templateUrl: './component-archive-documents.html',
})
export class ComponentArchiveDocuments {
  protected mockDocumentsService = inject(MockDocumentsService);
  protected readonly documents: DocumentInterface[] =
    this.mockDocumentsService.getDocumentsArchives();
  protected readonly docResultats: DocumentInterface[] = [];
  protected readonly docReunions: DocumentInterface[] = [];
  protected readonly docDivers: DocumentInterface[] = [];

  ngOnInit() {
    for (const docCour of this.documents) {
      if (docCour.type === 'Résultat') {
        this.docResultats[this.docResultats.length] = docCour;
      } else if (docCour.type === 'Réunion') {
        this.docReunions[this.docReunions.length] = docCour;
      } else {
        this.docDivers[this.docDivers.length] = docCour;
      }
    }
  }
}
