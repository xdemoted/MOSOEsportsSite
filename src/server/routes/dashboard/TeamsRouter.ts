import { randomUUID } from "crypto";
import fs from "fs";
import { Singleton } from "src/container/Singleton";
import { ExpressHandler } from "src/server/handler/ExpressHandler";
import { Permission } from "src/server/types/Permission";
import Team, { Member, Role, Theme } from "src/server/storage/types/Team";
import { TeamStorageHandler } from "src/server/storage/handlers/TeamStorageHandler";
import { UserStorageHandler } from "src/server/storage/handlers/UserStorageHandler";

type TeamPayload = {
    name: string;
    logoURL: string;
    bannerURL: string;
    description: string;
    theme: Theme;
    roles: Role[];
    members?: Member[];
};

@Singleton
export class TeamsRouter {
    private static isRecord(value: unknown): value is Record<string, unknown> {
        return typeof value === "object" && value !== null && !Array.isArray(value);
    }

    private static hasStringFields(value: unknown, fields: string[]): value is Record<string, string> {
        return TeamsRouter.isRecord(value) && fields.every(field => typeof value[field] === "string");
    }

    private static isRoleData(value: unknown): value is Role {
        return TeamsRouter.hasStringFields(value, ["name", "primaryColor", "description", "iconURL", "defaultPFPURL"]);
    }

    private static isThemeData(value: unknown): value is Theme {
        return TeamsRouter.hasStringFields(value, ["gameLogoURL", "bannerURL", "defaultPFPURL", "primaryColor", "secondaryColor"]);
    }

    private static isMemberData(value: unknown): value is Member {
        return TeamsRouter.isRecord(value)
            && typeof value.discordID === "string"
            && typeof value.realName === "string"
            && typeof value.pfpURL === "string"
            && TeamsRouter.isRoleData(value.role);
    }

    private static isTeamPayload(value: unknown, includeMembers: boolean): value is TeamPayload {
        return TeamsRouter.isRecord(value)
            && typeof value.name === "string"
            && typeof value.logoURL === "string"
            && typeof value.bannerURL === "string"
            && typeof value.description === "string"
            && TeamsRouter.isThemeData(value.theme)
            && Array.isArray(value.roles)
            && value.roles.every(TeamsRouter.isRoleData)
            && (!includeMembers || (Array.isArray(value.members) && value.members.every(TeamsRouter.isMemberData)));
    }

    private static createTeam(payload: TeamPayload, recordID: string): Team {
        const roles = payload.roles.map(role =>
            new Role(role.name, role.primaryColor, role.description, role.iconURL, role.defaultPFPURL)
        );
        const members = (payload.members ?? []).map(member =>
            new Member(
                member.discordID,
                member.realName,
                new Role(
                    member.role.name,
                    member.role.primaryColor,
                    member.role.description,
                    member.role.iconURL,
                    member.role.defaultPFPURL
                ),
                member.pfpURL
            )
        );
        const theme = new Theme(
            payload.theme.gameLogoURL,
            payload.theme.bannerURL,
            payload.theme.defaultPFPURL,
            payload.theme.primaryColor,
            payload.theme.secondaryColor
        );

        return new Team(
            recordID,
            payload.name,
            payload.logoURL,
            payload.bannerURL,
            payload.description,
            members,
            theme,
            roles
        );
    }

    private static hasUniqueRoleNames(roles: Role[]): boolean {
        const names = roles.map(role => role.name.trim());
        return names.every(name => name.length > 0) && new Set(names).size === names.length;
    }

    private static toPublicTeamSummary(team: Team) {
        return {
            id: team.recordID,
            name: team.name,
            description: team.description,
            theme: team.theme ? {
                gameLogoURL: team.theme.gameLogoURL,
                bannerURL: team.theme.bannerURL,
                defaultPFPURL: team.theme.defaultPFPURL,
                primaryColor: team.theme.primaryColor,
                secondaryColor: team.theme.secondaryColor
            } : null
        };
    }

    private static toPublicTeamDetails(team: Team) {
        return {
            ...TeamsRouter.toPublicTeamSummary(team),
            roles: (team.roles ?? []).map(role => ({
                name: role.name,
                primaryColor: role.primaryColor,
                description: role.description,
                iconURL: role.iconURL,
                defaultPFPURL: role.defaultPFPURL
            })),
            members: (team.members ?? []).map(member => ({
                realName: member.realName,
                pfpURL: member.pfpURL,
                role: member.role ? {
                    name: member.role.name,
                    primaryColor: member.role.primaryColor,
                    description: member.role.description,
                    iconURL: member.role.iconURL,
                    defaultPFPURL: member.role.defaultPFPURL
                } : null
            }))
        };
    }

