import Foundation
import Security

@objc(AuthSessionStorage)
final class AuthSessionStorage: NSObject {
  private let queue = DispatchQueue(label: "com.questeria.auth.session")
  private let item: [String: Any] = [
    kSecClass as String: kSecClassGenericPassword,
    kSecAttrService as String: "com.questeria.auth",
    kSecAttrAccount as String: "session"
  ]

  @objc func saveSession(_ record: [String: String]) throws {
    try queue.sync {
      let data = try JSONEncoder().encode(record)
      let values: [String: Any] = [
        kSecValueData as String: data,
        kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly
      ]
      let status = SecItemUpdate(item as CFDictionary, values as CFDictionary)
      if status == errSecItemNotFound {
        try check(SecItemAdd(item.merging(values) { _, value in value } as CFDictionary, nil))
      } else {
        try check(status)
      }
    }
  }

  @objc func loadSession() throws -> NSObject {
    try queue.sync {
      var query = item
      query[kSecReturnData as String] = true
      query[kSecMatchLimit as String] = kSecMatchLimitOne
      var result: CFTypeRef?
      let status = SecItemCopyMatching(query as CFDictionary, &result)
      if status == errSecItemNotFound {
        return NSNull()
      }

      try check(status)
      guard let data = result as? Data else {
        throw StorageError.invalidRecord
      }

      return try JSONDecoder().decode([String: String].self, from: data) as NSDictionary
    }
  }

  @objc func clearSession() throws {
    try queue.sync {
      let status = SecItemDelete(item as CFDictionary)
      if status != errSecItemNotFound {
        try check(status)
      }
    }
  }

  private func check(_ status: OSStatus) throws {
    if status != errSecSuccess {
      throw StorageError.keychain(status)
    }
  }

  private enum StorageError: Error {
    case keychain(OSStatus)
    case invalidRecord
  }
}
