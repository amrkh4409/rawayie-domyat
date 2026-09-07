import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

import { AdminQuickActions } from "./admin-quick-actions";

describe("AdminQuickActions", () => {
  it("renders comments, media, and categories, but excludes articles, users, and tags", () => {
    const { container } = render(<AdminQuickActions userRole="ADMIN" />);

    // Retained actions
    expect(screen.getByText("actions.commentsQueue")).toBeTruthy();
    expect(screen.getByText("actions.mediaLibrary")).toBeTruthy();
    expect(screen.getByText("actions.categories")).toBeTruthy();

    // Removed actions per requirement
    expect(screen.queryByText("actions.reviewQueue")).toBeNull();
    expect(screen.queryByText("actions.usersManagement")).toBeNull();
    expect(screen.queryByText("actions.tags")).toBeNull();

    // Verify href links
    const links = Array.from(container.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(links).toContain("/admin/comments");
    expect(links).toContain("/admin/media");
    expect(links).toContain("/admin/categories");
    expect(links).not.toContain("/admin/articles");
    expect(links).not.toContain("/admin/users");
    expect(links).not.toContain("/admin/tags");
  });

  it("includes audit log only for SUPER_ADMIN", () => {
    const { rerender } = render(<AdminQuickActions userRole="ADMIN" />);
    expect(screen.queryByText("actions.auditLog")).toBeNull();

    rerender(<AdminQuickActions userRole="SUPER_ADMIN" />);
    expect(screen.getByText("actions.auditLog")).toBeTruthy();
  });
});
