import { Component, inject, signal, OnInit } from '@angular/core';
import { DocumentInterface } from '../../interfaces/document-interface';
import { MockDocumentService } from '../../services/mock-document.service';
import { Banner } from '../component-banner/banner';
import { DateService } from '../../services/date.service';
import { Button } from '../component-button/button';

@Component({
  imports: [Banner, Button],
  selector: 'app-component-archive-documents',
  styleUrl: './component-archive-documents.css',
  templateUrl: './component-archive-documents.html',
})
export class ComponentArchiveDocuments implements OnInit {
  private mockDocumentService = inject(MockDocumentService);
  private dateService = inject(DateService);
  readonly documentsModel = signal<DocumentInterface[]>([]);
  readonly monthPerDocumentsModel = signal<Record<number, string>>({});
  readonly docsResultatModel = signal<DocumentInterface[]>([]);
  readonly docsReunionModel = signal<DocumentInterface[]>([]);
  readonly docsDiversModel = signal<DocumentInterface[]>([]);

  ngOnInit() {
    this.mockDocumentService.getDocuments().subscribe((documents) => {
      this.documentsModel.set(documents);

      for (const docCour of documents) {
        if (docCour.type === 'Résultat') {
          this.docsResultatModel.update((docs) => [...docs, docCour]);
        } else if (docCour.type === 'Réunion') {
          this.docsReunionModel.update((docs) => [...docs, docCour]);
        } else {
          this.docsDiversModel.update((docs) => [...docs, docCour]);
        }

        this.monthPerDocumentsModel.update((docsMonth) => ({
          ...docsMonth,
          [docCour.id]: this.dateService.monthToShortStr(docCour.upload_date.getMonth() + 1),
        }));
      }
    });
  }
}
