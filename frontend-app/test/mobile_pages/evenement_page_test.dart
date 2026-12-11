import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_app/api/api_client.dart';
import 'package:frontend_app/mobile_pages/evenement_page.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  final originalApiClient = ApiClient.instance;

  setUp(() {
    ApiClient.instance = ApiClient(
      'http://localhost',
      client: MockClient((request) async {
        if (request.method == 'GET' && request.url.path == '/event') {
          final now = DateTime.now();
          return http.Response(
            '''
            [
              {
                "id": "training",
                "name": "Entraînement",
                "date": "${now.add(const Duration(days: 1)).toIso8601String()}",
                "duration": 120,
                "place": "Gymnase",
                "type": "Entrainement",
                "description": "",
                "group": "group-1"
              },
              {
                "id": "meeting",
                "name": "Réunion",
                "date": "${now.subtract(const Duration(days: 1)).toIso8601String()}",
                "duration": 60,
                "place": "Salle",
                "type": "Réunion",
                "description": "Bilan de la saison et préparation du prochain tournoi.",
                "group": "group-2"
              },
              {
                "id": "match",
                "name": "Match amical",
                "date": "${now.add(const Duration(days: 2)).toIso8601String()}",
                "duration": 120,
                "place": "Gymnase",
                "type": "Match-amical",
                "description": "",
                "group": "group-3"
              }
            ]
            ''',
            200,
            headers: {'content-type': 'application/json'},
          );
        }
        return http.Response('{"message":"Mock non défini"}', 501);
      }),
    );
  });

  tearDown(() {
    ApiClient.instance = originalApiClient;
  });

  Future<void> afficher(WidgetTester tester) async {
    await tester.binding.setSurfaceSize(const Size(1200, 1100));
    await tester.pumpWidget(const MaterialApp(home: Evenementpage()));
    await tester.pumpAndSettle();
  }

  testWidgets('filtre les évènements à venir et terminés', (tester) async {
    await afficher(tester);

    expect(find.text('ÉVÈNEMENTS'), findsOneWidget);
    expect(find.text('Entraînement'), findsWidgets);
    expect(find.text('Match amical'), findsOneWidget);
    expect(
      find.text('Bilan de la saison et préparation du prochain tournoi.'),
      findsNothing,
    );

    await tester.tap(find.text('Terminés'));
    await tester.pumpAndSettle();
    expect(find.text('Entraînement'), findsNothing);
    expect(find.text('Réunion'), findsOneWidget);
    expect(
      find.text('Bilan de la saison et préparation du prochain tournoi.'),
      findsOneWidget,
    );

    await tester.tap(find.text('À venir'));
    await tester.pumpAndSettle();
    expect(find.text('Entraînement'), findsWidgets);
    expect(find.text('Réunion'), findsNothing);
  });

  testWidgets('un évènement terminé ne peut pas être modifié', (tester) async {
    await afficher(tester);

    await tester.tap(find.text('Terminés'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Réunion'));
    await tester.pumpAndSettle();

    expect(find.text('Réunion : détails'), findsOneWidget);
    expect(
      find.text('Bilan de la saison et préparation du prochain tournoi.'),
      findsOneWidget,
    );
    expect(find.text('MODIFIER'), findsNothing);

    await tester.tap(find.byIcon(Icons.arrow_back));
    await tester.pumpAndSettle();
    expect(find.text('ÉVÈNEMENTS'), findsOneWidget);
  });

  testWidgets('modifie le formulaire d’un évènement à venir', (tester) async {
    await afficher(tester);

    await tester.tap(find.text('Entraînement'));
    await tester.pumpAndSettle();
    expect(find.text('Entraînement : détails'), findsOneWidget);
    expect(find.text('MODIFIER'), findsOneWidget);

    await tester.tap(find.text('MODIFIER'));
    await tester.pumpAndSettle();
    expect(find.text('Modifier l’évènement'), findsOneWidget);
    expect(find.text('ANNULER'), findsOneWidget);

    await tester.tap(find.text('ANNULER'));
    await tester.pumpAndSettle();
    await tester.tap(find.byIcon(Icons.arrow_back));
    await tester.pumpAndSettle();
  });

  testWidgets('signale les champs obligatoires manquants à la création', (
    tester,
  ) async {
    await afficher(tester);

    await tester.tap(find.byIcon(Icons.add));
    await tester.pumpAndSettle();
    expect(find.text('Créer un évènement'), findsOneWidget);

    await tester.ensureVisible(find.text('VALIDER'));
    await tester.tap(find.text('VALIDER'));
    await tester.pumpAndSettle();
    expect(find.text('Merci de remplir tous les champs.'), findsOneWidget);
    expect(find.text('Créer un évènement'), findsOneWidget);

    await tester.tap(find.text('ANNULER'));
    await tester.pumpAndSettle();
  });

  testWidgets('filtre mes événements puis applique le tri par type', (
    tester,
  ) async {
    await afficher(tester);

    await tester.tap(find.text('Mes événements'));
    await tester.pumpAndSettle();
    expect(find.text('Aucun événement auquel tu participes.'), findsOneWidget);

    await tester.tap(find.text('Mes événements'));
    await tester.pumpAndSettle();
    await tester.tap(find.byIcon(Icons.sort));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Type'));
    await tester.pumpAndSettle();

    expect(find.text('ÉVÈNEMENTS'), findsOneWidget);
    expect(find.text('Entraînement'), findsWidgets);
    expect(find.text('Match amical'), findsOneWidget);
  });
}
