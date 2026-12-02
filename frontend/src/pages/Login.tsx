import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import { NavHeader } from "@/components/NavHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { AlertCircle, Loader2, Heart, Stethoscope } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function Login() {
  const { t, language } = useLanguage();
  const { signIn, signUp, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedRole = searchParams.get("role");
  const lockedRole: UserRole | null =
    requestedRole === "patient" || requestedRole === "therapist" ? requestedRole : null;

  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<{ title: string; message: string; action?: "login" | "reset" } | null>(null);

  const isKannada = language === "kn";
  const role = lockedRole ?? "patient";

  const mapAuthError = (message: string) => {
    const lower = message.toLowerCase();
    if (lower.includes("already registered") || lower.includes("already exists")) {
      return {
        title: isKannada ? "ಈ ಇಮೇಲ್‌ಗೆ ಈಗಾಗಲೇ ಖಾತೆ ಇದೆ" : "This email already has an account",
        message: isKannada
          ? "ದಯವಿಟ್ಟು ಲಾಗ್ ಇನ್ ಮಾಡಿ. ಪಾಸ್‌ವರ್ಡ್ ನೆನಪಿಲ್ಲದಿದ್ದರೆ ನೇರವಾಗಿ reset ಮಾಡಿ."
          : "Please switch to Log In. If you do not remember your password, reset it directly.",
        action: "login" as const,
      };
    }
    if (lower.includes("invalid login credentials")) {
      return {
        title: isKannada ? "ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ" : "Email or password is incorrect",
        message: isKannada
          ? "ಹಳೆಯ ಖಾತೆಗೆ ಹೊಸದಾಗಿ signup ಮಾಡಬೇಡಿ. ಸರಿಯಾದ ಪಾಸ್‌ವರ್ಡ್ ಬಳಸಿ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಿ."
          : "Do not sign up again for an existing account. Please check your credentials or reset your password.",
        action: "reset" as const,
      };
    }
    if (
      lower.includes("account type does not match") ||
      lower.includes("cannot sign in through the")
    ) {
      return {
        title: isKannada ? "ತಪ್ಪಾದ ಲಾಗಿನ್ ವಿಭಾಗ" : "Wrong login section",
        message: isKannada
          ? "ಈ ಖಾತೆಯ ಪಾತ್ರಕ್ಕೆ ಸರಿಯಾದ ಲಾಗಿನ್ ವಿಭಾಗವನ್ನು ಬಳಸಿ."
          : "This account belongs to a different role. Please use the matching login section.",
      };
    }
    return {
      title: isKannada ? "ಲಾಗಿನ್ ಸಮಸ್ಯೆ" : "Authentication problem",
      message,
    };
  };

  const goToResetPassword = () => {
    const params = new URLSearchParams();
    if (email.trim()) params.set("email", email.trim());
    if (lockedRole) params.set("role", lockedRole);
    const query = params.toString();
    navigate(`/reset-password${query ? `?${query}` : ""}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthNotice(null);
    setLoading(true);

    if (isSignUp) {
      const { error } = await signUp({
        email,
        password,
        name: name || email.split("@")[0],
        role,
      });
      setLoading(false);
      if (error) {
        const notice = mapAuthError(error);
        setAuthNotice(notice);
        toast.error(notice.title);
        return;
      }
      toast.success(isKannada ? "ಖಾತೆ ಸಿದ್ಧವಾಗಿದೆ." : "Account is ready.");
      navigate(role === "patient" ? "/onboarding" : "/therapist", { replace: true });
    } else {
      const { error, user: signedInUser } = await signIn(email, password, role);
      if (error) {
        setLoading(false);
        const notice = mapAuthError(error);
        setAuthNotice(notice);
        toast.error(notice.title);
        return;
      }
      const actualRole = signedInUser?.role ?? role;
      if (actualRole === "patient") {
        // Onboarding is a new-account step only. Existing patients should
        // always regain access to their dashboard after a successful login.
        navigate("/patient", { replace: true });
      } else {
        navigate("/therapist", { replace: true });
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-secondary/30">
      <NavHeader showBack backTo="/" />
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <Card className="border-2 shadow-xl">
            <CardHeader className="text-center space-y-2">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg">
                {role === "patient"
                  ? <Heart className="h-7 w-7 text-primary-foreground" />
                  : <Stethoscope className="h-7 w-7 text-primary-foreground" />}
              </div>
              <CardTitle className="text-2xl font-heading">
                {isSignUp ? t("auth.signup") : t("auth.login")}
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                {role === "patient" ? "Continue your speech recovery" : "Monitor your patients"}
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {lockedRole === "therapist" && (
                  <p className="rounded-md border border-border/50 bg-secondary/40 px-3 py-2 text-sm text-muted-foreground">
                    Therapist portal — therapist accounts only.
                  </p>
                )}

                {isSignUp && (
                  <div className="space-y-2">
                    <Label htmlFor="name">{t("auth.name")}</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">{t("auth.email")}</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">{t("auth.password")}</Label>
                  <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
                </div>

                {isSignUp && role === "patient" && (
                  <p className="text-xs text-muted-foreground rounded-md bg-secondary/40 border border-border/50 px-3 py-2">
                    ಖಾತೆ ತೆರೆದ ನಂತರ ನಿಮ್ಮ ಭಾಷೆ ಮತ್ತು ಚಿಕಿತ್ಸಾ ಆದ್ಯತೆಗಳನ್ನು ನಿಗದಿಪಡಿಸಲು ಕೆಲವೇ ಸರಳ ಪ್ರಶ್ನೆಗಳಿರುತ್ತವೆ.
                  </p>
                )}

                {authNotice && (
                  <Alert variant={authNotice.action ? "destructive" : "default"}>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>{authNotice.title}</AlertTitle>
                    <AlertDescription className="space-y-3">
                      <p>{authNotice.message}</p>
                      <div className="flex flex-wrap gap-2">
                        {authNotice.action === "login" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setIsSignUp(false);
                              setAuthNotice(null);
                            }}
                          >
                            {isKannada ? "ಲಾಗ್ ಇನ್‌ಗೆ ಹೋಗಿ" : "Switch to Log In"}
                          </Button>
                        )}
                        {(authNotice.action === "login" || authNotice.action === "reset") && (
                          <Button type="button" size="sm" variant="outline" onClick={goToResetPassword}>
                            {isKannada ? "ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಿ" : "Reset password"}
                          </Button>
                        )}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                <Button type="submit" className="w-full" size="lg" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {isSignUp ? t("auth.signup") : t("auth.login")}
                </Button>

                <p className="text-center text-sm text-muted-foreground">
                  {isSignUp ? t("auth.hasAccount") : t("auth.noAccount")}{" "}
                  <button
                    type="button"
                    className="text-primary underline font-medium"
                    onClick={() => setIsSignUp(!isSignUp)}
                  >
                    {isSignUp ? t("auth.login") : t("auth.signup")}
                  </button>
                </p>

                {!isSignUp && (
                  <button
                    type="button"
                    className="block w-full text-center text-sm font-medium text-primary underline"
                    onClick={goToResetPassword}
                  >
                    {isKannada ? "ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?" : "Forgot password?"}
                  </button>
                )}
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
