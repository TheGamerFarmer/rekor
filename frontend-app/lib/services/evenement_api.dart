import 'dart:convert';

import 'package:http/http.dart' as http;

import '../api/api_client.dart';
import '../listevenement.dart';

class EvenementApi {
  // Même mécanisme que GroupeService : token + renouvellement si 401
  static Future<http.Response> _appeler(
    String methode,
    String chemin, {
    Object? corps,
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
    return r;
  }

  static Future<List<Evenement>> lister() async {
    final r = await _appeler('GET', '/event');
    if (r.statusCode != 200) {
      throw Exception('Erreur ${r.statusCode} : ${r.body}');
    }
    return (jsonDecode(r.body) as List)
        .map((j) => Evenement.fromJson(j as Map<String, dynamic>))
        .toList();
  }

  static Future<void> participer(String id, bool present) async {
    final corps = {'participate': present.toString()}; // "true" ou "false"
    var r = await _appeler('POST', '/event/$id/register', corps: corps);
    // Déjà inscrit : le POST est refusé (400/409), on met à jour avec PUT
    if (r.statusCode == 409 || r.statusCode == 400) {
      r = await _appeler('PUT', '/event/$id/register', corps: corps);
    }
    if (r.statusCode >= 400) {
      throw Exception('Erreur ${r.statusCode} : ${r.body}');
    }
  }

  // Id de l'utilisateur connecté, lu dans le token (champ "sub")
  static String get _moiId {
    final partie = ApiClient.instance.accessToken!.split('.')[1];
    final texte = utf8.decode(base64Url.decode(base64Url.normalize(partie)));
    return jsonDecode(texte)['sub'] as String;
  }

  // true / false si tu es dans les participants, null sinon
  static Future<bool?> maPresence(String eventId) async {
    final r = await _appeler('GET', '/event/$eventId/participants');
    if (r.statusCode != 200) return null;
    for (final p in jsonDecode(r.body) as List) {
      if (p['user'] == _moiId) return p['participe'] == true;
    }
    return null;
  }

  // ---------- NOUVEAU : participants d'un événement ----------

  // Liste brute : [{id, event, participe, user}, ...]
  static Future<List<Map<String, dynamic>>> participants(String eventId) async {
    final r = await _appeler('GET', '/event/$eventId/participants');
    if (r.statusCode != 200) {
      throw Exception('Erreur ${r.statusCode} : ${r.body}');
    }
    return (jsonDecode(r.body) as List).cast<Map<String, dynamic>>();
  }

  // Correspondance id utilisateur -> "Prénom Nom"
  static Future<Map<String, String>> nomsUtilisateurs() async {
    final r = await _appeler('GET', '/users');
    if (r.statusCode != 200) {
      throw Exception('Erreur ${r.statusCode} : ${r.body}');
    }
    final noms = <String, String>{};
    for (final u in jsonDecode(r.body) as List) {
      final prenom = (u['firstName'] ?? '').toString().trim();
      final nom = (u['name'] ?? '').toString().trim();
      noms[u['id'].toString()] = [
        prenom,
        nom,
      ].where((s) => s.isNotEmpty).join(' ');
    }
    return noms;
  }
}
