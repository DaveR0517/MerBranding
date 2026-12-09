export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Portal = 'team' | 'creator' | 'ondernemer' | 'academy' | 'geen';

export type Auth = {
    user: User;
    portal: Portal | null;
    roles: string[];
    permissions: string[];
    is_super_admin: boolean;
    impersonating: boolean;
    /** Creator met een welkom-wizard die nog niet af is: de webapp-pop-up komt dan niet vanzelf op. */
    wizard_open?: boolean;
    /** Alleen bij meer dan één omgeving, bijvoorbeeld een teamlid met een eigen zaak. */
    omgevingen: { key: Portal; naam: string; url: string }[];
};

export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
