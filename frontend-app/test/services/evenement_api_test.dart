import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_app/api/api_client.dart';
import 'package:frontend_app/services/evenement_api.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  final original = ApiClient.instance;

  tearDown(() => ApiClient.instance = original);

  void installer(http.Client client) {
    ApiClient.instance = ApiClient('http://localhost', client: client)
      ..setAccessToken('e30.eyJzdWIiOiIxIn0.sig');
  }

  test('retourne les participants pour le token de la session', () async {
    installer(
      MockClient((request) async {
        expect(request.url.path, '/event/event-1/participants');
        return http.Response(
          jsonEncode([
            {'user': '2', 'participe': true},
            {'user': '1', 'participe': true},
          ]),
          200,
        );
      }),
    );

    expect(await EvenementApi.maPresence('event-1'), isTrue);
  });

  test(
    'retourne false, null si absent ou null en cas de réponse invalide',
    () async {
      final reponses = <String>[
        '[{"user":"1","participe":false}]',
        '[{"user":"2","participe":true}]',
        '[]',
      ];
      installer(
        MockClient((_) async => http.Response(reponses.removeAt(0), 200)),
      );

      expect(await EvenementApi.maPresence('event-1'), isFalse);
      expect(await EvenementApi.maPresence('event-1'), isNull);
      expect(await EvenementApi.maPresence('event-1'), isNull);

      installer(MockClient((_) async => http.Response('no', 503)));
      expect(await EvenementApi.maPresence('event-1'), isNull);
    },
  );

  test('réessaie une inscription en PUT après un refus du POST', () async {
    final methodes = <String>[];
    installer(
      MockClient((request) async {
        methodes.add(request.method);
        expect(jsonDecode(request.body), {'participate': 'true'});
        return http.Response('', request.method == 'POST' ? 409 : 204);
      }),
    );

    await EvenementApi.participer('event-1', true);
    expect(methodes, ['POST', 'PUT']);
  });

  test('signale les échecs de participation et de récupération', () async {
    installer(MockClient((_) async => http.Response('refus', 500)));
    await expectLater(
      EvenementApi.participer('event-1', false),
      throwsA(isA<Exception>()),
    );
    await expectLater(EvenementApi.lister(), throwsA(isA<Exception>()));
    await expectLater(
      EvenementApi.participants('event-1'),
      throwsA(isA<Exception>()),
    );
    await expectLater(
      EvenementApi.nomsUtilisateurs(),
      throwsA(isA<Exception>()),
    );
  });

  test('normalise les noms utilisateur avec les champs facultatifs', () async {
    installer(
      MockClient(
        (_) async => http.Response(
          '[{"id":1,"firstName":" Léa ","name":" Martin "},'
          '{"id":2,"firstName":"Tom"},{"id":3,"name":"Durand"},'
          '{"id":4}]',
          200,
        ),
      ),
    );

    expect(await EvenementApi.nomsUtilisateurs(), {
      '1': 'Léa Martin',
      '2': 'Tom',
      '3': 'Durand',
      '4': '',
    });
  });
}
