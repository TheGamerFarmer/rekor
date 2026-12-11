import 'dart:convert';

import 'package:http/http.dart' as http;

import '../api/api_client.dart';
import '../models/groupe.dart';
import '../models/message.dart';
import '../models/utilisateur.dart';

class GroupeService {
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
          'Authorization': 'Bearer ${api.accessToken}',
        });
      if (corps != null) requete.body = jsonEncode(corps);
      return http.Response.fromStream(await requete.send());
    }

    var r = await tenter();
    if (r.statusCode == 401 && await api.refreshAccessToken()) {
      r = await tenter();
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

  Future<List<Groupe>> lister() async {
    final r = await _appeler('GET', '/group');
    return (jsonDecode(r.body) as List)
        .map((j) => Groupe.fromJson(j as Map<String, dynamic>))
        .toList();
  }

  Future<Set<String>> membres(String groupeId) async {
    final r = await _appeler('GET', '/group/$groupeId/members');
    return (jsonDecode(r.body) as List).map((u) => u['id'] as String).toSet();
  }

  Future<List<Utilisateur>> utilisateurs() async {
    final r = await _appeler('GET', '/users');
    return (jsonDecode(r.body) as List)
        .map(
          (u) => Utilisateur(
            id: u['id'] as String,
            prenom: u['firstName'] as String? ?? '',
            nom: u['name'] as String? ?? '',
          ),
        )
        .toList();
  }

  Future<void> creer({
    required String nom,
    required String proprietaireId,
    required Iterable<String> membreIds,
  }) async {
    await _appeler(
      'POST',
      '/group',
      corps: {
        'name': nom,
        'owner': proprietaireId,
        'members': membreIds.toList(),
      },
      attendu: 201,
    );
  }

  Future<void> ajouterMembre(String groupeId, String userId) async {
    await _appeler('POST', '/group/$groupeId/members/$userId', attendu: 201);
  }

  Future<void> retirerMembre(String groupeId, String userId) async {
    await _appeler('DELETE', '/group/$groupeId/members/$userId', attendu: 204);
  }

  Future<List<Message>> messages(
    String groupeId, {
    required String moiId,
    required Map<String, String> noms,
  }) async {
    final r = await _appeler('GET', '/group/$groupeId/messages');
    return (jsonDecode(r.body) as List)
        .map((j) => Message.fromJson(j, moiId: moiId, noms: noms))
        .toList()
      ..sort((a, b) => a.date.compareTo(b.date));
  }

  Future<void> envoyerMessage(String groupeId, String texte) async {
    await _appeler(
      'POST',
      '/group/$groupeId/messages',
      corps: {'body': texte},
      attendu: 201,
    );
  }

  Future<void> modifierMessage(
    String groupeId,
    String messageId,
    String texte,
  ) async {
    await _appeler(
      'PATCH',
      '/group/$groupeId/messages/$messageId',
      corps: {'body': texte},
      attendu: 204,
    );
  }

  Future<void> supprimerMessage(String groupeId, String messageId) async {
    await _appeler(
      'DELETE',
      '/group/$groupeId/messages/$messageId',
      attendu: 204,
    );
  }

  Future<void> renommer(String groupeId, String nom) async {
    await _appeler(
      'PATCH',
      '/group/$groupeId',
      corps: {'name': nom},
      attendu: 204,
    );
  }
}
