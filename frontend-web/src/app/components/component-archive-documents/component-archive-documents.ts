import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { DocumentInterface } from '../../interfaces/document-interface';
import { MockDocumentService } from '../../services/mock-document.service';
import { Banner } from '../component-banner/banner';
import { DateService } from '../../services/date.service';
import { Button } from '../component-button/button';

type DocumentCategory = 'Résultat' | 'Réunion' | 'Autre';
const PAGE_SIZE = 10;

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
  readonly selectedCategoryModel = signal<DocumentCategory>('Résultat');
  readonly currentPage = signal(1);
  readonly activeCategoryDocuments = computed(() => {
    switch (this.selectedCategoryModel()) {
      case 'Réunion':
        return this.docsReunionModel();
      case 'Autre':
        return this.docsDiversModel();
      default:
        return this.docsResultatModel();
    }
  });
  readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.activeCategoryDocuments().length / PAGE_SIZE)),
  );
  readonly activePage = computed(() => Math.min(this.currentPage(), this.pageCount()));
  readonly visiblePages = computed(() => {
    const total = this.pageCount();
    const start = Math.max(1, Math.min(this.activePage() - 2, total - 4));
    const end = Math.min(total, start + 4);

    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  });
  readonly visibleDocuments = computed(() => {
    const start = (this.activePage() - 1) * PAGE_SIZE;
    return this.activeCategoryDocuments().slice(start, start + PAGE_SIZE);
  });

  selectCategory(category: DocumentCategory) {
    this.selectedCategoryModel.set(category);
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    this.currentPage.set(Math.max(1, Math.min(page, this.pageCount())));
  }

  ngOnInit() {
    this.mockDocumentService.getDocuments().subscribe((documents) => {
      const sortedDocuments = [...documents].sort(
        (a, b) => b.upload_date.getTime() - a.upload_date.getTime(),
      );
      this.documentsModel.set(sortedDocuments);
      this.docsResultatModel.set(
        sortedDocuments.filter((document) => document.type === 'Résultat'),
      );
      this.docsReunionModel.set(sortedDocuments.filter((document) => document.type === 'Réunion'));
      this.docsDiversModel.set(
        sortedDocuments.filter(
          (document) => document.type !== 'Résultat' && document.type !== 'Réunion',
        ),
      );

      for (const docCour of sortedDocuments) {
        this.monthPerDocumentsModel.update((docsMonth) => ({
          ...docsMonth,
          [docCour.id]: this.dateService.monthToShortStr(docCour.upload_date.getMonth() + 1),
        }));
      }
    });
  }
}
