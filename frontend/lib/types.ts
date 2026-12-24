export type VisitType = "Walk-in" | "Appointment";

export type TokenStage = "Reception" | "Vital Signs" | "Consultation" | "Completed";

export type TokenStatus = "Waiting" | "In Progress" | "On Hold" | "Delayed" | "Completed";

export type StaffRole = "Admin" | "Receptionist" | "Vitals Nurse" | "Doctor";

export type StaffStatus = "Active" | "Disabled";

export type DoctorAvailability = "Available" | "In Consultation" | "On Break" | "Offline";

export type TvLayoutMode = "Split View" | "Stage-wise Board" | "Doctor-wise Grid";

export interface TokenItem {
  id: string;
  tokenNumber: string;
  patientName: string;
  patientMeta: string | null;
  visitType: VisitType;
  stage: TokenStage;
  assignedTo: string;
  doctorId?: string;
  waitMinutes: number;
  status: TokenStatus;
  issuedAt: string;
  slotTime?: string;
  slotDate?: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: StaffRole;
  assignedStation: string;
  status: StaffStatus;
  lastLogin: string;
  linkedDoctorId?: string;
}

export interface DoctorProfile {
  id: string;
  firstName: string;
  lastName: string;
  qualification: string;
  specialty: string;
  room: string;
  avgConsultMinutes: number;
  shiftHours: string;
  status: DoctorAvailability;
  linkedUserId?: string;
}

export function formatDoctorName(doctor: {
  firstName: string;
  lastName: string;
}): string {
  return `${doctor.firstName} ${doctor.lastName}`.trim();
}

export interface KioskDevice {
  id: string;
  name: string;
  location: string;
  online: boolean;
  enabled: boolean;
  lastHeartbeat: string;
}

export type KioskAdsLayoutMode =
  | "Split Screen"
  | "Side by Side"
  | "Bottom Banner"
  | "Full Screen"
  | "Off";

export interface KioskConfig {
  headline: string;
  showLogo: boolean;
  enableWalkIn: boolean;
  enableAppointment: boolean;
  footerNote: string;
  languages: string[];
  adsScreenText: string;
  adsLayoutMode: KioskAdsLayoutMode;
}

export interface TvDevice {
  id: string;
  name: string;
  zone: "All Stages" | "Reception Only" | "Vitals Only" | "Doctors Wing";
  online: boolean;
  enabled: boolean;
}

export interface TvConfig {
  layoutMode: TvLayoutMode;
  showRoomNumber: boolean;
  showDoctorName: boolean;
  showWaitEstimate: boolean;
  tickerEnabled: boolean;
  tickerText: string;
  chimeEnabled: boolean;
  voiceCalloutEnabled: boolean;
  refreshSeconds: 5 | 10 | 15;
}

export interface RolePermission {
  id: string;
  capability: string;
  description: string;
  roles: Record<StaffRole, boolean>;
}
