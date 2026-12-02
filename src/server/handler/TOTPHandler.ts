import { Singleton } from "src/container/Singleton";
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
import sp from "speakeasy";

export type EncryptedTOTPSecret = {
    iv: string;
    ciphertext: string;
    authTag: string;
};

@Singleton
export class TOTPHandler {
    private readonly encryptionKey: Buffer;

    constructor() {
        const key = process.env.TOTP_ENCRYPTION_KEY;
        if (!key || !/^[0-9a-f]{64}$/i.test(key)) {
            throw new Error("TOTP_ENCRYPTION_KEY must be a 32-byte key encoded as 64 hexadecimal characters.");
        }

        this.encryptionKey = Buffer.from(key, "hex");
    }

    public encryptSecret(secret: string): EncryptedTOTPSecret {
        const iv = randomBytes(12);
        const cipher = createCipheriv("aes-256-gcm", this.encryptionKey, iv);
        const ciphertext = Buffer.concat([
            cipher.update(secret, "utf8"),
            cipher.final()
        ]);

        return {
            iv: iv.toString("hex"),
            ciphertext: ciphertext.toString("hex"),
            authTag: cipher.getAuthTag().toString("hex")
        };
    }

    public decryptSecret(encrypted: EncryptedTOTPSecret): string {
        try {
            const decipher = createDecipheriv(
                "aes-256-gcm",
                this.encryptionKey,
                Buffer.from(encrypted.iv, "hex")
            );
            decipher.setAuthTag(Buffer.from(encrypted.authTag, "hex"));

            return Buffer.concat([
                decipher.update(Buffer.from(encrypted.ciphertext, "hex")),
                decipher.final()
            ]).toString("utf8");
        } catch {
            throw new Error("Could not decrypt stored TOTP credential.");
        }
    }

    public getToken(secret: string, time = Date.now()) {
        return sp.totp({
            secret: secret,
            encoding: "base32",
            time: Math.floor(time / 1000),
            step: 30,
            digits: 6
        })
    }
}