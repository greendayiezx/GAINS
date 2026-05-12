export type Environment = 'dev' | 'staging' | 'production';

export interface EnvironmentConfig {
    baseURL: string;
    loginPath: string;
    name: string;
}

export const ENVIRONMENTS: Record<Environment, EnvironmentConfig> = {
    dev: {
        name: 'Development',
        baseURL: 'https://gains-dev-v2.aslcode.dev',
        loginPath: '/login',
    },
    staging: {
        name: 'Staging',
        baseURL: 'https://gains-staging-v2.aslcode.dev',
        loginPath: '/login',
    },
    production: {
        name: 'Production',
        baseURL: 'https://gains.motogadai.id/v2',
        loginPath: '/login',
    },
};

const envKey = (process.env.ENV ?? 'dev').toLowerCase() as Environment;

if (!ENVIRONMENTS[envKey]) {
    throw new Error(
        `Invalid ENV="${process.env.ENV}". Valid values: dev | staging | production`
    );
}

export const currentEnv: EnvironmentConfig = ENVIRONMENTS[envKey];
