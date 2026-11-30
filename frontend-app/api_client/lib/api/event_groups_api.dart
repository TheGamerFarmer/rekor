//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of rekor_api;


class EventGroupsApi {
  EventGroupsApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Ajoute un utilisateur à un sous-groupe (Adhérent ou supérieur, propriétaire uniquement). L'utilisateur doit appartenir à l'évènement.
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  ///
  /// * [String] userId (required):
  Future<Response> addEventGroupMemberWithHttpInfo(String eventId, String id, String userId, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/event/{eventId}/group/{id}/members/{userId}'
      .replaceAll('{eventId}', eventId)
      .replaceAll('{id}', id)
      .replaceAll('{userId}', userId);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Ajoute un utilisateur à un sous-groupe (Adhérent ou supérieur, propriétaire uniquement). L'utilisateur doit appartenir à l'évènement.
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  ///
  /// * [String] userId (required):
  Future<void> addEventGroupMember(String eventId, String id, String userId, { Future<void>? abortTrigger, }) async {
    final response = await addEventGroupMemberWithHttpInfo(eventId, id, userId, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Crée un sous-groupe dans un évènement (Adhérent ou supérieur)
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [EventGroupInput] eventGroupInput (required):
  Future<Response> createEventGroupWithHttpInfo(String eventId, EventGroupInput eventGroupInput, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/event/{eventId}/group'
      .replaceAll('{eventId}', eventId);

    // ignore: prefer_final_locals
    Object? postBody = eventGroupInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];


    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Crée un sous-groupe dans un évènement (Adhérent ou supérieur)
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [EventGroupInput] eventGroupInput (required):
  Future<void> createEventGroup(String eventId, EventGroupInput eventGroupInput, { Future<void>? abortTrigger, }) async {
    final response = await createEventGroupWithHttpInfo(eventId, eventGroupInput, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Supprime un sous-groupe d'un évènement (Adhérent ou supérieur, propriétaire uniquement)
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  Future<Response> deleteEventGroupWithHttpInfo(String eventId, String id, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/event/{eventId}/group/{id}'
      .replaceAll('{eventId}', eventId)
      .replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'DELETE',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Supprime un sous-groupe d'un évènement (Adhérent ou supérieur, propriétaire uniquement)
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  Future<void> deleteEventGroup(String eventId, String id, { Future<void>? abortTrigger, }) async {
    final response = await deleteEventGroupWithHttpInfo(eventId, id, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Récupère un sous-groupe d'un évènement par son identifiant
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  Future<Response> getEventGroupWithHttpInfo(String eventId, String id, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/event/{eventId}/group/{id}'
      .replaceAll('{eventId}', eventId)
      .replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Récupère un sous-groupe d'un évènement par son identifiant
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  Future<GroupDetails?> getEventGroup(String eventId, String id, { Future<void>? abortTrigger, }) async {
    final response = await getEventGroupWithHttpInfo(eventId, id, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'GroupDetails',) as GroupDetails;
    
    }
    return null;
  }

  /// Liste les membres d'un sous-groupe d'un évènement
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  Future<Response> listEventGroupMembersWithHttpInfo(String eventId, String id, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/event/{eventId}/group/{id}/members'
      .replaceAll('{eventId}', eventId)
      .replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Liste les membres d'un sous-groupe d'un évènement
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  Future<List<UserDetails>?> listEventGroupMembers(String eventId, String id, { Future<void>? abortTrigger, }) async {
    final response = await listEventGroupMembersWithHttpInfo(eventId, id, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<UserDetails>') as List)
        .cast<UserDetails>()
        .toList(growable: false);

    }
    return null;
  }

  /// Liste les sous-groupes d'un évènement (authentification + membre de l'évènement)
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  Future<Response> listEventGroupsWithHttpInfo(String eventId, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/event/{eventId}/group'
      .replaceAll('{eventId}', eventId);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Liste les sous-groupes d'un évènement (authentification + membre de l'évènement)
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  Future<List<GroupDetails>?> listEventGroups(String eventId, { Future<void>? abortTrigger, }) async {
    final response = await listEventGroupsWithHttpInfo(eventId, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<GroupDetails>') as List)
        .cast<GroupDetails>()
        .toList(growable: false);

    }
    return null;
  }

  /// Retire un utilisateur d'un sous-groupe (propriétaire ou soi-même)
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  ///
  /// * [String] userId (required):
  Future<Response> removeEventGroupMemberWithHttpInfo(String eventId, String id, String userId, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/event/{eventId}/group/{id}/members/{userId}'
      .replaceAll('{eventId}', eventId)
      .replaceAll('{id}', id)
      .replaceAll('{userId}', userId);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];


    return apiClient.invokeAPI(
      path,
      'DELETE',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Retire un utilisateur d'un sous-groupe (propriétaire ou soi-même)
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  ///
  /// * [String] userId (required):
  Future<void> removeEventGroupMember(String eventId, String id, String userId, { Future<void>? abortTrigger, }) async {
    final response = await removeEventGroupMemberWithHttpInfo(eventId, id, userId, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Modifie partiellement un sous-groupe (Adhérent ou supérieur, propriétaire uniquement)
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  ///
  /// * [GroupPatchInput] groupPatchInput (required):
  Future<Response> updateEventGroupWithHttpInfo(String eventId, String id, GroupPatchInput groupPatchInput, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/event/{eventId}/group/{id}'
      .replaceAll('{eventId}', eventId)
      .replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = groupPatchInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];


    return apiClient.invokeAPI(
      path,
      'PATCH',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Modifie partiellement un sous-groupe (Adhérent ou supérieur, propriétaire uniquement)
  ///
  /// Parameters:
  ///
  /// * [String] eventId (required):
  ///
  /// * [String] id (required):
  ///
  /// * [GroupPatchInput] groupPatchInput (required):
  Future<void> updateEventGroup(String eventId, String id, GroupPatchInput groupPatchInput, { Future<void>? abortTrigger, }) async {
    final response = await updateEventGroupWithHttpInfo(eventId, id, groupPatchInput, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
