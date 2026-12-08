# frozen_string_literal: true

# AES-256-GCM envelope for Protected Health Information (Extra E12).
#
# The key comes from PHI_ENCRYPTION_KEY (64 hex characters, or any passphrase
# which is hashed to 32 bytes). Without it the key is derived from the Rails
# secret_key_base, so no environment gets a plaintext fallback.
module PhiVault
  module_function

  CIPHER = "aes-256-gcm"

  def encrypt(plaintext)
    encryptor.encrypt_and_sign(plaintext.to_s)
  end

  def decrypt(ciphertext)
    encryptor.decrypt_and_verify(ciphertext.to_s)
  rescue ActiveSupport::MessageEncryptor::InvalidMessage
    nil
  end

  def encryptor
    ActiveSupport::MessageEncryptor.new(secret_key, cipher: CIPHER)
  end

  def secret_key
    raw = ENV["PHI_ENCRYPTION_KEY"].to_s
    return [ raw ].pack("H*") if raw.match?(/\A[0-9a-f]{64}\z/i)
    return Digest::SHA256.digest(raw) if raw.present?

    ActiveSupport::KeyGenerator.new(Rails.application.secret_key_base)
                               .generate_key("claimpilot-phi-vault", 32)
  end
end
