import { randomUUID } from "crypto";
import fs from "fs";
import { Singleton } from "src/container/Singleton";
import { TOTPHandler } from "src/server/handler/TOTPHandler";
import { ExpressHandler } from "src/server/handler/ExpressHandler";
import { TOTPCredentialStorageHandler } from "src/server/storage/handlers/TOTPCredentialStorageHandler";
import { TOTPCredential } from "src/server/storage/types/TOTPCredential";
import { Permission } from "src/server/types/Permission";

function normalizeSecret(value: unknown): string | null {
    if (typeof value !== "string") return null;

    const secret = value.replace(/\s+/g, "").toUpperCase();
    if (!/^[A-Z2-7]+={0,6}$/.test(secret)) return null;

    const unpaddedSecret = secret.replace(/=+$/, "");
    if (unpaddedSecret.length < 16 || unpaddedSecret.length > 128) return null;
    if ([1, 3, 6].includes(unpaddedSecret.length % 8)) return null;

    return unpaddedSecret;
}

@Singleton
export class TOTPRouter {
    constructor(
        expressHandler: ExpressHandler,
        totpHandler: TOTPHandler,
        credentialStorage: TOTPCredentialStorageHandler
    ) {
        const app = expressHandler.getApp();
        const requireTOTPManage = expressHandler.requireAuth(Permission.TOTP_MANAGE);

        app.get("/dashboard/totp", requireTOTPManage, (req, res) => {
            const html = fs.readFileSync("./protected/views/navigation.html", "utf-8");
            res.send(html.replace("{{dataurl}}", "/protected/pages/totp/totp.html"));
        });

        app.get("/api/totp/codes", requireTOTPManage, async (req, res) => {
            res.set("Cache-Control", "no-store");

            try {
                const credentials = await credentialStorage.getCredentials() ?? [];
                const now = Date.now();
                const codes = credentials.map((credential: TOTPCredential) => ({
                    recordID: credential.recordID,
                    name: credential.name || "Unnamed credential",
                    code: totpHandler.getToken(totpHandler.decryptSecret(credential), now)
                }));

                res.json({
                    codes,
                    refreshAfterMs: 30000 - (now % 30000)
                });
            } catch {
                console.error("Failed to generate TOTP codes.");
                res.status(500).send("Failed to generate TOTP codes");
            }
        });

        app.post("/api/totp", requireTOTPManage, async (req, res) => {
            res.set("Cache-Control", "no-store");

            const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
            const secret = normalizeSecret(req.body?.secret);
            if (!name || name.length > 100 || !secret) {
                res.status(400).send("A name and valid TOTP secret are required");
                return;
            }

            try {
                const encrypted = totpHandler.encryptSecret(secret);
                const credential = new TOTPCredential(
                    randomUUID(),
                    name,
                    encrypted.iv,
                    encrypted.ciphertext,
                    encrypted.authTag
                );

                if (!await credentialStorage.saveCredential(credential)) {
                    res.status(500).send("Failed to save TOTP credential");
                    return;
                }

                res.sendStatus(201);
            } catch {
                console.error("Failed to save TOTP credential.");
                res.status(500).send("Failed to save TOTP credential");
            }
        });

        app.delete("/api/totp/:id", requireTOTPManage, async (req, res) => {
            res.set("Cache-Control", "no-store");
            const recordID = req.params.id;
            if (typeof recordID !== "string") {
                res.status(400).send("Invalid credential ID");
                return;
            }

            try {
                if (!await credentialStorage.removeCredential(recordID)) {
                    res.status(404).send("TOTP credential not found");
                    return;
                }

                res.sendStatus(204);
            } catch {
                console.error("Failed to remove TOTP credential.");
                res.status(500).send("Failed to remove TOTP credential");
            }
        });
    }
}
