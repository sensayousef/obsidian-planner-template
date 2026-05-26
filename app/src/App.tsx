import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppShell } from "./shared/ui/AppShell";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { DailyPage } from "./features/daily/DailyPage";
import { CalendarPage } from "./features/calendar/CalendarPage";
import { JournalPage } from "./features/journal/JournalPage";
import { ProjectsPage } from "./features/projects/ProjectsPage";
import { AreasPage } from "./features/areas/AreasPage";
import { WorkoutsPage } from "./features/workouts/WorkoutsPage";
import { NutritionPage } from "./features/nutrition/NutritionPage";
import { CoursesPage } from "./features/courses/CoursesPage";
import { KnowledgePage } from "./features/knowledge/KnowledgePage";
import { InboxPage } from "./features/inbox/InboxPage";
import { WeeklyReviewPage } from "./features/weekly-review/WeeklyReviewPage";
import { AiChatPage } from "./features/ai-chat/AiChatPage";
import { TemplatesPage } from "./features/templates/TemplatesPage";
import { ArchivePage } from "./features/archive/ArchivePage";
import { SettingsPage } from "./features/settings/SettingsPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="daily" element={<DailyPage />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="journal" element={<JournalPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="areas" element={<AreasPage />} />
            <Route path="workouts" element={<WorkoutsPage />} />
            <Route path="nutrition" element={<NutritionPage />} />
            <Route path="courses" element={<CoursesPage />} />
            <Route path="knowledge" element={<KnowledgePage />} />
            <Route path="inbox" element={<InboxPage />} />
            <Route path="weekly-review" element={<WeeklyReviewPage />} />
            <Route path="ai-chat" element={<AiChatPage />} />
            <Route path="templates" element={<TemplatesPage />} />
            <Route path="archive" element={<ArchivePage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
