//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of rekor_api;

class PublicationDetails {
  /// Returns a new [PublicationDetails] instance.
  PublicationDetails({
    required this.id,
    required this.title,
    required this.summary,
    required this.body,
    required this.date,
  });

  String id;

  String title;

  String summary;

  String body;

  String date;

  @override
  bool operator ==(Object other) => identical(this, other) || other is PublicationDetails &&
    other.id == id &&
    other.title == title &&
    other.summary == summary &&
    other.body == body &&
    other.date == date;

  @override
  int get hashCode =>
    // ignore: unnecessary_parenthesis
    (id.hashCode) +
    (title.hashCode) +
    (summary.hashCode) +
    (body.hashCode) +
    (date.hashCode);

  @override
  String toString() => 'PublicationDetails[id=$id, title=$title, summary=$summary, body=$body, date=$date]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
      json[r'id'] = this.id;
      json[r'title'] = this.title;
      json[r'summary'] = this.summary;
      json[r'body'] = this.body;
      json[r'date'] = this.date;
    return json;
  }

  /// Returns a new [PublicationDetails] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static PublicationDetails? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "PublicationDetails[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "PublicationDetails[id]" has a null value in JSON.');
        assert(json.containsKey(r'title'), 'Required key "PublicationDetails[title]" is missing from JSON.');
        assert(json[r'title'] != null, 'Required key "PublicationDetails[title]" has a null value in JSON.');
        assert(json.containsKey(r'summary'), 'Required key "PublicationDetails[summary]" is missing from JSON.');
        assert(json[r'summary'] != null, 'Required key "PublicationDetails[summary]" has a null value in JSON.');
        assert(json.containsKey(r'body'), 'Required key "PublicationDetails[body]" is missing from JSON.');
        assert(json[r'body'] != null, 'Required key "PublicationDetails[body]" has a null value in JSON.');
        assert(json.containsKey(r'date'), 'Required key "PublicationDetails[date]" is missing from JSON.');
        assert(json[r'date'] != null, 'Required key "PublicationDetails[date]" has a null value in JSON.');
        return true;
      }());

      return PublicationDetails(
        id: mapValueOfType<String>(json, r'id')!,
        title: mapValueOfType<String>(json, r'title')!,
        summary: mapValueOfType<String>(json, r'summary')!,
        body: mapValueOfType<String>(json, r'body')!,
        date: mapValueOfType<String>(json, r'date')!,
      );
    }
    return null;
  }

  static List<PublicationDetails> listFromJson(dynamic json, {bool growable = false,}) {
    final result = <PublicationDetails>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = PublicationDetails.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, PublicationDetails> mapFromJson(dynamic json) {
    final map = <String, PublicationDetails>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = PublicationDetails.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of PublicationDetails-objects as value to a dart map
  static Map<String, List<PublicationDetails>> mapListFromJson(dynamic json, {bool growable = false,}) {
    final map = <String, List<PublicationDetails>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = PublicationDetails.listFromJson(entry.value, growable: growable,);
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'title',
    'summary',
    'body',
    'date',
  };
}

