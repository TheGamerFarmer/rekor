// À placer dans lib/mobile_pages/actualites_page.dart
import 'package:flutter/material.dart';

import '../layouts/main_layout.dart';
import '../models/actualite.dart';
import '../services/publication_service.dart';

class ActualitesPage extends StatefulWidget {
  const ActualitesPage({super.key, this.chargerActualites});

  final Future<List<Actualite>> Function()? chargerActualites;

  @override
  State<ActualitesPage> createState() => _ActualitesPageState();
}

class _ActualitesPageState extends State<ActualitesPage> {
  static const _jaune = Color(0xFFFFD60A);
  static const _bleu = Color(0xFF2556C4);
  static const _bleuClair = Color(
    0xFF7FA6FF,
  ); // pour icônes / texte sur fond sombre
  static const _fond = Color(0xFF303030);

  static const _jours = [
    'lundi',
    'mardi',
    'mercredi',
    'jeudi',
    'vendredi',
    'samedi',
    'dimanche',
  ];
  static const _moisNoms = [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre',
  ];

  final _service = PublicationService();

  List<Actualite> _actualites = [];
  bool _chargement = true;
  String? _erreur;
  bool _afficherPasses = false;

  @override
  void initState() {
    super.initState();
    _charger();
  }

  // Charge les publications depuis l'API
  Future<void> _charger({bool silencieux = false}) async {
    if (!silencieux) {
      setState(() {
        _chargement = true;
        _erreur = null;
      });
    }
    try {
      final data =
          await (widget.chargerActualites?.call() ?? _service.lister());
      if (!mounted) return;
      setState(() {
        _actualites = data;
        _erreur = null;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _erreur = e.toString().replaceFirst('Exception: ', '');
      });
    } finally {
      if (mounted) setState(() => _chargement = false);
    }
  }

  // ---------- Dates ----------

  String _deux(int n) => n.toString().padLeft(2, '0');

  String _formatDate(DateTime d) =>
      '${_deux(d.day)}/${_deux(d.month)}/${d.year}';

  // Ex : "samedi 19 décembre 2026"
  String _dateComplete(DateTime d) {
    final jour = d.day == 1 ? '1er' : '${d.day}';
    return '${_jours[d.weekday - 1]} $jour ${_moisNoms[d.month - 1]} ${d.year}';
  }

  String _dateRelative(DateTime d) {
    final now = DateTime.now();
    final jour = DateTime(d.year, d.month, d.day);
    final auj = DateTime(now.year, now.month, now.day);
    final diff = auj.difference(jour).inDays;

    if (diff == 0) return "Aujourd'hui";
    if (diff == 1) return 'Hier';
    if (diff == -1) return 'Demain';
    if (diff > 1 && diff < 7) return 'Il y a $diff jours';
    if (diff < -1 && diff > -7) return 'Dans ${-diff} jours';
    return _formatDate(d);
  }

  // ---------- Petits widgets ----------

