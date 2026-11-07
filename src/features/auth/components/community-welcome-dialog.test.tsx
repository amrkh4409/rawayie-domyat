import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CommunityWelcomeDialog } from "./community-welcome-dialog";
import type { CommunityGroup, SocialLink } from "@/types/api/settings";

vi.mock("next-intl", () => ({
  useLocale: () => "ar",
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      title: "أهلاً بك في مجتمع روائع دمياط!",
      description: "تم إنشاء حسابك بنجاح! نحن سعداء بانضمامك إلينا.",
      accountCreated: "تم إنشاء الحساب بنجاح",
      primaryGroupDefaultDesc: "مجتمع تفاعلي يضم أهالي ومحبي دمياط.",
      joinNow: "انضم إلى جروب الفيسبوك الآن",
      otherCommunities: "مجتمعات وقنوات أخرى",
      followUs: "تابعنا على منصاتنا",
      continueToSite: "المتابعة إلى الموقع",
    };
    return map[key] ?? key;
  },
}));

describe("CommunityWelcomeDialog", () => {
  const mockPrimaryGroup: CommunityGroup = {
    id: "cg-1",
    name: "جروب روائع دمياط الرسمي",
    description: "جروب الفيسبوك لمشاركة الأخبار والتراث",
    platform: "FACEBOOK",
    url: "https://facebook.com/groups/rawayie-domyat",
    isPrimary: true,
    isActive: true,
    order: 0,
  };

  const mockSecondaryGroup: CommunityGroup = {
    id: "cg-2",
    name: "مجتمع الواتساب",
    platform: "WHATSAPP",
    url: "https://chat.whatsapp.com/test",
    isPrimary: false,
    isActive: true,
    order: 1,
  };

  const mockSocialLink: SocialLink = {
    platform: "INSTAGRAM",
    url: "https://instagram.com/rawayie",
    isActive: true,
    order: 0,
  };

  it("renders the primary community group with invite link", () => {
    const handleContinue = vi.fn();
    const handleOpenChange = vi.fn();

    render(
      <CommunityWelcomeDialog
        open={true}
        onOpenChange={handleOpenChange}
        primaryGroup={mockPrimaryGroup}
        secondaryGroups={[mockSecondaryGroup]}
        socialLinks={[mockSocialLink]}
        onContinue={handleContinue}
      />,
    );

    expect(screen.getByText("جروب روائع دمياط الرسمي")).toBeDefined();
    expect(screen.getByText("جروب الفيسبوك لمشاركة الأخبار والتراث")).toBeDefined();

    const joinBtn = screen.getByRole("link", { name: /انضم إلى جروب الفيسبوك الآن/i });
    expect(joinBtn.getAttribute("href")).toBe("https://facebook.com/groups/rawayie-domyat");
    expect(joinBtn.getAttribute("target")).toBe("_blank");

    // Secondary group
    expect(screen.getByText("مجتمع الواتساب")).toBeDefined();
  });

  it("calls onContinue when clicking continue button", () => {
    const handleContinue = vi.fn();
    const handleOpenChange = vi.fn();

    render(
      <CommunityWelcomeDialog
        open={true}
        onOpenChange={handleOpenChange}
        primaryGroup={mockPrimaryGroup}
        onContinue={handleContinue}
      />,
    );

    const continueBtn = screen.getByRole("button", { name: /المتابعة إلى الموقع/i });
    fireEvent.click(continueBtn);

    expect(handleOpenChange).toHaveBeenCalledWith(false);
    expect(handleContinue).toHaveBeenCalledTimes(1);
  });

  it("renders custom title and description overrides when passed", () => {
    render(
      <CommunityWelcomeDialog
        open={true}
        onOpenChange={vi.fn()}
        primaryGroup={mockPrimaryGroup}
        customTitle="عنوان مخصص للترحيب"
        customDescription="نص مخصص لوصف المجتمع"
        onContinue={vi.fn()}
      />,
    );

    expect(screen.getByText("عنوان مخصص للترحيب")).toBeDefined();
    expect(screen.getByText("نص مخصص لوصف المجتمع")).toBeDefined();
  });
});
