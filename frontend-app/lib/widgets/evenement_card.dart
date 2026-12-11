import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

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
    this.type = '', // affiche un badge si renseigné
    this.dateTime, // affiche le bloc date si renseigné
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

  static const _jours = [
    'LUN.',
    'MAR.',
    'MER.',
    'JEU.',
    'VEN.',
    'SAM.',
    'DIM.',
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
    final fond = widget.couleurFond;
    final texte = widget.couleurTexte;
    final fondFonce = Color.lerp(fond, Colors.black, 0.22)!;

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        // Léger dégradé pour donner du relief
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [fond, fondFonce],
        ),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: texte.withValues(alpha: 0.12)),
        boxShadow: [
          // Halo de la couleur de la carte + ombre portée
          BoxShadow(
            color: fond.withValues(alpha: 0.35),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
          const BoxShadow(
            color: Colors.black26,
            blurRadius: 8,
            offset: Offset(0, 3),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: Column(
          children: [
            // Partie haute : date + informations
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 14),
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
                            fontWeight: FontWeight.w800,
                            height: 1.2,
                          ),
                        ),
                        const SizedBox(height: 12),
                        if (widget.dateTime == null) ...[
                          _ligne(Icons.event_rounded, widget.date),
                          const SizedBox(height: 8),
                        ],
                        _ligne(Icons.schedule_rounded, widget.horaire),
                        const SizedBox(height: 8),
                        _ligne(Icons.location_on_rounded, widget.lieu),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // Partie basse : bandeau statut + interrupteur
            _barreStatut(),
          ],
        ),
      ),
    );
  }

  // Bandeau du bas, légèrement teinté
  Widget _barreStatut() {
    final texte = widget.couleurTexte;

    return Container(
      color: texte.withValues(alpha: 0.1),
      padding: const EdgeInsets.fromLTRB(16, 10, 12, 10),
      child: Row(
        children: [
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 200),
            child: Row(
              key: ValueKey(_present),
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  _present ? Icons.check_circle_rounded : Icons.cancel_outlined,
                  size: 20,
                  color: texte,
                ),
                const SizedBox(width: 8),
                Text(
                  _present ? 'PRÉSENT' : 'ABSENT',
                  style: TextStyle(
                    color: texte,
                    fontWeight: FontWeight.w800,
                    fontSize: 13,
                    letterSpacing: 0.8,
                  ),
                ),
              ],
            ),
          ),
          const Spacer(),
          _interrupteur(),
        ],
      ),
    );
  }

  // Jour de la semaine + jour en gros + mois, couleurs inversées (texte <-> fond)
  Widget _blocDate(DateTime d) {
    final fond = widget.couleurFond;

    return Container(
      width: 62,
      padding: const EdgeInsets.symmetric(vertical: 10),
      decoration: BoxDecoration(
        color: widget.couleurTexte,
        borderRadius: BorderRadius.circular(16),
        boxShadow: const [
          BoxShadow(color: Colors.black26, blurRadius: 6, offset: Offset(0, 3)),
        ],
      ),
      child: Column(
        children: [
          Text(
            _jours[d.weekday - 1],
            style: TextStyle(
              color: fond.withValues(alpha: 0.7),
              fontSize: 10,
              fontWeight: FontWeight.w800,
              letterSpacing: 0.5,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            '${d.day}',
            style: TextStyle(
              color: fond,
              fontSize: 28,
              fontWeight: FontWeight.w900,
              height: 1,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            _mois[d.month - 1],
            style: TextStyle(
              color: fond,
              fontSize: 11,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }

  // Petite pastille avec le type d'évènement
  Widget _badge() {
    final texte = widget.couleurTexte;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(
        color: texte.withValues(alpha: 0.15),
        border: Border.all(color: texte.withValues(alpha: 0.6), width: 1),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        widget.type.replaceAll('-', ' ').toUpperCase(),
        style: TextStyle(
          color: texte,
          fontSize: 10,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.6,
        ),
      ),
    );
  }

  // Icône dans une pastille + texte (horaire, lieu)
  Widget _ligne(IconData icone, String texte) {
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.all(5),
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: widget.couleurTexte.withValues(alpha: 0.15),
          ),
          child: Icon(icone, size: 14, color: widget.couleurTexte),
        ),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            texte,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: widget.couleurTexte,
              fontWeight: FontWeight.w600,
              fontSize: 14,
            ),
          ),
        ),
      ],
    );
  }

  Widget _interrupteur() {
    // Icône lisible quelle que soit la couleur d'accent
    final iconePresent =
        ThemeData.estimateBrightnessForColor(widget.couleurAccent) ==
            Brightness.dark
        ? Colors.white
        : Colors.black87;

    return Semantics(
      button: true,
      toggled: _present,
      label: 'Présence',
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () {
          HapticFeedback.selectionClick();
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
            boxShadow: const [
              BoxShadow(
                color: Colors.black26,
                blurRadius: 4,
                offset: Offset(0, 2),
              ),
            ],
          ),
          child: AnimatedAlign(
            duration: const Duration(milliseconds: 220),
            curve: Curves.easeOutBack,
            alignment: _present ? Alignment.centerRight : Alignment.centerLeft,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 220),
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: _present
                    ? widget.couleurAccent
                    : const Color(0xFFC8C8C8),
              ),
              child: Icon(
                _present ? Icons.check_rounded : Icons.close_rounded,
                size: 18,
                color: _present ? iconePresent : Colors.white,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
