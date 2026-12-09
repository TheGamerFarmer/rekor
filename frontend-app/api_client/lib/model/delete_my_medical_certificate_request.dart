//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of rekor_api;

class DeleteMyMedicalCertificateRequest {
  /// Returns a new [DeleteMyMedicalCertificateRequest] instance.
  DeleteMyMedicalCertificateRequest({
    required this.certificateId,
  });

  String certificateId;

  @override
  bool operator ==(Object other) => identical(this, other) || other is DeleteMyMedicalCertificateRequest &&
    other.certificateId == certificateId;

  @override
  int get hashCode =>
    // ignore: unnecessary_parenthesis
    (certificateId.hashCode);

  @override
  String toString() => 'DeleteMyMedicalCertificateRequest[certificateId=$certificateId]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
      json[r'certificate_id'] = this.certificateId;
    return json;
  }

  /// Returns a new [DeleteMyMedicalCertificateRequest] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static DeleteMyMedicalCertificateRequest? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'certificate_id'), 'Required key "DeleteMyMedicalCertificateRequest[certificate_id]" is missing from JSON.');
        assert(json[r'certificate_id'] != null, 'Required key "DeleteMyMedicalCertificateRequest[certificate_id]" has a null value in JSON.');
        return true;
      }());

      return DeleteMyMedicalCertificateRequest(
        certificateId: mapValueOfType<String>(json, r'certificate_id')!,
      );
    }
    return null;
  }

  static List<DeleteMyMedicalCertificateRequest> listFromJson(dynamic json, {bool growable = false,}) {
    final result = <DeleteMyMedicalCertificateRequest>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = DeleteMyMedicalCertificateRequest.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, DeleteMyMedicalCertificateRequest> mapFromJson(dynamic json) {
    final map = <String, DeleteMyMedicalCertificateRequest>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = DeleteMyMedicalCertificateRequest.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of DeleteMyMedicalCertificateRequest-objects as value to a dart map
  static Map<String, List<DeleteMyMedicalCertificateRequest>> mapListFromJson(dynamic json, {bool growable = false,}) {
    final map = <String, List<DeleteMyMedicalCertificateRequest>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = DeleteMyMedicalCertificateRequest.listFromJson(entry.value, growable: growable,);
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'certificate_id',
  };
}

