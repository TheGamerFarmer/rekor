import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { MockDocumentService } from './mock-document.service';
import { DocumentInterface } from '../interfaces/document-interface';
import { Observable, firstValueFrom } from 'rxjs';

describe('MockDocumentService', () => {
  let service: MockDocumentService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MockDocumentService],
    });

    service = TestBed.inject(MockDocumentService);
  });

  // -----------------------------------------
  // Création du service
  // -----------------------------------------

  it('devrait être créé', () => {
    expect(service).toBeTruthy();
  });

  // -----------------------------------------
  // Récupération des documents
  // -----------------------------------------

  it('devrait retourner un Observable', () => {
    const documents = service.getDocuments();

    expect(documents).toBeInstanceOf(Observable);
  });

  it('devrait retourner 6 documents', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    expect(documents.length).toBe(6);
  });

  it('devrait retourner un tableau de documents', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    expect(Array.isArray(documents)).toBe(true);
  });

  // -----------------------------------------
  // Structure des documents
  // -----------------------------------------

  it('devrait retourner des documents ayant tous les champs requis', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    documents.forEach((doc: DocumentInterface) => {
      expect(doc.id).toBeDefined();
      expect(doc.titre).toBeDefined();
      expect(doc.type).toBeDefined();
      expect(doc.association_name).toBeDefined();
      expect(doc.upload_date).toBeDefined();
      expect(doc.nom_fichier).toBeDefined();
    });
  });

  it('devrait retourner des identifiants uniques', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    const ids = documents.map((doc) => doc.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('devrait retourner des dates valides', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    documents.forEach((doc) => {
      expect(doc.upload_date).toBeInstanceOf(Date);
      expect(Number.isNaN(doc.upload_date.getTime())).toBe(false);
    });
  });

  it('devrait retourner des noms de fichiers PDF', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    documents.forEach((doc) => {
      expect(doc.nom_fichier.endsWith('.pdf')).toBe(true);
    });
  });

  // -----------------------------------------
  // Types des documents
  // -----------------------------------------

  it('devrait retourner 1 document de type Résultat', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    const resultats = documents.filter((doc) => doc.type === 'Résultat');

    expect(resultats.length).toBe(1);
  });

  it('devrait retourner 2 documents de type Réunion', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    const reunions = documents.filter((doc) => doc.type === 'Réunion');

    expect(reunions.length).toBe(2);
  });

  it('devrait retourner 1 document de type Annonce', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    const annonces = documents.filter((doc) => doc.type === 'Annonce');

    expect(annonces.length).toBe(1);
  });

  it('devrait retourner 1 document de type Événement', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    const evenements = documents.filter((doc) => doc.type === 'Événement');

    expect(evenements.length).toBe(1);
  });

  it('devrait retourner 1 document de type Vie du club', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    const vieClub = documents.filter((doc) => doc.type === 'Vie du club');

    expect(vieClub.length).toBe(1);
  });

  // -----------------------------------------
  // Contenu des documents
  // -----------------------------------------

  it('devrait retourner les documents dans le bon ordre', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    expect(documents.map((doc) => doc.id)).toEqual([7, 6, 5, 4, 2, 1]);
  });

  it('devrait retourner le document correspondant à une victoire féminine', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    const document = documents.find((doc) => doc.id === 6);

    expect(document).toBeDefined();
    expect(document?.titre).toBe('Tableau récapitulatif des résultats de la saison 2026-2027');
    expect(document?.type).toBe('Résultat');
  });

  it('devrait associer tous les documents au Club de Volley', async () => {
    const documents = await firstValueFrom(service.getDocuments());

    documents.forEach((doc) => {
      expect(doc.association_name).toBe('Club de Volley');
    });
  });
});
