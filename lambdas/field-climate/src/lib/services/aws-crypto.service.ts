import { Injectable } from '@nestjs/common';
import {
  KmsKeyringNode,
  buildClient,
  CommitmentPolicy,
} from '@aws-crypto/client-node';

@Injectable()
export class AwsCryptoService {
  static readonly keyIds = [process.env.API_ENCRYPTION_WRAPPER_KEY_ARN];
  static readonly decryptionKeyRing = new KmsKeyringNode({
    keyIds: AwsCryptoService.keyIds,
  });
  // NOTE: Updating this context will require re-encrypting all existing data
  static readonly encryptionContext = {
    ENV: process.env.ENVIRONMENT,
    SERVICE: 'api',
  };


  async decrypt(ciphertext: string): Promise<string> {
    const {
      plaintext,
      messageHeader: { encryptionContext },
    } = await this.client.decrypt(
      AwsCryptoService.decryptionKeyRing,
      Buffer.from(ciphertext, 'base64'),
    );

    Object.entries(AwsCryptoService.encryptionContext).forEach(
      ([key, value]) => {
        if (encryptionContext[key] !== value)
          throw new Error('Encryption Context does not match expected values');
      },
    );

    return plaintext.toString();
  }

  private get client() {
    return buildClient(CommitmentPolicy.REQUIRE_ENCRYPT_REQUIRE_DECRYPT);
  }
}