  Widget _dateChip(DateTime d, {bool complete = false}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: _bleu.withValues(alpha: 0.3),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _bleuClair.withValues(alpha: 0.5)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.calendar_today_rounded, size: 12, color: _bleuClair),
          const SizedBox(width: 6),
          Text(
            complete ? _dateComplete(d) : _dateRelative(d),
            style: const TextStyle(color: Colors.white, fontSize: 12),
          ),
        ],
      ),
    );
  }

  Widget _badgeUne() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: _jaune,
        borderRadius: BorderRadius.circular(20),
      ),
      child: const Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.bolt_rounded, size: 14, color: Colors.black),
          SizedBox(width: 2),
          Text(
            'À LA UNE',
            style: TextStyle(
              color: Colors.black,
              fontSize: 11,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.5,
            ),
          ),
        ],
      ),
    );
  }

  Widget _lireLaSuite() {
    return const Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          'Lire la suite',
          style: TextStyle(
            color: _jaune,
            fontSize: 12,
            fontWeight: FontWeight.bold,
          ),
        ),
        SizedBox(width: 4),
        Icon(Icons.arrow_forward_rounded, size: 14, color: _jaune),
      ],
    );
  }

  // ---------- Article complet ----------

  void _ouvrir(Actualite a) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF1C1C1E),
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.85,
      ),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        side: BorderSide(color: _bleu, width: 2),
      ),
      builder: (_) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Poignée
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: _bleuClair,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 18),
              Flexible(
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _dateChip(a.date, complete: true),
                      const SizedBox(height: 14),
                      Text(
                        a.titre,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 22,
                          fontWeight: FontWeight.w900,
                          height: 1.2,
                        ),
                      ),
                      if (a.resume.isNotEmpty) ...[
                        const SizedBox(height: 10),
                        Text(
                          a.resume,
                          style: const TextStyle(
                            color: _jaune,
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                      const SizedBox(height: 16),
                      Divider(
                        color: _bleu.withValues(alpha: 0.7),
                        thickness: 1.5,
                      ),
                      const SizedBox(height: 12),
                      Text(
                        a.corps,
                        style: const TextStyle(
                          color: Colors.white70,
                          fontSize: 15,
                          height: 1.5,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ---------- Cartes ----------

  // Première actualité, mise en avant
  Widget _carteUne(Actualite a) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(24),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => _ouvrir(a),
          child: Ink(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  _bleu.withValues(alpha: 0.8),
                  _fond.withValues(alpha: 0.9),
                ],
              ),
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: _bleuClair.withValues(alpha: 0.5)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(children: [_badgeUne(), const Spacer(), _dateChip(a.date)]),
                const SizedBox(height: 16),
                Text(
                  a.titre,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 22,
                    fontWeight: FontWeight.w900,
                    height: 1.2,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  a.resume.isNotEmpty ? a.resume : a.corps,
                  maxLines: 3,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Colors.white70,
                    fontSize: 14,
                    height: 1.4,
                  ),
                ),
                const SizedBox(height: 14),
                _lireLaSuite(),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // Cartes suivantes, avec une barre jaune à gauche
  Widget _carte(Actualite a) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(20),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => _ouvrir(a),
          child: Ink(
            width: double.infinity,
            decoration: BoxDecoration(
              color: _fond.withValues(alpha: 0.85),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: Colors.white10),
            ),
            child: IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Container(
                    width: 4,
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [_jaune, _bleu],
                      ),
                    ),
                  ),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _dateChip(a.date),
                          const SizedBox(height: 10),
                          Text(
                            a.titre,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            a.resume.isNotEmpty ? a.resume : a.corps,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white70,
                              fontSize: 13,
                              height: 1.35,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const Padding(
                    padding: EdgeInsets.only(right: 12),
                    child: Center(
                      child: Icon(
                        Icons.chevron_right_rounded,
                        color: Colors.white38,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  // ---------- États ----------

  Widget _etatVide() {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 48),
      child: Center(
        child: Column(
          children: [
            Icon(
              Icons.newspaper_rounded,
              size: 48,
              color: _bleuClair.withValues(alpha: 0.6),
            ),
            const SizedBox(height: 12),
            const Text(
              'Aucune actualité pour le moment.',
              style: TextStyle(color: Colors.white70),
            ),
          ],
        ),
      ),
    );
  }

  Widget _aucuneAVenir() {
    return const Padding(
      padding: EdgeInsets.symmetric(vertical: 24),
      child: Text(
        'Aucune actualité à venir.',
        style: TextStyle(color: Colors.white70),
      ),
    );
  }

  Widget _boutonPassees(int nombre) {
    return Padding(
      padding: const EdgeInsets.only(top: 8, bottom: 16),
      child: SizedBox(
        width: double.infinity,
        child: OutlinedButton.icon(
          onPressed: () => setState(() => _afficherPasses = !_afficherPasses),
          style: OutlinedButton.styleFrom(
            foregroundColor: _bleuClair,
            backgroundColor: _bleu.withValues(alpha: 0.15),
            side: BorderSide(color: _bleuClair.withValues(alpha: 0.5)),
            padding: const EdgeInsets.symmetric(vertical: 14),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
            ),
          ),
          icon: Icon(
            _afficherPasses ? Icons.expand_less_rounded : Icons.history_rounded,
          ),
          label: Text(
            _afficherPasses
                ? 'Masquer les actualités passées'
                : 'Voir les actualités passées ($nombre)',
          ),
        ),
      ),
    );
  }

  Widget _etatErreur() {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 40),
      child: Center(
        child: Column(
          children: [
            const Icon(
              Icons.cloud_off_rounded,
              size: 48,
              color: Colors.redAccent,
            ),
            const SizedBox(height: 12),
            Text(
              _erreur!,
              textAlign: TextAlign.center,
              style: const TextStyle(color: Colors.white70),
            ),
            const SizedBox(height: 16),
            FilledButton.icon(
              onPressed: _charger,
              style: FilledButton.styleFrom(
                backgroundColor: _jaune,
                foregroundColor: Colors.black,
              ),
              icon: const Icon(Icons.refresh_rounded),
              label: const Text('Réessayer'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final debutJour = DateTime(now.year, now.month, now.day);

    // À venir : la plus proche en premier
    final aVenir =
        _actualites.where((a) => !a.date.isBefore(debutJour)).toList()
          ..sort((a, b) => a.date.compareTo(b.date));

    // Passées : la plus récente en premier
    final passees =
        _actualites.where((a) => a.date.isBefore(debutJour)).toList()
          ..sort((a, b) => b.date.compareTo(a.date));

    return MainLayout(
      child: RefreshIndicator(
        color: Colors.black,
        backgroundColor: _jaune,
        edgeOffset: 120,
        onRefresh: () => _charger(silencieux: true),
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 130, 16, 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'ACTUALITÉS',
                style: TextStyle(
                  color: _jaune,
                  fontSize: 32,
                  fontWeight: FontWeight.w900,
                ),
              ),
              const SizedBox(height: 6),
              // Petit soulignement jaune + bleu
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: _jaune,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                  const SizedBox(width: 4),
                  Container(
                    width: 20,
                    height: 4,
                    decoration: BoxDecoration(
                      color: _bleu,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              const Text(
                'Les dernières nouvelles du club',
                style: TextStyle(color: Colors.white60, fontSize: 14),
              ),
              const SizedBox(height: 20),
              if (_chargement)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 48),
                  child: Center(
                    child: CircularProgressIndicator(color: _jaune),
                  ),
                )
              else if (_erreur != null && _actualites.isEmpty)
                _etatErreur()
              else if (_actualites.isEmpty)
                _etatVide()
              else ...[
                if (aVenir.isNotEmpty) ...[
                  _carteUne(aVenir.first),
                  for (final a in aVenir.skip(1)) _carte(a),
                ] else
                  _aucuneAVenir(),
                if (passees.isNotEmpty) ...[
                  _boutonPassees(passees.length),
                  if (_afficherPasses)
                    for (final a in passees)
                      Opacity(opacity: 0.7, child: _carte(a)),
                ],
              ],
              const SizedBox(height: 130),
            ],
          ),
        ),
      ),
    );
  }
}
