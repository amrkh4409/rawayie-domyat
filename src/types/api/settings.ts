export type CommunityPlatform =
  | "FACEBOOK"
  | "WHATSAPP"
  | "TELEGRAM"
  | "DISCORD"
  | "OTHER";

export type SocialPlatform =
  | "FACEBOOK"
  | "INSTAGRAM"
  | "X"
  | "YOUTUBE"
  | "TIKTOK"
  | "LINKEDIN"
  | "WHATSAPP"
  | "OTHER";

export interface CommunityGroup {
  id: string;
  name: string;
  description?: string | null;
  platform: CommunityPlatform | string;
  url: string;
  isPrimary: boolean;
  isActive: boolean;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SocialLink {
  id?: string;
  platform: SocialPlatform | string;
  url: string;
  isActive: boolean;
  order: number;
}

export interface PublicSettingsResponse {
  communityGroups: CommunityGroup[];
  socialLinks: SocialLink[];
  settings: {
    community_modal_enabled?: boolean;
    community_modal_title_ar?: string;
    community_modal_title_en?: string;
    community_modal_desc_ar?: string;
    community_modal_desc_en?: string;
    [key: string]: any;
  };
}

export interface AdminSettingsResponse {
  communityGroups: CommunityGroup[];
  socialLinks: SocialLink[];
  settings: Record<string, any>;
}

export interface CreateCommunityGroupInput {
  name: string;
  description?: string;
  platform: string;
  url: string;
  isPrimary?: boolean;
  isActive?: boolean;
  order?: number;
}

export interface UpdateCommunityGroupInput {
  name?: string;
  description?: string;
  platform?: string;
  url?: string;
  isPrimary?: boolean;
  isActive?: boolean;
  order?: number;
}

export interface UpsertSocialLinksInput {
  links: Array<{
    platform: string;
    url: string;
    isActive?: boolean;
    order?: number;
  }>;
}

export interface UpdateSettingsInput {
  settings: Record<string, any>;
}

