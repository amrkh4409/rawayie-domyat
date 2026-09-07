import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      title: "Log in",
      email: "Email",
      password: "Password",
      submit: "Log in",
      invalidCredentials: "Invalid email or password",
    };
    return map[key] ?? key;
  },
}));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  Link: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@tanstack/react-query", () => ({
  useMutation: () => ({
    mutate: vi.fn(),
    isPending: false,
  }),
}));

vi.mock("@/lib/api/auth", () => ({
  login: vi.fn(),
}));

vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({
    user: null,
    isLoading: false,
    refetch: vi.fn(),
  }),
}));

// LoginForm imports form components that use react-hook-form context;
// render the exported LoginForm which wraps LoginFormInner in Suspense.
import { LoginForm } from "@/features/auth/components/login-form";

describe("LoginForm", () => {
  it("renders email/password fields and submit button with translated labels", () => {
    render(<LoginForm />);
    expect(screen.getByLabelText("Email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
    const buttons = screen.getAllByRole("button", { name: "Log in" });
    expect(buttons.length).toBeGreaterThanOrEqual(1);
  });

  it("submit button is enabled when not pending", () => {
    render(<LoginForm />);
    const button = screen.getAllByRole("button", { name: "Log in" })[0];
    expect(button.hasAttribute("disabled")).toBe(false);
  });
});