    constructor(
        expressHandler: ExpressHandler,
        teamStorageHandler: TeamStorageHandler,
        userStorageHandler: UserStorageHandler
    ) {
        const app = expressHandler.getApp();
        const dashboardAccess = expressHandler.requireAuth(Permission.DASHBOARD_ACCESS);

        app.get("/dashboard/teams", dashboardAccess, (req, res) => {
            const html = fs.readFileSync("./protected/views/navigation.html", "utf-8");
            res.send(html.replace("{{dataurl}}", "/protected/pages/teams/teams.html"));
        });

        app.get("/dashboard/teams/new", dashboardAccess, (req, res) => {
            const html = fs.readFileSync("./protected/views/navigation.html", "utf-8");
            res.send(html.replace("{{dataurl}}", "/protected/pages/teams/team-form.html"));
        });

        app.get("/dashboard/teams/:id", dashboardAccess, (req, res) => {
            const html = fs.readFileSync("./protected/views/navigation.html", "utf-8");
            res.send(html.replace("{{dataurl}}", "/protected/pages/teams/team-form.html"));
        });

        app.get("/teams", (req, res) => {
            res.sendFile("public/views/teams.html", { root: "." });
        });

        app.get("/teams/:id", (req, res) => {
            res.sendFile("public/views/team.html", { root: "." });
        });

        app.get("/api/public/teams", async (req, res) => {
            try {
                const teams = await teamStorageHandler.getTeams() ?? [];
                res.json(teams.map(TeamsRouter.toPublicTeamSummary));
            } catch (error) {
                console.error("Failed to fetch public teams:", error);
                res.status(500).send("Failed to fetch teams");
            }
        });

        app.get("/api/public/teams/:id", async (req, res) => {
            const teamID = req.params.id;
            if (typeof teamID !== "string") {
                res.status(400).send("Invalid team ID");
                return;
            }

            try {
                const team = await teamStorageHandler.getTeam(teamID);
                if (!team) {
                    res.status(404).send("Team not found");
                    return;
                }

                res.json(TeamsRouter.toPublicTeamDetails(team));
            } catch (error) {
                console.error("Failed to fetch public team:", error);
                res.status(500).send("Failed to fetch team");
            }
        });

        app.get("/api/teams", dashboardAccess, async (req, res) => {
            try {
                res.json(await teamStorageHandler.getTeams() ?? []);
            } catch (error) {
                console.error("Failed to fetch teams:", error);
                res.status(500).send("Failed to fetch teams");
            }
        });

        app.get("/api/teams/:id/non-members", expressHandler.requireAuth(Permission.VIEW_USERS), async (req, res) => {
            const teamID = req.params.id;
            if (typeof teamID !== "string") {
                res.status(400).send("Invalid team ID");
                return;
            }

            try {
                const team = await teamStorageHandler.getTeam(teamID);
                if (!team) {
                    res.status(404).send("Team not found");
                    return;
                }

                const teamMemberIDs = new Set((team.members ?? []).map(member => member.discordID));
                const users = await userStorageHandler.getUsers();
                res.json((users ?? [])
                    .filter(user => !teamMemberIDs.has(user.recordID))
                    .map(user => ({
                        id: user.recordID,
                        username: user.username,
                        displayname: user.displayname || user.username
                    })));
            } catch (error) {
                console.error("Failed to fetch non-team members:", error);
                res.status(500).send("Failed to fetch non-team members");
            }
        });

        app.get("/api/teams/:id", dashboardAccess, async (req, res) => {
            const teamID = req.params.id;
            if (typeof teamID !== "string") {
                res.status(400).send("Invalid team ID");
                return;
            }

            try {
                const team = await teamStorageHandler.getTeam(teamID);
                if (!team) {
                    res.status(404).send("Team not found");
                    return;
                }

                res.json(team);
            } catch (error) {
                console.error("Failed to fetch team:", error);
                res.status(500).send("Failed to fetch team");
            }
        });

        app.post("/api/teams/new", dashboardAccess, async (req, res) => {
            const payload: unknown = req.body;
            if (!TeamsRouter.isTeamPayload(payload, false) || !payload.name.trim() || !TeamsRouter.hasUniqueRoleNames(payload.roles)) {
                res.status(400).send("Invalid team data");
                return;
            }

            try {
                const team = TeamsRouter.createTeam({ ...payload, members: [] }, randomUUID());
                if (!await teamStorageHandler.updateTeam(team)) {
                    res.status(500).send("Failed to save team");
                    return;
                }

                res.status(201).send(team.recordID);
            } catch (error) {
                console.error("Failed to create team:", error);
                res.status(500).send("Failed to create team");
            }
        });

        app.post("/api/teams/update/:id", dashboardAccess, async (req, res) => {
            const teamID = req.params.id;
            if (typeof teamID !== "string") {
                res.status(400).send("Invalid team ID");
                return;
            }

            const payload: unknown = req.body;
            if (!TeamsRouter.isTeamPayload(payload, true) || !payload.name.trim() || !TeamsRouter.hasUniqueRoleNames(payload.roles)) {
                res.status(400).send("Invalid team data");
                return;
            }

            const roleNames = new Set(payload.roles.map(role => role.name));
            const members = payload.members ?? [];
            const memberIDs = members.map(member => member.discordID);
            if (
                members.some(member => !roleNames.has(member.role.name))
                || new Set(memberIDs).size !== memberIDs.length
            ) {
                res.status(400).send("Team members must have unique IDs and use an existing role");
                return;
            }

            try {
                if (!await teamStorageHandler.getTeam(teamID)) {
                    res.status(404).send("Team not found");
                    return;
                }

                const team = TeamsRouter.createTeam(payload, teamID);
                if (!await teamStorageHandler.updateTeam(team)) {
                    res.status(500).send("Failed to save team");
                    return;
                }

                res.sendStatus(204);
            } catch (error) {
                console.error("Failed to update team:", error);
                res.status(500).send("Failed to update team");
            }
        });
    }
}
