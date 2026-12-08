import { Component, inject, signal } from '@angular/core';
import { DocumentInterface } from '../../interfaces/document-interface';
import { MockDocumentService } from '../../services/mock-document.service';
import { Banner } from '../component-banner/banner';

@Component({
  imports: [Banner],
  selector: 'app-component-archive-documents',
  styleUrl: './component-archive-documents.css',
  templateUrl: './component-archive-documents.html',
})
export class ComponentArchiveDocuments {
  protected mockDocumentService = inject(MockDocumentService);
  protected readonly documentsModel = signal<DocumentInterface[]>([]);
  protected readonly docsResultatModel = signal<DocumentInterface[]>([]);
  protected readonly docsReunionModel = signal<DocumentInterface[]>([]);
  protected readonly docsDiversModel = signal<DocumentInterface[]>([]);

  ngOnInit() {
    this.mockDocumentService.getDocuments().subscribe((documents) => {
      this.documentsModel.set(documents);
    });
    for (const docCour of this.documentsModel()) {
      if (docCour.type === 'Résultat') {
        this.docsResultatModel.update((docsResultat) => [...docsResultat, docCour]);
      } else if (docCour.type === 'Réunion') {
        this.docsReunionModel.update((docsReunion) => [...docsReunion, docCour]);
      } else {
        this.docsDiversModel.update((docsDivers) => [...docsDivers, docCour]);
      }
    }
  }
}
