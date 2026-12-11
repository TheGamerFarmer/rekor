import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_app/models/actualite.dart';

void main() {
  test('parse une actualité ISO en acceptant résumé et contenu absents', () {
    final actualite = Actualite.fromJson({
      'id': 'publication-1',
      'title': 'Tournoi',
      'date': '2026-12-20T10:30:00.000Z',
    });

    expect(actualite.id, 'publication-1');
    expect(actualite.titre, 'Tournoi');
    expect(actualite.resume, isEmpty);
    expect(actualite.corps, isEmpty);
    expect(actualite.date.year, 2026);
    expect(actualite.date.month, 12);
    expect(actualite.date.day, 20);
  });

  test('parse une date au format JavaScript et rejette une date inconnue', () {
    final actualite = Actualite.fromJson({
      'id': 'publication-2',
      'title': 'Assemblée',
      'summary': 'Résumé',
      'body': 'Contenu',
      'date': 'Sat Mar 15 2025 10:30:00 GMT+0000 (Coordinated Universal Time)',
    });

    expect(actualite.resume, 'Résumé');
    expect(actualite.corps, 'Contenu');
    expect(actualite.date.year, 2025);
    expect(actualite.date.month, 3);
    expect(actualite.date.day, 15);
    expect(
      () => Actualite.fromJson({
        'id': 'bad',
        'title': 'Sans date valide',
        'date': 'date inconnue',
      }),
      throwsFormatException,
    );
  });
}
