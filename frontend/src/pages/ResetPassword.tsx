import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { NavHeader } from "@/components/NavHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { session, resetPassword, logout } = useAuth();
  const { language } = useLanguage();
  const isKn = language === "kn";
  const requestedRole = searchParams.get("role");
  const loginRole =
    requestedRole === "patient" || requestedRole === "therapist" ? requestedRole : null;
  const loginPath = loginRole ? `/login?role=${loginRole}` : "/login";

  const getLoginPath = () => {
    const params = new URLSearchParams();
    if (email.trim()) params.set("email", email.trim());
    if (loginRole) params.set("role", loginRole);
    const query = params.toString();
    return `/login${query ? `?${query}` : ""}`;
  };

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [savedPassword, setSavedPassword] = useState("");
  const [showSavedPassword, setShowSavedPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const emailParam = searchParams.get("email");
    if (emailParam) {
      setEmail(emailParam.trim());
    } else if (session?.user?.email) {
      setEmail(session.user.email);
    }
  }, [searchParams, session]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!email.trim()) {
      toast.error(isKn ? "ದಯವಿಟ್ಟು ನಿಮ್ಮ ಇಮೇಲ್ ನಮೂದಿಸಿ." : "Please enter your email.");
      return;
    }

    if (password.length < 6) {
      toast.error(
        isKn
          ? "ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳಿರಬೇಕು."
          : "Use at least 6 characters for your new password."
      );
      return;
    }

    if (password !== confirmPassword) {
      toast.error(
        isKn ? "ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿಲ್ಲ." : "Passwords do not match."
      );
      return;
    }

    setSaving(true);
    const { error, message } = await resetPassword(email.trim(), password);
    setSaving(false);

    if (error) {
      toast.error(error);
      return;
    }

    setSavedPassword(password);
    setResetSuccess(true);
    toast.success(
      isKn
        ? "ಪಾಸ್‌ವರ್ಡ್ ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ!"
        : "Password updated successfully!"
    );

    // If there was an active session, log out so user signs in cleanly
    if (session) {
      logout().catch(() => {});
    }
  };

  const handleCopyPassword = () => {
    if (!savedPassword) return;
    navigator.clipboard.writeText(savedPassword);
    setCopied(true);
    toast.success(isKn ? "ಪಾಸ್‌ವರ್ಡ್ ನಕಲಿಸಲಾಗಿದೆ!" : "Password copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-secondary/30">
      <NavHeader showBack backTo={loginPath} />
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <Card className="w-full max-w-md border-2 shadow-xl">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-sm">
              {resetSuccess ? (
                <ShieldCheck className="h-7 w-7 text-success" />
              ) : (
                <KeyRound className="h-7 w-7 text-primary" />
              )}
            </div>
            <CardTitle className="text-2xl font-heading">
              {resetSuccess
                ? isKn
                  ? "ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಗಿದೆ!"
                  : "Password Reset Complete!"
                : isKn
                ? "ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಿ"
                : "Reset Your Password"}
            </CardTitle>
            <CardDescription>
              {resetSuccess
                ? isKn
                  ? "ನಿಮ್ಮ ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ."
                  : "Your account is secured with your new password."
                : isKn
                ? "ನಿಮ್ಮ ನೋಂದಾಯಿತ ಇಮೇಲ್ ಮತ್ತು ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ."
                : "Enter your registered email and choose a new password."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {resetSuccess ? (
              <div className="space-y-5">
                <Alert className="border-success/40 bg-success/10 text-foreground">
                  <ShieldCheck className="h-5 w-5 text-success" />
                  <AlertTitle className="font-bold text-success">
                    {isKn ? "ಯಶಸ್ವಿಯಾಗಿದೆ" : "Success"}
                  </AlertTitle>
                  <AlertDescription className="text-sm mt-1">
                    {isKn
                      ? `${email} ಗಾಗಿ ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಸಿದ್ಧವಾಗಿದೆ. ಮುಂದಿನ ಲಾಗಿನ್‌ಗೆ ಇದನ್ನು ಬಳಸಿ.`
                      : `Your new password has been set for ${email}. Keep it safe for logging in.`}
                  </AlertDescription>
                </Alert>

                {/* Display entered password so user is never troubled or confused */}
                <div className="rounded-xl border border-border/80 bg-muted/40 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    <span>{isKn ? "ನೀವು ನೀಡಿದ ಪಾಸ್‌ವರ್ಡ್" : "Your Entered Password"}</span>
                    <button
                      type="button"
                      onClick={() => setShowSavedPassword(!showSavedPassword)}
                      className="text-primary hover:underline text-xs flex items-center gap-1"
                    >
                      {showSavedPassword ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          {isKn ? "ಮರೆಮಾಡಿ" : "Hide"}
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          {isKn ? "ತೋರಿಸಿ" : "Show"}
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 font-mono text-base bg-background px-3 py-2 rounded-lg border border-border select-all">
                      {showSavedPassword
                        ? savedPassword
                        : "•".repeat(Math.max(savedPassword.length, 8))}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 shrink-0"
                      onClick={handleCopyPassword}
                      title="Copy password"
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-success" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {isKn
                      ? "ಈ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ನೆನಪಿಡಿ ಅಥವಾ ಸುರಕ್ಷಿತವಾಗಿ ನಕಲಿಸಿ."
                      : "Note down or copy this password so you can sign in easily."}
                  </p>
                </div>

                <Button
                  type="button"
                  size="lg"
                  className="w-full gap-2 shadow-md"
                  onClick={() =>
                    navigate(getLoginPath(), { replace: true })
                  }
                >
                  <LogIn className="h-4 w-4" />
                  {isKn ? "ಈಗ ಲಾಗ್ ಇನ್ ಮಾಡಿ" : "Log In With New Password"}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">
                    {isKn ? "ನೋಂದಾಯಿತ ಇಮೇಲ್" : "Registered Email"}
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="user@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="new-password">
                      {isKn ? "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್" : "New Password"}
                    </Label>
                    <span className="text-[11px] text-muted-foreground">
                      {isKn ? "ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳು" : "Min. 6 characters"}
                    </span>
                  </div>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                      tabIndex={-1}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password">
                    {isKn ? "ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ" : "Confirm New Password"}
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                      tabIndex={-1}
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {password && confirmPassword && (
                    <p
                      className={`text-[11px] font-medium ${
                        password === confirmPassword
                          ? "text-success"
                          : "text-destructive"
                      }`}
                    >
                      {password === confirmPassword
                        ? isKn
                          ? "✓ ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಾಣಿಕೆಯಾಗಿವೆ"
                          : "✓ Passwords match"
                        : isKn
                        ? "✗ ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿಲ್ಲ"
                        : "✗ Passwords do not match"}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={saving}
                >
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  <LockKeyhole className="mr-2 h-4 w-4" />
                  {isKn ? "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಉಳಿಸಿ" : "Save New Password"}
                </Button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => navigate(loginPath)}
                    className="text-xs text-primary hover:underline font-medium"
                  >
                    {isKn ? "← ಲಾಗ್ ಇನ್‌ಗೆ ಹಿಂತಿರುಗಿ" : "← Back to Log In"}
                  </button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}