//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of rekor_api;

class MedicalCertificate {
  /// Returns a new [MedicalCertificate] instance.
  MedicalCertificate({
    required this.id,
    required this.filename,
    required this.uploadDate,
    required this.certificateDate,
  });

  String id;

  /// Nom original du fichier téléchargé
  String filename;

  DateTime uploadDate;

  String certificateDate;

  @override
  bool operator ==(Object other) => identical(this, other) || other is MedicalCertificate &&
    other.id == id &&
    other.filename == filename &&
    other.uploadDate == uploadDate &&
    other.certificateDate == certificateDate;

  @override
  int get hashCode =>
    // ignore: unnecessary_parenthesis
    (id.hashCode) +
    (filename.hashCode) +
    (uploadDate.hashCode) +
    (certificateDate.hashCode);

  @override
  String toString() => 'MedicalCertificate[id=$id, filename=$filename, uploadDate=$uploadDate, certificateDate=$certificateDate]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
      json[r'id'] = this.id;
      json[r'filename'] = this.filename;
      json[r'upload_date'] = this.uploadDate.toUtc().toIso8601String();
      json[r'certificate_date'] = this.certificateDate;
    return json;
  }

  /// Returns a new [MedicalCertificate] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static MedicalCertificate? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'id'), 'Required key "MedicalCertificate[id]" is missing from JSON.');
        assert(json[r'id'] != null, 'Required key "MedicalCertificate[id]" has a null value in JSON.');
        assert(json.containsKey(r'filename'), 'Required key "MedicalCertificate[filename]" is missing from JSON.');
        assert(json[r'filename'] != null, 'Required key "MedicalCertificate[filename]" has a null value in JSON.');
        assert(json.containsKey(r'upload_date'), 'Required key "MedicalCertificate[upload_date]" is missing from JSON.');
        assert(json[r'upload_date'] != null, 'Required key "MedicalCertificate[upload_date]" has a null value in JSON.');
        assert(json.containsKey(r'certificate_date'), 'Required key "MedicalCertificate[certificate_date]" is missing from JSON.');
        assert(json[r'certificate_date'] != null, 'Required key "MedicalCertificate[certificate_date]" has a null value in JSON.');
        return true;
      }());

      return MedicalCertificate(
        id: mapValueOfType<String>(json, r'id')!,
        filename: mapValueOfType<String>(json, r'filename')!,
        uploadDate: mapDateTime(json, r'upload_date', r'')!,
        certificateDate: mapValueOfType<String>(json, r'certificate_date')!,
      );
    }
    return null;
  }

  static List<MedicalCertificate> listFromJson(dynamic json, {bool growable = false,}) {
    final result = <MedicalCertificate>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = MedicalCertificate.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, MedicalCertificate> mapFromJson(dynamic json) {
    final map = <String, MedicalCertificate>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = MedicalCertificate.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of MedicalCertificate-objects as value to a dart map
  static Map<String, List<MedicalCertificate>> mapListFromJson(dynamic json, {bool growable = false,}) {
    final map = <String, List<MedicalCertificate>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = MedicalCertificate.listFromJson(entry.value, growable: growable,);
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'id',
    'filename',
    'upload_date',
    'certificate_date',
  };
}

