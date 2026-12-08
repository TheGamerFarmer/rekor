//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of rekor_api;

class EventGroupInput {
  /// Returns a new [EventGroupInput] instance.
  EventGroupInput({
    required this.name,
    this.members = const [],
  });

  String name;

  List<String> members;

  @override
  bool operator ==(Object other) => identical(this, other) || other is EventGroupInput &&
    other.name == name &&
    _deepEquality.equals(other.members, members);

  @override
  int get hashCode =>
    // ignore: unnecessary_parenthesis
    (name.hashCode) +
    (members.hashCode);

  @override
  String toString() => 'EventGroupInput[name=$name, members=$members]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
      json[r'name'] = this.name;
      json[r'members'] = this.members;
    return json;
  }

  /// Returns a new [EventGroupInput] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static EventGroupInput? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'name'), 'Required key "EventGroupInput[name]" is missing from JSON.');
        assert(json[r'name'] != null, 'Required key "EventGroupInput[name]" has a null value in JSON.');
        return true;
      }());

      return EventGroupInput(
        name: mapValueOfType<String>(json, r'name')!,
        members: json[r'members'] is Iterable
            ? (json[r'members'] as Iterable).cast<String>().toList(growable: false)
            : const [],
      );
    }
    return null;
  }

  static List<EventGroupInput> listFromJson(dynamic json, {bool growable = false,}) {
    final result = <EventGroupInput>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = EventGroupInput.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, EventGroupInput> mapFromJson(dynamic json) {
    final map = <String, EventGroupInput>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = EventGroupInput.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of EventGroupInput-objects as value to a dart map
  static Map<String, List<EventGroupInput>> mapListFromJson(dynamic json, {bool growable = false,}) {
    final map = <String, List<EventGroupInput>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = EventGroupInput.listFromJson(entry.value, growable: growable,);
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'name',
  };
}

