class Actualite {
  final String id;
  final String titre;
  final String resume;
  final String corps;
  final DateTime date;

  const Actualite({
    required this.id,
    required this.titre,
    required this.resume,
    required this.corps,
    required this.date,
  });

  factory Actualite.fromJson(Map<String, dynamic> json) => Actualite(
    id: json['id'] as String,
    titre: json['title'] as String,
    resume: (json['summary'] ?? '') as String,
    corps: (json['body'] ?? '') as String,
    date: _parseDate(json['date'] as String),
  );

  static const _mois = [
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

  // Accepte l'ISO 8601 ("2025-03-15T10:30:00.000Z")
  // et le format JS ("Sat Mar 15 2025 10:30:00 GMT+0000 (...)")
  static DateTime _parseDate(String s) {
    final iso = DateTime.tryParse(s);
    if (iso != null) return iso.toLocal();

    final m = RegExp(
      r'^\w{3} (\w{3}) (\d{1,2}) (\d{4}) (\d{2}):(\d{2}):(\d{2}) GMT([+-])(\d{2})(\d{2})',
    ).firstMatch(s);
    if (m == null) throw FormatException('Date illisible : $s');

    final utc = DateTime.utc(
      int.parse(m[3]!),
      _mois.indexOf(m[1]!) + 1,
      int.parse(m[2]!),
      int.parse(m[4]!),
      int.parse(m[5]!),
      int.parse(m[6]!),
    );
    final decalage = Duration(
      hours: int.parse(m[8]!),
      minutes: int.parse(m[9]!),
    );
    // GMT+0200 => l'heure affichée est en avance sur l'UTC
    return (m[7] == '+' ? utc.subtract(decalage) : utc.add(decalage)).toLocal();
  }
}
