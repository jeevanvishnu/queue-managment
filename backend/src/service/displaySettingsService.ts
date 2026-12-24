import { broadcastEvent } from "../config/websocket.js";
import type {
  AdsLayoutMode,
  DisplaySettings,
  TvLayoutMode,
} from "../models/displaySettingsModel.js";
import {
  getOrCreateDisplaySettings,
  updateDisplaySettings,
} from "../repositories/displaySettingsRepository.js";

export interface KioskSettingsDto {
  kioskDisplayEnabled: boolean;
  kioskOfflineMessage: string;
  headline: string;
  showLogo: boolean;
  enableWalkIn: boolean;
  enableAppointment: boolean;
  footerNote: string;
  languages: string[];
  adsScreenText: string;
  adsLayoutMode: AdsLayoutMode;
  updatedAt: Date;
}

export interface TvSettingsDto {
  tvDisplayEnabled: boolean;
  receptionTvEnabled: boolean;
  doctorTvEnabled: boolean;
  tvOfflineMessage: string;
  layoutMode: TvLayoutMode;
  showRoomNumber: boolean;
  showDoctorName: boolean;
  showWaitEstimate: boolean;
  tickerEnabled: boolean;
  tickerText: string;
  chimeEnabled: boolean;
  voiceCalloutEnabled: boolean;
  refreshSeconds: number;
  updatedAt: Date;
}

export type UpdateKioskSettingsInput = Partial<
  Omit<KioskSettingsDto, "updatedAt">
>;

export type UpdateTvSettingsInput = Partial<Omit<TvSettingsDto, "updatedAt">>;

function mapKioskSettings(row: DisplaySettings): KioskSettingsDto {
  return {
    kioskDisplayEnabled: row.kioskDisplayEnabled,
    kioskOfflineMessage: row.kioskOfflineMessage,
    headline: row.headline,
    showLogo: row.showLogo,
    enableWalkIn: row.enableWalkIn,
    enableAppointment: row.enableAppointment,
    footerNote: row.footerNote,
    languages: row.languages,
    adsScreenText: row.adsScreenText,
    adsLayoutMode: row.adsLayoutMode,
    updatedAt: row.updatedAt,
  };
}

function mapTvSettings(row: DisplaySettings): TvSettingsDto {
  return {
    tvDisplayEnabled: row.tvDisplayEnabled,
    receptionTvEnabled: row.receptionTvEnabled,
    doctorTvEnabled: row.doctorTvEnabled,
    tvOfflineMessage: row.tvOfflineMessage,
    layoutMode: row.layoutMode,
    showRoomNumber: row.showRoomNumber,
    showDoctorName: row.showDoctorName,
    showWaitEstimate: row.showWaitEstimate,
    tickerEnabled: row.tickerEnabled,
    tickerText: row.tickerText,
    chimeEnabled: row.chimeEnabled,
    voiceCalloutEnabled: row.voiceCalloutEnabled,
    refreshSeconds: row.refreshSeconds,
    updatedAt: row.updatedAt,
  };
}

/**
 * Returns the current Self-Service Kiosk configuration.
 */
export async function getAdminKioskSettings(): Promise<KioskSettingsDto> {
  const settings = await getOrCreateDisplaySettings();
  return mapKioskSettings(settings);
}

/**
 * Updates Self-Service Kiosk configuration and broadcasts the change over WebSocket.
 */
export async function updateAdminKioskSettings(
  input: UpdateKioskSettingsInput,
): Promise<KioskSettingsDto> {
  const updated = await updateDisplaySettings(input);
  const dto = mapKioskSettings(updated);
  broadcastEvent("kiosk:config_updated", dto);
  return dto;
}

/**
 * Returns the current TV Waiting-Room Display configuration.
 */
export async function getAdminTvSettings(): Promise<TvSettingsDto> {
  const settings = await getOrCreateDisplaySettings();
  return mapTvSettings(settings);
}

/**
 * Updates TV Waiting-Room Display configuration and broadcasts the change over WebSocket.
 */
export async function updateAdminTvSettings(
  input: UpdateTvSettingsInput,
): Promise<TvSettingsDto> {
  const updated = await updateDisplaySettings(input);
  const dto = mapTvSettings(updated);
  broadcastEvent("tv:config_updated", dto);
  return dto;
}
