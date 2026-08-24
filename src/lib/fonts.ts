import localFont from "next/font/local";

export const cairoSans = localFont({
  src: [
    { path: "../assets/fonts/Cairo-400.ttf", weight: "400", style: "normal" },
    { path: "../assets/fonts/Cairo-500.ttf", weight: "500", style: "normal" },
    { path: "../assets/fonts/Cairo-600.ttf", weight: "600", style: "normal" },
    { path: "../assets/fonts/Cairo-700.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-sans",
  display: "swap",
});

export const latinFallback = localFont({
  src: [
    {
      path: "../assets/fonts/IBMPlexSans-400.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../assets/fonts/IBMPlexSans-500.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../assets/fonts/IBMPlexSans-600.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../assets/fonts/IBMPlexSans-700.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-latin",
  display: "swap",
});
