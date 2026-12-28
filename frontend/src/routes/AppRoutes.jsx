import { Navigate, Route, Routes } from "react-router-dom";
import { AdminRoute } from "../components/auth/AdminRoute";
import { GuestOnlyRoute } from "../components/auth/GuestOnlyRoute";
import { ProtectedRoute } from "../components/auth/ProtectedRoute";
import { AppLayout } from "../layouts/AppLayout";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { AboutPage } from "../pages/AboutPage";
import { ContactPage } from "../pages/ContactPage";
import { FaqPage } from "../pages/FaqPage";
import { FeaturesPage } from "../pages/FeaturesPage";
import { ForgotPasswordPage } from "../pages/ForgotPasswordPage";
import { HomePage } from "../pages/HomePage";
import { HowItWorksPage } from "../pages/HowItWorksPage";
import { LoginPage } from "../pages/LoginPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { PrivacyPage } from "../pages/PrivacyPage";
import { ResetPasswordPage } from "../pages/ResetPasswordPage";
import { SignupPage } from "../pages/SignupPage";
import { TermsPage } from "../pages/TermsPage";
import { ResumeAnalyzerPage } from "../pages/dashboard/ResumeAnalyzerPage";
import { KnowledgeAssistantPage } from "../pages/dashboard/KnowledgeAssistantPage";
import { CodingInterviewPage } from "../pages/dashboard/CodingInterviewPage";
import { RoadmapPage } from "../pages/dashboard/RoadmapPage";
import { JobTrackerPage } from "../pages/dashboard/JobTrackerPage";
import { AdminDashboardPage } from "../pages/dashboard/AdminDashboardPage";
import { DashboardOverviewPage } from "../pages/dashboard/DashboardOverviewPage";
import { DashboardProfilePage } from "../pages/dashboard/DashboardProfilePage";
import { InterviewReportPage } from "../pages/dashboard/InterviewReportPage";
import { InterviewRoomPage } from "../pages/dashboard/InterviewRoomPage";
import { MyInterviewsPage } from "../pages/dashboard/MyInterviewsPage";
import { PerformancePage } from "../pages/dashboard/PerformancePage";
import { QuestionBankPage } from "../pages/dashboard/QuestionBankPage";
import { QuestionDetailPage } from "../pages/dashboard/QuestionDetailPage";
import { SettingsPage } from "../pages/dashboard/SettingsPage";
import { StartInterviewPage } from "../pages/dashboard/StartInterviewPage";

export function AppRoutes() {
  return (
    <Routes>
      {/* Public & Auth Routes */}
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />

        <Route
          path="/signup"
          element={
            <GuestOnlyRoute>
              <SignupPage />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/login"
          element={
            <GuestOnlyRoute>
              <LoginPage />
            </GuestOnlyRoute>
          }
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route
          path="/profile"
          element={<Navigate to="/dashboard/profile" replace />}
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Protected Authenticated Dashboard Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardOverviewPage />} />
        <Route path="start-interview" element={<StartInterviewPage />} />
        <Route path="interviews" element={<MyInterviewsPage />} />
        <Route path="interviews/:id" element={<InterviewRoomPage />} />
        <Route path="interviews/:id/report" element={<InterviewReportPage />} />
        <Route path="questions" element={<QuestionBankPage />} />
        <Route path="questions/:id" element={<QuestionDetailPage />} />
        <Route path="performance" element={<PerformancePage />} />
        <Route path="resume-analyzer" element={<ResumeAnalyzerPage />} />
        <Route path="assistant" element={<KnowledgeAssistantPage />} />
        <Route path="coding" element={<CodingInterviewPage />} />
        <Route path="roadmap" element={<RoadmapPage />} />
        <Route path="applications" element={<JobTrackerPage />} />
        <Route path="profile" element={<DashboardProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route
          path="admin"
          element={
            <AdminRoute>
              <AdminDashboardPage />
            </AdminRoute>
          }
        />
      </Route>
    </Routes>
  );
}
