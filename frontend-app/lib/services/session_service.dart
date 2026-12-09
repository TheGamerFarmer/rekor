import 'dart:convert';

// Utilisateur connecté
class Session {
  static String? token;

  // L'id est dans la partie centrale du token (champ "sub")
  static String get moiId {
    final partie = token!.split('.')[1];
    final texte = utf8.decode(base64Url.decode(base64Url.normalize(partie)));
    return jsonDecode(texte)['sub'] as String;
  }
}
