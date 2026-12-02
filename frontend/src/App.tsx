import { lazy, Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { Loader2 } from "lucide-react";
import { initTrainedVowelModel } from "@/lib/vowelPredictor";

const Home = lazy(() => import("./pages/Home"));
const Login = lazy(() => import("./pages/Login"));
const PatientDashboard = lazy(() => import("./pages/PatientDashboard"));
const ExerciseList = lazy(() => import("./pages/ExerciseList"));
const ExerciseDetail = lazy(() => import("./pages/ExerciseDetail"));
const Progress = lazy(() => import("./pages/Progress"));
const TherapistDashboard = lazy(() => import("./pages/TherapistDashboard"));
const PatientDetailView = lazy(() => import("./pages/PatientDetailView"));
const PictureNaming = lazy(() => import("./pages/PictureNaming"));
const OralMotor = lazy(() => import("./pages/OralMotor"));
const Breathing = lazy(() => import("./pages/Breathing"));
const MatchingGame = lazy(() => import("./pages/MatchingGame"));
const PatientProfile = lazy(() => import("./pages/PatientProfile"));
const Appointments = lazy(() => import("./pages/Appointments"));
const MyAppointments = lazy(() => import("./pages/MyAppointments"));
const VideoSession = lazy(() => import("./pages/VideoSession"));
const Messages = lazy(() => import("./pages/Messages"));
const Assessments = lazy(() => import("./pages/Assessments"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Roadmap = lazy(() => import("./pages/Roadmap"));
const PlanBuilder = lazy(() => import("./pages/PlanBuilder"));
const NotificationTemplates = lazy(() => import("./pages/NotificationTemplates"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));

const queryClient = new QueryClient();

// Silently probe the Python vowel-service on startup and auto-configure the model.
function VowelModelInit() {
  useEffect(() => {
    initTrainedVowelModel().then((mode) => {
      if (mode === "trained") {
        console.log("[App] Trained vowel model is active via /vowel-api");
      }
    });
  }, []);
  return null;
}

function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: "patient" | "therapist" }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to={role ? `/login?role=${role}` : "/login"} replace />;
  }
  if (role && user?.role && user.role !== role) {
    return <Navigate to={user.role === "patient" ? "/patient" : "/therapist"} replace />;
  }
  return <>{children}</>;
}

function AnyAuthRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <AuthProvider>
        <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <VowelModelInit />
          <BrowserRouter>
            <Suspense fallback={
              <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            }>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              {/* Patient */}
              <Route path="/onboarding" element={<ProtectedRoute role="patient"><Onboarding /></ProtectedRoute>} />
              <Route path="/patient" element={<ProtectedRoute role="patient"><PatientDashboard /></ProtectedRoute>} />
              <Route path="/exercises/:category" element={<ProtectedRoute role="patient"><ExerciseList /></ProtectedRoute>} />
              <Route path="/exercise/:id" element={<ProtectedRoute role="patient"><ExerciseDetail /></ProtectedRoute>} />
              <Route path="/progress" element={<ProtectedRoute role="patient"><Progress /></ProtectedRoute>} />
              <Route path="/picture-naming" element={<ProtectedRoute role="patient"><PictureNaming /></ProtectedRoute>} />
              <Route path="/oral-motor" element={<ProtectedRoute role="patient"><OralMotor /></ProtectedRoute>} />
              <Route path="/breathing" element={<ProtectedRoute role="patient"><Breathing /></ProtectedRoute>} />
              <Route path="/matching" element={<ProtectedRoute role="patient"><MatchingGame /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute role="patient"><PatientProfile /></ProtectedRoute>} />
              <Route path="/my-appointments" element={<ProtectedRoute role="patient"><MyAppointments /></ProtectedRoute>} />
              <Route path="/assessments" element={<ProtectedRoute role="patient"><Assessments /></ProtectedRoute>} />
              <Route path="/roadmap" element={<ProtectedRoute role="patient"><Roadmap /></ProtectedRoute>} />

              {/* Therapist */}
              <Route path="/therapist" element={<ProtectedRoute role="therapist"><TherapistDashboard /></ProtectedRoute>} />
              <Route path="/therapist/patient/:id" element={<ProtectedRoute role="therapist"><PatientDetailView /></ProtectedRoute>} />
              <Route path="/appointments" element={<ProtectedRoute role="therapist"><Appointments /></ProtectedRoute>} />
              <Route path="/therapist/templates" element={<ProtectedRoute role="therapist"><NotificationTemplates /></ProtectedRoute>} />
              <Route path="/therapist/plan/:patientId" element={<ProtectedRoute role="therapist"><PlanBuilder /></ProtectedRoute>} />

              {/* Shared (both roles) */}
              <Route path="/messages" element={<AnyAuthRoute><Messages /></AnyAuthRoute>} />
              <Route path="/messages/:patientId" element={<AnyAuthRoute><Messages /></AnyAuthRoute>} />
              <Route path="/video/:roomId" element={<AnyAuthRoute><VideoSession /></AnyAuthRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
        </ThemeProvider>
      </AuthProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
