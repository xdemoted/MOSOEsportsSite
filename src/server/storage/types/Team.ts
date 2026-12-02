export default class Team {
    constructor(
        public recordID: string,
        public name: string,
        public logoURL: string,
        public bannerURL: string,
        public description: string,
        public members: Member[],
        public theme: Theme,
        public roles: Role[]
    ) {}
}

export class Theme {
    constructor(
        public gameLogoURL: string,
        public bannerURL: string,
        public defaultPFPURL: string,
        public primaryColor: string,
        public secondaryColor: string
    ) {}
}

export class Role {
    constructor(
        public name: string,
        public primaryColor: string,
        public description: string,
        public iconURL: string,
        public defaultPFPURL: string
    ) {}
}

export class Member {
    constructor(
        public discordID: string,
        public realName: string,
        public role: Role,
        public pfpURL: string
    ) {}
}