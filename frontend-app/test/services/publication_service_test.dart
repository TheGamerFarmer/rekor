import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_app/api/api_client.dart';
import 'package:frontend_app/services/publication_service.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  final original = ApiClient.instance;

  setUp(() => FlutterSecureStorage.setMockInitialValues({}));
  tearDown(() => ApiClient.instance = original);

  test('liste les publications et décode les accents', () async {
    ApiClient.instance = ApiClient(
      'http://localhost',
      client: MockClient((request) async {
        expect(request.method, 'GET');
        expect(request.url.path, '/publication');
        return http.Response(
          '[{"id":"1","title":"Équipe","date":"2026-12-20T00:00:00Z"}]',
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final actualites = await PublicationService().lister();

    expect(actualites, hasLength(1));
    expect(actualites.single.titre, 'Équipe');
  });

  test('signale un contenu non liste ou une erreur API', () async {
    ApiClient.instance = ApiClient(
      'http://localhost',
      client: MockClient(
        (_) async => http.Response('{"message":"indisponible"}', 200),
      ),
    );
    await expectLater(PublicationService().lister(), throwsA(isA<Exception>()));

    ApiClient.instance = ApiClient(
      'http://localhost',
      client: MockClient(
        (_) async => http.Response('{"message":"accès refusé"}', 403),
      ),
    );
    await expectLater(
      PublicationService().lister(),
      throwsA(
        predicate(
          (error) =>
              error is Exception && error.toString().contains('accès refusé'),
        ),
      ),
    );
  });

  test('utilise le message de limite de requêtes', () async {
    ApiClient.instance = ApiClient(
      'http://localhost',
      client: MockClient((_) async => http.Response('trop vite', 429)),
    );

    await expectLater(
      PublicationService().lister(),
      throwsA(
        predicate(
          (error) =>
              error is Exception &&
              error.toString().contains('Trop de requêtes'),
        ),
      ),
    );
  });
}
