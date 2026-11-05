import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrandLogo } from "./brand-logo";

describe("BrandLogo Component", () => {
  it("renders both light and dark logos with correct theme CSS classes", () => {
    const { container } = render(<BrandLogo size="md" alt="Test Brand" />);

    const images = screen.getAllByAltText("Test Brand");
    expect(images.length).toBe(2);

    // Light logo
    const lightImg = images[0];
    expect(lightImg.getAttribute("src")).toContain("logo.svg");
    expect(lightImg.className).toContain("dark:hidden");

    // Dark logo
    const darkImg = images[1];
    expect(darkImg.getAttribute("src")).toContain("logo-dark.svg");
    expect(darkImg.className).toContain("hidden");
    expect(darkImg.className).toContain("dark:block");

    // Wrapper container
    const wrapper = container.querySelector("span");
    expect(wrapper).toBeDefined();
    expect(wrapper?.className).toContain("size-9");
  });

  it("applies different size presets correctly", () => {
    const { container: c1 } = render(<BrandLogo size="xs" />);
    expect(c1.querySelector("span")?.className).toContain("size-6");

    const { container: c2 } = render(<BrandLogo size="sm" />);
    expect(c2.querySelector("span")?.className).toContain("size-8");

    const { container: c3 } = render(<BrandLogo size="lg" />);
    expect(c3.querySelector("span")?.className).toContain("w-11");

    const { container: c4 } = render(<BrandLogo size="hero" />);
    expect(c4.querySelector("span")?.className).toContain("max-w-xs");
  });
});

