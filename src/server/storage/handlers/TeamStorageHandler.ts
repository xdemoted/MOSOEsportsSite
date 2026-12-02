import { Singleton } from "src/container/Singleton";
import { StorageHandler } from "../StorageHandler";
import { AbstractStorageHandler } from "./AbstractStorageHandler";
import Team from "../types/Team";

@Singleton
export class TeamStorageHandler extends AbstractStorageHandler<Team> {
    constructor (storageHandler: StorageHandler) {
        super(storageHandler)
    }

    public override getTableName(): string {
        return "teams"
    }

    public getTeam(teamID: string) {
        return this.getValue(teamID)
    }

    public removeTeam(teamID: string) {
        return this.removeValue(teamID)
    }

    public updateTeam(team: Team) {
        return this.updateValue(team)
    }

    public getTeams() {
        return this.getTable()
    }
}