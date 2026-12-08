import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/groupe.dart';
import '../models/utilisateur.dart';
import '../models/message.dart';

class GroupeService {
  GroupeService({required this.token});

  // 10.0.2.2 = localhost vu depuis l'émulateur Android
  static const _baseUrl = 'http://10.0.2.2:3000';
  final String token;

  Map<String, String> get _headers => {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer $token',
  };

  void _verifier(http.Response r, int attendu) {
    if (r.statusCode != attendu) {
      String message = 'Erreur ${r.statusCode}';
      try {
        message = jsonDecode(r.body)['message'] ?? message;
      } catch (_) {}
      throw Exception(message);
    }
  }

  Future<List<Utilisateur>> utilisateurs() async {
    final r = await http.get(Uri.parse('$_baseUrl/users'), headers: _headers);
    _verifier(r, 200);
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

  Future<List<Groupe>> lister() async {
    final r = await http.get(Uri.parse('$_baseUrl/group'), headers: _headers);
    _verifier(r, 200);
    return (jsonDecode(r.body) as List)
        .map((j) => Groupe.fromJson(j as Map<String, dynamic>))
        .toList();
  }

  Future<Set<String>> membres(String groupeId) async {
    final r = await http.get(
      Uri.parse('$_baseUrl/group/$groupeId/members'),
      headers: _headers,
    );
    _verifier(r, 200);
    return (jsonDecode(r.body) as List).map((u) => u['id'] as String).toSet();
  }

  Future<void> creer({
    required String nom,
    required String proprietaireId,
    required Iterable<String> membreIds,
  }) async {
    final r = await http.post(
      Uri.parse('$_baseUrl/group'),
      headers: _headers,
      body: jsonEncode({
        'name': nom,
        'owner': proprietaireId,
        'members': membreIds.toList(),
      }),
    );
    _verifier(r, 201);
  }

  Future<void> ajouterMembre(String groupeId, String userId) async {
    final r = await http.post(
      Uri.parse('$_baseUrl/group/$groupeId/members/$userId'),
      headers: _headers,
    );
    _verifier(r, 201);
  }

  Future<void> retirerMembre(String groupeId, String userId) async {
    final r = await http.delete(
      Uri.parse('$_baseUrl/group/$groupeId/members/$userId'),
      headers: _headers,
    );
    _verifier(r, 204);
  }

  Future<List<Message>> messages(
    String groupeId, {
    required String moiId,
    required Map<String, String> noms,
  }) async {
    final r = await http.get(
      Uri.parse('$_baseUrl/group/$groupeId/messages'),
      headers: _headers,
    );
    _verifier(r, 200);
    return (jsonDecode(r.body) as List)
        .map((j) => Message.fromJson(j, moiId: moiId, noms: noms))
        .toList()
      ..sort((a, b) => a.date.compareTo(b.date));
  }

  Future<void> envoyerMessage(String groupeId, String texte) async {
    final r = await http.post(
      Uri.parse('$_baseUrl/group/$groupeId/messages'),
      headers: _headers,
      body: jsonEncode({'body': texte}),
    );
    _verifier(r, 201);
  }
}
