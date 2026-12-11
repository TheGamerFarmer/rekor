import 'package:flutter/material.dart';

class EvenementCard extends StatefulWidget {
  const EvenementCard({
    super.key,
    required this.titre,
    required this.date,
    required this.horaire,
    required this.lieu,
    required this.couleurFond,
    required this.couleurTexte,
    required this.couleurAccent,
    this.type = '', // NOUVEAU : affiche un badge si renseigné
    this.dateTime, // NOUVEAU : affiche le bloc date si renseigné
    this.present = false,
    this.onChanged,
  });

  final String titre;
  final String date;
  final String horaire;
  final String lieu;
  final Color couleurFond;
  final Color couleurTexte;

  // Couleur du rond quand on est "présent"
  final Color couleurAccent;

  final String type;
  final DateTime? dateTime;

  // État de départ de l'interrupteur
  final bool present;

  // Appelé quand on change l'interrupteur (true = présent, false = absent)
  final ValueChanged<bool>? onChanged;

  @override
  State<EvenementCard> createState() => _EvenementCardState();
}

class _EvenementCardState extends State<EvenementCard> {
  static const _mois = [
    'JANV.',
    'FÉVR.',
    'MARS',
    'AVR.',
    'MAI',
    'JUIN',
    'JUIL.',
    'AOÛT',
    'SEPT.',
    'OCT.',
    'NOV.',
    'DÉC.',
  ];

  late bool _present = widget.present;

  // Si la présence change ailleurs (autre page, backend...),
  // l'interrupteur se remet à jour
  @override
  void didUpdateWidget(covariant EvenementCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.present != widget.present) {
      _present = widget.present;
    }
  }

  @override
  Widget build(BuildContext context) {
    final texte = widget.couleurTexte;

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: widget.couleurFond,
        borderRadius: BorderRadius.circular(20),
        boxShadow: const [
          BoxShadow(
            color: Colors.black38,
            blurRadius: 12,
            offset: Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        children: [
          // Partie haute : date + informations
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (widget.dateTime != null) ...[
                  _blocDate(widget.dateTime!),
                  const SizedBox(width: 16),
                ],
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (widget.type.isNotEmpty) ...[
                        _badge(),
                        const SizedBox(height: 8),
                      ],
                      Text(
                        widget.titre,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: texte,
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                          height: 1.2,
                        ),
                      ),
                      const SizedBox(height: 10),
                      if (widget.dateTime == null) ...[
                        _ligne(Icons.event, widget.date),
                        const SizedBox(height: 4),
                      ],
                      _ligne(Icons.schedule, widget.horaire),
                      const SizedBox(height: 4),
                      _ligne(Icons.location_on, widget.lieu),
                    ],
                  ),
                ),
              ],
            ),
          ),

          Divider(height: 1, color: texte.withValues(alpha: 0.2)),

          // Partie basse : statut + interrupteur
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
            child: Row(
              children: [
                Icon(
                  _present ? Icons.check_circle : Icons.cancel_outlined,
                  size: 20,
                  color: texte,
                ),
                const SizedBox(width: 8),
                Text(
                  _present ? 'PRÉSENT' : 'ABSENT',
                  style: TextStyle(
                    color: texte,
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                    letterSpacing: 0.5,
                  ),
                ),
                const Spacer(),
                _interrupteur(),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // Jour en gros + mois, couleurs inversées (texte <-> fond)
  Widget _blocDate(DateTime d) {
    return Container(
      width: 60,
      padding: const EdgeInsets.symmetric(vertical: 10),
      decoration: BoxDecoration(
        color: widget.couleurTexte,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        children: [
          Text(
            '${d.day}',
            style: TextStyle(
              color: widget.couleurFond,
              fontSize: 26,
              fontWeight: FontWeight.bold,
              height: 1,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            _mois[d.month - 1],
            style: TextStyle(
              color: widget.couleurFond,
              fontSize: 11,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }

  // Petite pastille avec le type d'évènement
  Widget _badge() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(
        border: Border.all(color: widget.couleurTexte, width: 1.2),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        widget.type.replaceAll('-', ' ').toUpperCase(),
        style: TextStyle(
          color: widget.couleurTexte,
          fontSize: 10,
          fontWeight: FontWeight.bold,
          letterSpacing: 0.5,
        ),
      ),
    );
  }

  // Icône + texte (horaire, lieu)
  Widget _ligne(IconData icone, String texte) {
    return Row(
      children: [
        Icon(icone, size: 16, color: widget.couleurTexte),
        const SizedBox(width: 6),
        Flexible(
          child: Text(
            texte,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: widget.couleurTexte,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ],
    );
  }

  Widget _interrupteur() {
    return GestureDetector(
      onTap: () {
        setState(() => _present = !_present);
        // On prévient la page pour qu'elle mette à jour l'évènement
        widget.onChanged?.call(_present);
      },
      child: Container(
        width: 76,
        height: 38,
        padding: const EdgeInsets.all(5),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(19),
        ),
        child: AnimatedAlign(
          duration: const Duration(milliseconds: 200),
          alignment: _present ? Alignment.centerRight : Alignment.centerLeft,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            width: 28,
            height: 28,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: _present ? widget.couleurAccent : const Color(0xFFC8C8C8),
            ),
          ),
        ),
      ),
    );
  }
}
