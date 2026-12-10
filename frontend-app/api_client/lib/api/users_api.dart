//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of rekor_api;


class UsersApi {
  UsersApi([ApiClient? apiClient]) : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Modifie le mot de passe du compte authentifié
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [ChangePasswordInput] changePasswordInput (required):
  Future<Response> changeMyPasswordWithHttpInfo(ChangePasswordInput changePasswordInput, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/me/password';

    // ignore: prefer_final_locals
    Object? postBody = changePasswordInput;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];


    return apiClient.invokeAPI(
      path,
      'PUT',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Modifie le mot de passe du compte authentifié
  ///
  /// Parameters:
  ///
  /// * [ChangePasswordInput] changePasswordInput (required):
  Future<void> changeMyPassword(ChangePasswordInput changePasswordInput, { Future<void>? abortTrigger, }) async {
    final response = await changeMyPasswordWithHttpInfo(changePasswordInput, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Supprime un certificat médical du compte authentifié
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [DeleteMyMedicalCertificateRequest] deleteMyMedicalCertificateRequest (required):
  Future<Response> deleteMyMedicalCertificateWithHttpInfo(DeleteMyMedicalCertificateRequest deleteMyMedicalCertificateRequest, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/me/certificate';

    // ignore: prefer_final_locals
    Object? postBody = deleteMyMedicalCertificateRequest;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];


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

  /// Supprime un certificat médical du compte authentifié
  ///
  /// Parameters:
  ///
  /// * [DeleteMyMedicalCertificateRequest] deleteMyMedicalCertificateRequest (required):
  Future<void> deleteMyMedicalCertificate(DeleteMyMedicalCertificateRequest deleteMyMedicalCertificateRequest, { Future<void>? abortTrigger, }) async {
    final response = await deleteMyMedicalCertificateWithHttpInfo(deleteMyMedicalCertificateRequest, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Supprime le compte authentifié
  ///
  /// Supprime le compte, les refresh tokens, les appartenances aux groupes, les participations aux événements et transfère la propriété des groupes.
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> deleteMyProfileWithHttpInfo({ Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/me';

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

  /// Supprime le compte authentifié
  ///
  /// Supprime le compte, les refresh tokens, les appartenances aux groupes, les participations aux événements et transfère la propriété des groupes.
  Future<void> deleteMyProfile({ Future<void>? abortTrigger, }) async {
    final response = await deleteMyProfileWithHttpInfo(abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Télécharge un certificat médical du compte authentifié
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [DeleteMyMedicalCertificateRequest] deleteMyMedicalCertificateRequest (required):
  Future<Response> downloadMyMedicalCertificateWithHttpInfo(DeleteMyMedicalCertificateRequest deleteMyMedicalCertificateRequest, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/me/certificate/download';

    // ignore: prefer_final_locals
    Object? postBody = deleteMyMedicalCertificateRequest;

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

  /// Télécharge un certificat médical du compte authentifié
  ///
  /// Parameters:
  ///
  /// * [DeleteMyMedicalCertificateRequest] deleteMyMedicalCertificateRequest (required):
  Future<MultipartFile?> downloadMyMedicalCertificate(DeleteMyMedicalCertificateRequest deleteMyMedicalCertificateRequest, { Future<void>? abortTrigger, }) async {
    final response = await downloadMyMedicalCertificateWithHttpInfo(deleteMyMedicalCertificateRequest, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'MultipartFile',) as MultipartFile;
    
    }
    return null;
  }

  /// Télécharge le certificat médical d’un utilisateur
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [DeleteMyMedicalCertificateRequest] deleteMyMedicalCertificateRequest (required):
  Future<Response> downloadUserMedicalCertificateWithHttpInfo(String id, DeleteMyMedicalCertificateRequest deleteMyMedicalCertificateRequest, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/{id}/certificate/download'
      .replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = deleteMyMedicalCertificateRequest;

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

  /// Télécharge le certificat médical d’un utilisateur
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [DeleteMyMedicalCertificateRequest] deleteMyMedicalCertificateRequest (required):
  Future<MultipartFile?> downloadUserMedicalCertificate(String id, DeleteMyMedicalCertificateRequest deleteMyMedicalCertificateRequest, { Future<void>? abortTrigger, }) async {
    final response = await downloadUserMedicalCertificateWithHttpInfo(id, deleteMyMedicalCertificateRequest, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'MultipartFile',) as MultipartFile;
    
    }
    return null;
  }

  /// Récupère le profil de l’utilisateur authentifié
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> getMyProfileWithHttpInfo({ Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/me';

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

  /// Récupère le profil de l’utilisateur authentifié
  Future<UserDetails?> getMyProfile({ Future<void>? abortTrigger, }) async {
    final response = await getMyProfileWithHttpInfo(abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'UserDetails',) as UserDetails;
    
    }
    return null;
  }

  /// Récupère un utilisateur par son identifiant
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> getUserWithHttpInfo(String id, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/{id}'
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

  /// Récupère un utilisateur par son identifiant
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<UserDetails?> getUser(String id, { Future<void>? abortTrigger, }) async {
    final response = await getUserWithHttpInfo(id, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(await _decodeBodyBytes(response), 'UserDetails',) as UserDetails;
    
    }
    return null;
  }

  /// Liste les certificats médicaux du compte authentifié
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listMyMedicalCertificatesWithHttpInfo({ Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/me/certificate';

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

  /// Liste les certificats médicaux du compte authentifié
  Future<List<MedicalCertificate>?> listMyMedicalCertificates({ Future<void>? abortTrigger, }) async {
    final response = await listMyMedicalCertificatesWithHttpInfo(abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<MedicalCertificate>') as List)
        .cast<MedicalCertificate>()
        .toList(growable: false);

    }
    return null;
  }

  /// Liste les rôles utilisateurs disponibles
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listUserRolesWithHttpInfo({ Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/roles';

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

  /// Liste les rôles utilisateurs disponibles
  Future<List<String>?> listUserRoles({ Future<void>? abortTrigger, }) async {
    final response = await listUserRolesWithHttpInfo(abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<String>') as List)
        .cast<String>()
        .toList(growable: false);

    }
    return null;
  }

  /// Liste les utilisateurs
  ///
  /// Note: This method returns the HTTP [Response].
  Future<Response> listUsersWithHttpInfo({ Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users';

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

  /// Liste les utilisateurs
  Future<List<UserListItem>?> listUsers({ Future<void>? abortTrigger, }) async {
    final response = await listUsersWithHttpInfo(abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty && response.statusCode != HttpStatus.noContent) {
      final responseBody = await _decodeBodyBytes(response);
      return (await apiClient.deserializeAsync(responseBody, 'List<UserListItem>') as List)
        .cast<UserListItem>()
        .toList(growable: false);

    }
    return null;
  }

  /// Modifie les informations du profil authentifié
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [UpdateProfileInput] updateProfileInput (required):
  Future<Response> updateMyProfileWithHttpInfo(UpdateProfileInput updateProfileInput, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/me';

    // ignore: prefer_final_locals
    Object? postBody = updateProfileInput;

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

  /// Modifie les informations du profil authentifié
  ///
  /// Parameters:
  ///
  /// * [UpdateProfileInput] updateProfileInput (required):
  Future<void> updateMyProfile(UpdateProfileInput updateProfileInput, { Future<void>? abortTrigger, }) async {
    final response = await updateMyProfileWithHttpInfo(updateProfileInput, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Modifie le profil d’un utilisateur
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [AdminUpdateProfileInput] adminUpdateProfileInput (required):
  Future<Response> updateUserWithHttpInfo(String id, AdminUpdateProfileInput adminUpdateProfileInput, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/{id}'
      .replaceAll('{id}', id);

    // ignore: prefer_final_locals
    Object? postBody = adminUpdateProfileInput;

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

  /// Modifie le profil d’un utilisateur
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  ///
  /// * [AdminUpdateProfileInput] adminUpdateProfileInput (required):
  Future<void> updateUser(String id, AdminUpdateProfileInput adminUpdateProfileInput, { Future<void>? abortTrigger, }) async {
    final response = await updateUserWithHttpInfo(id, adminUpdateProfileInput, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Ajoute un certificat médical au compte authentifié
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [MultipartFile] file (required):
  ///
  /// * [String] certificateDate (required):
  Future<Response> uploadMyMedicalCertificateWithHttpInfo(MultipartFile file, String certificateDate, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/me/certificate';

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['multipart/form-data'];

    bool hasFields = false;
    final mp = MultipartRequest('POST', Uri.parse(path));
    if (file != null) {
      hasFields = true;
      mp.fields[r'file'] = file.field;
      mp.files.add(file);
    }
    if (certificateDate != null) {
      hasFields = true;
      mp.fields[r'certificateDate'] = parameterToString(certificateDate);
    }
    if (hasFields) {
      postBody = mp;
    }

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

  /// Ajoute un certificat médical au compte authentifié
  ///
  /// Parameters:
  ///
  /// * [MultipartFile] file (required):
  ///
  /// * [String] certificateDate (required):
  Future<void> uploadMyMedicalCertificate(MultipartFile file, String certificateDate, { Future<void>? abortTrigger, }) async {
    final response = await uploadMyMedicalCertificateWithHttpInfo(file, certificateDate, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }

  /// Valide un compte visiteur et le passe au rôle Adhérent
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<Response> validateUserWithHttpInfo(String id, { Future<void>? abortTrigger, }) async {
    // ignore: prefer_const_declarations
    final path = r'/users/{id}/validate'
      .replaceAll('{id}', id);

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

  /// Valide un compte visiteur et le passe au rôle Adhérent
  ///
  /// Parameters:
  ///
  /// * [String] id (required):
  Future<void> validateUser(String id, { Future<void>? abortTrigger, }) async {
    final response = await validateUserWithHttpInfo(id, abortTrigger: abortTrigger,);
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
  }
}
