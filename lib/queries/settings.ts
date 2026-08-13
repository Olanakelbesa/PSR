import { useQuery } from "@tanstack/react-query";
import api from "@/lib/axios";

export interface SystemSettingItem {
  key: string;
  value: string;
  label: string;
  category: string;
  description?: string;
  updated_at?: string;
}

export interface PublicSettingsResponse {
  success: boolean;
  settings: Record<string, string>;
  items?: SystemSettingItem[];
}

export function usePublicSettings() {
  return useQuery<PublicSettingsResponse>({
    queryKey: ["publicSettings"],
    queryFn: async () => {
      const res = await api.get("/bff/v1/settings/public/");
      return res.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes cache
    refetchOnWindowFocus: false,
  });
}

export function getSettingValue(
  settingsMap: Record<string, string> | undefined,
  key: string,
  defaultValue: string = ""
): string {
  if (!settingsMap || !(key in settingsMap)) {
    return defaultValue;
  }
  const val = settingsMap[key];
  return val !== undefined && val !== null && val.trim() !== "" ? val : defaultValue;
}
