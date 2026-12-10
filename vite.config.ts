import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig, lazyPlugins } from 'vite-plus';

export default defineConfig({
    plugins: lazyPlugins(() => [
        laravel({
            input: [
                'resources/css/app.css',
                'resources/css/site.css',
                'resources/js/app.tsx',
                'resources/js/site.js',
            ],
            refresh: true,
        }),
        inertia(),
        react(),
        babel({
            presets: [reactCompilerPreset()],
        }),
        tailwindcss(),
        wayfinder({
            formVariants: true,
        }),
    ]),
    build: {
        rolldownOptions: {
            output: {
                /*
                | Code die veel pagina's delen, belandt anders in de hoofdbundel (app-*.js).
                | De routes per omgeving horen in een eigen chunk: een creator laadt dan
                | niet de routes van het team. React en Inertia apart, zodat de browser die
                | na een deploy uit de cache haalt zolang ze niet veranderen.
                */
                codeSplitting: {
                    groups: [
                        {
                            name: 'vendor-react',
                            test: /node_modules[\\/](react|react-dom|scheduler|@inertiajs)[\\/]/,
                            priority: 20,
                        },
                        // De hulpcode van Wayfinder gebruiken alle routes. Zonder eigen chunk belandt die
                        // in routes-team, en dan laadt iedereen de routes van het team.
                        {
                            name: 'wayfinder',
                            test: /resources[\\/]js[\\/]wayfinder[\\/]/,
                            priority: 15,
                        },
                        ...['team', 'ondernemer', 'creator', 'academy'].map(
                            (omgeving) => ({
                                name: `routes-${omgeving}`,
                                test: new RegExp(
                                    `resources[\\\\/]js[\\\\/]routes[\\\\/]${omgeving}[\\\\/]`,
                                ),
                                priority: 10,
                            }),
                        ),
                    ],
                },
            },
        },
    },
    server: {
        watch: {
            ignored: [
                '**/.agents/**',
                '**/.claude/**',
                '**/.cursor/**',
                '**/.junie/**',
                '**/vendor/**',
            ],
        },
    },
    lint: {
        ignorePatterns: [
            'vendor/**',
            'node_modules/**',
            'public/**',
            'demo/**',
            'bootstrap/ssr/**',
            'tailwind.config.js',
            'resources/js/actions/**',
            'resources/js/components/ui/*',
            'resources/js/routes/**',
            'resources/js/wayfinder/**',
        ],
        options: {
            denyWarnings: true,
            typeAware: true,
        },
    },
    fmt: {
        printWidth: 80,
        tabWidth: 4,
        singleQuote: true,
        semi: true,
        singleAttributePerLine: false,
        htmlWhitespaceSensitivity: 'css',
        ignorePatterns: [
            '.github/**',
            'demo/**',
            'database/data/**',
            'composer.json',
            'resources/js/components/ui/*',
            'resources/views/mail/*',
        ],
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
            stylesheet: 'resources/css/app.css',
        },
    },
});
