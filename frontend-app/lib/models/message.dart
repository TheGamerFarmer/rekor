class Message {
  const Message({
    required this.id,
    required this.corps,
    required this.auteur,
    required this.date,
  });

  final String id;
  final String corps;
  final String auteur;
  final DateTime date;

  // Lit le format ISO, ou "Tue Dec 08 2026 15:05:59 GMT+0000 (...)"
  static DateTime _lireDate(String texte) {
    final iso = DateTime.tryParse(texte);
    if (iso != null) return iso.toLocal();

    const mois = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    final p = texte.split(' ');
    final h = p[4].split(':');
    final zone = p[5].substring(3); // "+0000"
    final ecart =
        Duration(
          hours: int.parse(zone.substring(1, 3)),
          minutes: int.parse(zone.substring(3, 5)),
        ) *
        (zone.startsWith('-') ? -1 : 1);

    return DateTime.utc(
      int.parse(p[3]),
      mois.indexOf(p[1]) + 1,
      int.parse(p[2]),
      int.parse(h[0]),
      int.parse(h[1]),
      int.parse(h[2]),
    ).subtract(ecart).toLocal();
  }

  factory Message.fromJson(
    Map<String, dynamic> json, {
    required String moiId,
    required Map<String, String> noms,
  }) {
    final auteurId = json['author'] as String;
    return Message(
      id: json['id'] as String,
      corps: json['body'] as String,
      auteur: auteurId == moiId ? 'Moi' : noms[auteurId] ?? 'Inconnu',
      date: _lireDate(json['date'] as String),
    );
  }
}
