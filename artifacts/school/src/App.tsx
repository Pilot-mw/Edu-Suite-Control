import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";
import { LoginPage } from "@/pages/login";
import { DashboardPage } from "@/pages/dashboard";
import { StudentsPage } from "@/pages/students";
import { StudentDetailPage } from "@/pages/students/detail";
import { AnnouncementsPage } from "@/pages/announcements";
import { TeachersPage } from "@/pages/teachers";
import { TeacherDetailPage } from "@/pages/teachers/detail";
import { ClassesPage } from "@/pages/classes";
import { SubjectsPage } from "@/pages/subjects";
import { AttendancePage } from "@/pages/attendance";
import { ExamsPage } from "@/pages/exams";
import { GradesPage } from "@/pages/grades";
import { ReportCardPage } from "@/pages/report-card";
import { TimetablePage } from "@/pages/timetable";
import { FeesPage } from "@/pages/fees";
import { SettingsPage } from "@/pages/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, ...rest }: any) {
  return (
    <Route {...rest}>
      {(params) => (
        <Layout>
          <Component params={params} />
        </Layout>
      )}
    </Route>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <ProtectedRoute path="/dashboard" component={DashboardPage} />
      <ProtectedRoute path="/students" component={StudentsPage} />
      <ProtectedRoute path="/students/:id" component={StudentDetailPage} />
      <ProtectedRoute path="/teachers" component={TeachersPage} />
      <ProtectedRoute path="/teachers/:id" component={TeacherDetailPage} />
      <ProtectedRoute path="/classes" component={ClassesPage} />
      <ProtectedRoute path="/subjects" component={SubjectsPage} />
      <ProtectedRoute path="/attendance" component={AttendancePage} />
      <ProtectedRoute path="/exams" component={ExamsPage} />
      <ProtectedRoute path="/grades" component={GradesPage} />
      <Route path="/report-card/:studentId">
        {(params) => <ReportCardPage params={params} />}
      </Route>
      <ProtectedRoute path="/timetable" component={TimetablePage} />
      <ProtectedRoute path="/fees" component={FeesPage} />
      <ProtectedRoute path="/announcements" component={AnnouncementsPage} />
      <ProtectedRoute path="/settings" component={SettingsPage} />
      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
