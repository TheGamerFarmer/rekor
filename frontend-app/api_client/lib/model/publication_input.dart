//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of rekor_api;

class PublicationInput {
  /// Returns a new [PublicationInput] instance.
  PublicationInput({
    required this.title,
    required this.summary,
    required this.body,
    required this.date,
    required this.association,
  });

  String title;

  String summary;

  String body;

  DateTime date;

  String association;

  @override
  bool operator ==(Object other) => identical(this, other) || other is PublicationInput &&
    other.title == title &&
    other.summary == summary &&
    other.body == body &&
    other.date == date &&
    other.association == association;

  @override
  int get hashCode =>
    // ignore: unnecessary_parenthesis
    (title.hashCode) +
    (summary.hashCode) +
    (body.hashCode) +
    (date.hashCode) +
    (association.hashCode);

  @override
  String toString() => 'PublicationInput[title=$title, summary=$summary, body=$body, date=$date, association=$association]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
      json[r'title'] = this.title;
      json[r'summary'] = this.summary;
      json[r'body'] = this.body;
      json[r'date'] = this.date.toUtc().toIso8601String();
      json[r'association'] = this.association;
    return json;
  }

  /// Returns a new [PublicationInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PublicationInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'title'), 'Required key "PublicationInput[title]" is missing from JSON.');
        assert(json[r'title'] != null, 'Required key "PublicationInput[title]" has a null value in JSON.');
        assert(json.containsKey(r'summary'), 'Required key "PublicationInput[summary]" is missing from JSON.');
        assert(json[r'summary'] != null, 'Required key "PublicationInput[summary]" has a null value in JSON.');
        assert(json.containsKey(r'body'), 'Required key "PublicationInput[body]" is missing from JSON.');
        assert(json[r'body'] != null, 'Required key "PublicationInput[body]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "PublicationInput[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "PublicationInput[date]" has a null value in JSON.');
        assert(json.containsKey(r'association'), 'Required key "PublicationInput[association]" is missing from JSON.');
        assert(json[r'association'] != null, 'Required key "PublicationInput[association]" has a null value in JSON.');
        return true;
      }());

      return PublicationInput(
        title: mapValueOfType<String>(json, r'title')!,
        summary: mapValueOfType<String>(json, r'summary')!,
        body: mapValueOfType<String>(json, r'body')!,
        date: mapDateTime(json, r'date', r'')!,
        association: mapValueOfType<String>(json, r'association')!,
      );
    }
    return null;
  }

  static List<PublicationInput> listFromJson(dynamic json, {bool growable = false,}) {
    final result = <PublicationInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PublicationInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PublicationInput> mapFromJson(dynamic json) {
    final map = <String, PublicationInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PublicationInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PublicationInput-objects as value to a dart map
  static Map<String, List<PublicationInput>> mapListFromJson(dynamic json, {bool growable = false,}) {
    final map = <String, List<PublicationInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PublicationInput.listFromJson(entry.value, growable: growable,);
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'title',
    'summary',
    'body',
    'date',
    'association',
  };
}

