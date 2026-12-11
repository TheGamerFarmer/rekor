import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/actualite.dart';

import 'package:flutter/foundation.dart';

class PublicationService {
  // Émulateur Android : 10.0.2.2 | simulateur iOS / web / desktop : localhost
  // Téléphone réel : l'IP de ton PC (ex. 192.168.1.20)
  static const _base = 'http://10.0.2.2:8081/api';
  Future<List<Actualite>> lister() async {
    final uri = Uri.parse('$_base/publication');
    final rep = await http
        .get(uri, headers: {'Accept': 'application/json'})
        .timeout(const Duration(seconds: 10));

    if (rep.statusCode == 429) {
      throw Exception('Trop de requêtes, réessaie dans un instant.');
    }
    if (rep.statusCode != 200) {
      throw Exception('Erreur serveur (${rep.statusCode})');
    }

    final corps = utf8.decode(rep.bodyBytes);
    if (!corps.trimLeft().startsWith('[')) {
      debugPrint(
        'Réponse inattendue de $uri : ${corps.substring(0, 200.clamp(0, corps.length))}',
      );
      throw Exception('Le serveur n\'a pas renvoyé du JSON (URL : $uri)');
    }

    final data = jsonDecode(corps) as List;
    return data
        .map((e) => Actualite.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}
