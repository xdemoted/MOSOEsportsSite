import { DataRecord } from "./DataRecord";

export class TOTPCredential implements DataRecord {
    constructor(
        public recordID: string,
        public name: string,
        public iv: string,
        public ciphertext: string,
        public authTag: string
    ) {}
}
