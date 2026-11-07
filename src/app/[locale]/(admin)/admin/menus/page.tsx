"use client";

import { MenuBuilder } from "@/features/menus/components/menu-builder";

export default function AdminMenusPage() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
      <MenuBuilder />
    </div>
  );
}

