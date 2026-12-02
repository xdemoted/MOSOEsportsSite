import { Singleton } from "src/container/Singleton";
import { StorageHandler } from "../StorageHandler";
import { AbstractStorageHandler } from "./AbstractStorageHandler";
import { TOTPCredential } from "../types/TOTPCredential";

@Singleton
export class TOTPCredentialStorageHandler extends AbstractStorageHandler<TOTPCredential> {
    constructor(storageHandler: StorageHandler) {
        super(storageHandler);
    }

    public override getTableName(): string {
        return "totpCredentials";
    }

    public getCredential(recordID: string) {
        return this.getValue(recordID);
    }

    public getCredentials() {
        return this.getTable();
    }

    public saveCredential(credential: TOTPCredential) {
        return this.updateValue(credential);
    }

    public removeCredential(recordID: string) {
        return this.removeValue(recordID);
    }
}
