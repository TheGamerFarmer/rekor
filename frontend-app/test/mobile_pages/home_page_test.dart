import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_app/api/api_client.dart';
import 'package:frontend_app/listevenement.dart';
import 'package:frontend_app/mobile_pages/home_page.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  final original = ApiClient.instance;

  tearDown(() {
    ApiClient.instance = original;
    evenements = [];
  });

  String evenementsJson(int nombre) {
    final now = DateTime.now();
    return jsonEncode([
      for (var index = 0; index < nombre; index++)
        {
          'id': 'event-$index',
          'name': 'Évènement $index',
          'date': now.add(Duration(days: index + 1)).toIso8601String(),
          'duration': 60,
          'place': 'Gymnase',
          'type': index.isEven ? 'Match-amical' : 'Entrainement',
          'description': 'Description $index',
          'group': 'group-1',
        },
    ]);
  }

  Future<void> afficher(WidgetTester tester, http.Client client) async {
    ApiClient.instance = ApiClient('http://localhost', client: client)
      ..setAccessToken('e30.eyJzdWIiOiIxIn0.sig');
    await tester.binding.setSurfaceSize(const Size(1200, 1100));
    await tester.pumpWidget(
      const MaterialApp(home: MyHomePage(title: 'Accueil')),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('affiche les prochains événements par pages de quatre', (
    tester,
  ) async {
    await afficher(
      tester,
      MockClient((request) async {
        if (request.url.path == '/event') {
          return http.Response(evenementsJson(5), 200);
        }
        return http.Response('[]', 200);
      }),
    );

    expect(find.text('Évènement 0'), findsOneWidget);
    expect(find.text('Évènement 3'), findsOneWidget);
    expect(find.text('Évènement 4'), findsNothing);
    expect(find.text('1 / 2'), findsOneWidget);

    await tester.ensureVisible(find.byTooltip('Page suivante'));
    await tester.tap(find.byTooltip('Page suivante'));
    await tester.pumpAndSettle();
    expect(find.text('Évènement 0'), findsNothing);
    expect(find.text('Évènement 4'), findsOneWidget);
    expect(find.text('2 / 2'), findsOneWidget);

    await tester.ensureVisible(find.byTooltip('Page précédente'));
    await tester.tap(find.byTooltip('Page précédente'));
    await tester.pumpAndSettle();
    expect(find.text('Évènement 0'), findsOneWidget);
  });

  testWidgets('présente une erreur si le chargement des événements échoue', (
    tester,
  ) async {
    await afficher(
      tester,
      MockClient((_) async => http.Response('échec', 503)),
    );

    expect(
      find.textContaining('Impossible de charger les évènements'),
      findsOneWidget,
    );
  });

  testWidgets('ouvre le détail des matchs auxquels je participe', (
    tester,
  ) async {
    final date = DateTime(DateTime.now().year, DateTime.now().month, 15, 18);
    final event = jsonEncode([
      {
        'id': 'match-1',
        'name': 'Match à domicile',
        'date': date.toIso8601String(),
        'duration': 90,
        'place': 'Gymnase',
        'type': 'Match-amical',
        'description': 'Entrée libre pour les supporters.',
        'group': 'group-1',
      },
    ]);
    await afficher(
      tester,
      MockClient((request) async {
        if (request.url.path == '/event') return http.Response(event, 200);
        if (request.url.path == '/event/match-1/participants') {
          return http.Response('[{"user":"1","participe":true}]', 200);
        }
        return http.Response('[]', 200);
      }),
    );

    await tester.tap(find.text('15'));
    await tester.pumpAndSettle();

    expect(find.text('Match à domicile'), findsNWidgets(2));
    expect(find.text('MATCH AMICAL'), findsOneWidget);
    expect(find.text('Entrée libre pour les supporters.'), findsOneWidget);
    expect(find.text('18:00 - 19:30'), findsNWidgets(2));
    await tester.tap(find.text('Fermer'));
    await tester.pumpAndSettle();
    expect(find.text('PROCHAINS ÉVÈNEMENTS'), findsOneWidget);
  });
}
