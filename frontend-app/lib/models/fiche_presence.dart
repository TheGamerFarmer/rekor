class FichePresence {
  const FichePresence({
    required this.id,
    required this.equipeId,
    required this.date,
    this.presences = const {},
  });

  final int id;
  final int equipeId;
  final DateTime date;
  final Map<String, bool> presences; // clé = id de l'utilisateur

  FichePresence copyWith({Map<String, bool>? presences}) {
    return FichePresence(
      id: id,
      equipeId: equipeId,
      date: date,
      presences: presences ?? this.presences,
    );
  }
}
