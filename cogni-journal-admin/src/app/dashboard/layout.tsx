import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Dashboard | CogniJournal Admin",
    description: "Admin dashboard for managing CogniJournal users and analytics",
};

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return children;
}
