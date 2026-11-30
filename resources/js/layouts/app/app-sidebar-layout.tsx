import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import {
    Flash,
    InloggenAlsBalk,
    OnderBalk,
    UitnodigingsBalk,
} from '@/components/portaal-schil';
import { WebappVenster } from '@/components/webapp-venster';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent
                variant="sidebar"
                className="@container min-w-0 overflow-x-clip pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0"
            >
                <InloggenAlsBalk />
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                <UitnodigingsBalk />
                {children}
            </AppContent>
            <OnderBalk />
            <Flash />
            <WebappVenster />
        </AppShell>
    );
}
