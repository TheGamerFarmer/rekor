// À placer dans lib/services/publication_service.dart
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../api/api_client.dart';
import '../models/actualite.dart';

class PublicationService {
  // Envoie la requête ; si le token a expiré (401), le renouvelle et réessaie
  Future<http.Response> _appeler(
    String methode,
    String chemin, {
    Object? corps,
    int attendu = 200,
  }) async {
    final api = ApiClient.instance;

    Future<http.Response> tenter() async {
      final requete = http.Request(methode, Uri.parse('${api.baseUrl}$chemin'))
        ..headers.addAll({
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': 'Bearer ${api.accessToken}',
        });
      if (corps != null) requete.body = jsonEncode(corps);
      return http.Response.fromStream(await api.send(requete));
    }

    var r = await tenter();
    if (r.statusCode == 401 && await api.refreshAccessToken()) {
      r = await tenter();
    }

    if (r.statusCode == 429) {
      throw Exception('Trop de requêtes, réessaie dans un instant.');
    }
    if (r.statusCode != attendu) {
      String message = 'Erreur ${r.statusCode}';
      try {
        message = jsonDecode(r.body)['message'] ?? message;
      } catch (_) {}
      throw Exception(message);
    }
    return r;
  }

  Future<List<Actualite>> lister() async {
    final r = await _appeler('GET', '/publication');

    final corps = utf8.decode(r.bodyBytes);
    if (!corps.trimLeft().startsWith('[')) {
      throw Exception(
        'Le serveur n\'a pas renvoyé du JSON '
        '(${ApiClient.instance.baseUrl}/publication)',
      );
    }

    return (jsonDecode(corps) as List)
        .map((j) => Actualite.fromJson(j as Map<String, dynamic>))
        .toList();
  }
}
