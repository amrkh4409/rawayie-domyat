import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-16 bg-background">
      <div className="w-full max-w-md bg-card/45  p-6 sm:p-8 rounded-2xl border border-border shadow-xs">
        <ResetPasswordForm />
      </div>
    </div>
  );
}
