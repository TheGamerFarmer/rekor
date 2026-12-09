//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

library rekor_api;

import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:collection/collection.dart';
import 'package:http/http.dart';
import 'package:intl/intl.dart';
import 'package:meta/meta.dart';

part 'api_client.dart';
part 'api_helper.dart';
part 'api_exception.dart';
part 'auth/authentication.dart';
part 'auth/api_key_auth.dart';
part 'auth/oauth.dart';
part 'auth/http_basic_auth.dart';
part 'auth/http_bearer_auth.dart';

part 'api/associations_api.dart';
part 'api/authentication_api.dart';
part 'api/event_groups_api.dart';
part 'api/events_api.dart';
part 'api/groups_api.dart';
part 'api/health_api.dart';
part 'api/messages_api.dart';
part 'api/publications_api.dart';
part 'api/users_api.dart';

part 'model/admin_update_profile_input.dart';
part 'model/association.dart';
part 'model/change_password_input.dart';
part 'model/delete_my_medical_certificate_request.dart';
part 'model/error_response.dart';
part 'model/event_details.dart';
part 'model/event_group_input.dart';
part 'model/event_input.dart';
part 'model/event_list_item.dart';
part 'model/event_patch_input.dart';
part 'model/group_details.dart';
part 'model/group_input.dart';
part 'model/group_patch_input.dart';
part 'model/health_response.dart';
part 'model/login_input.dart';
part 'model/login_response.dart';
part 'model/medical_certificate.dart';
part 'model/message_details.dart';
part 'model/message_input.dart';
part 'model/participant_list_item.dart';
part 'model/publication_details.dart';
part 'model/publication_input.dart';
part 'model/publication_patch_input.dart';
part 'model/refresh_token_input.dart';
part 'model/register_input.dart';
part 'model/register_participation_input.dart';
part 'model/update_profile_input.dart';
part 'model/user_details.dart';
part 'model/user_list_item.dart';


/// An [ApiClient] instance that uses the default values obtained from
/// the OpenAPI specification file.
var defaultApiClient = ApiClient();

const _delimiters = {'csv': ',', 'ssv': ' ', 'tsv': '\t', 'pipes': '|'};
const _dateEpochMarker = 'epoch';
const _deepEquality = DeepCollectionEquality();
final _dateFormatter = DateFormat('yyyy-MM-dd');
final _regList = RegExp(r'^List<(.*)>$');
final _regSet = RegExp(r'^Set<(.*)>$');
final _regMap = RegExp(r'^Map<String,(.*)>$');

bool _isEpochMarker(String? pattern) => pattern == _dateEpochMarker || pattern == '/$_dateEpochMarker/';
