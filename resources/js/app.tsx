import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import { laadNavigatie } from '@/lib/portaal';
import { startWebapp } from '@/lib/webapp';
import SettingsLayout from '@/layouts/settings/layout';
import type { Portal } from '@/types/auth';

const appName = import.meta.env.VITE_APP_NAME || 'MEBRANDING';

/** Omgeving van de eerste pagina, uit de paginagegevens die Laravel in de HTML zet. */
function startOmgeving(): Portal | null {
    try {
        const json = document.querySelector(
            'script[data-page="app"]',
        )?.textContent;

        return json
            ? ((JSON.parse(json) as { props?: { auth?: { portal?: Portal } } })
                  .props?.auth?.portal ?? null)
            : null;
    } catch {
        return null;
    }
}

// Menu van deze omgeving eerst laden, zodat de zijbalk niet even leeg is. Mislukt dat, dan start het
// portaal toch; useNavigatie probeert het daarna opnieuw.
await laadNavigatie(startOmgeving()).catch(() => undefined);

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#614ED9',
    },
});

// This will set light / dark mode on load...
initializeTheme();

// Webapp: service worker en het installatiemoment van Android (zo vroeg mogelijk opvangen).
startWebapp();
