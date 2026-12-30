export type VisitType = "Walk-in" | "Appointment";

export type TokenStage = "Reception" | "Vital Signs" | "Consultation" | "Completed";

export type TokenStatus = "Waiting" | "In Progress" | "On Hold" | "Delayed" | "Completed";

export type StaffRole = "Admin" | "Receptionist" | "Vitals Nurse" | "Doctor";

export type StaffStatus = "Active" | "Disabled";

export type DoctorAvailability = "Available" | "In Consultation" | "On Break" | "Offline";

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
  firstName: string;
  lastName: string;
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
  specialty: string;
  room: string;
  avgConsultMinutes: number;
  shiftHours: string;
  status: DoctorAvailability;
  appointmentEnabled: boolean;
  slotDurationMinutes: number;
  linkedUserId?: string;
  queueLoad?: number;
}

export function formatUserName(user: {
  firstName: string;
  lastName: string;
}): string {
  return `${user.firstName} ${user.lastName}`.trim();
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

export interface TvDevice {
  id: string;
  name: string;
  zone: "All Stages" | "Reception Only" | "Vitals Only" | "Doctors Wing";
  online: boolean;
  enabled: boolean;
}

export interface RolePermission {
  id: string;
  capability: string;
  description: string;
  roles: Record<StaffRole, boolean>;
}

export interface EffectivePermission {
  id: string;
  capability: string;
  description: string;
  enabled: boolean;
}

export type AdMediaType = "image" | "video";

export type AdDisplayTarget = "all" | "kiosk" | "reception" | "doctor" | "floor";

export interface AdminKioskSettings {
  kioskDisplayEnabled: boolean;
  kioskOfflineMessage: string;
  updatedAt: string;
}

export interface UpdateKioskConfigPayload {
  kioskDisplayEnabled?: boolean;
  kioskOfflineMessage?: string;
}

export interface AdminTvSettings {
  tvDisplayEnabled: boolean;
  receptionTvEnabled: boolean;
  doctorTvEnabled: boolean;
  tvOfflineMessage: string;
  updatedAt: string;
}

export interface UpdateTvConfigPayload {
  tvDisplayEnabled?: boolean;
  receptionTvEnabled?: boolean;
  doctorTvEnabled?: boolean;
  tvOfflineMessage?: string;
}

export interface AdItem {
  id: string;
  title: string;
  mediaType: AdMediaType;
  cloudinaryPublicId: string;
  cloudinaryUrl: string;
  durationSec: number;
  displayTarget: AdDisplayTarget;
  targetFloor?: string | null;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdBottomTextItem {
  id: string;
  text: string;
  displayTarget: AdDisplayTarget;
  targetFloor?: string | null;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface UploadedAdMedia {
  cloudinaryUrl: string;
  cloudinaryPublicId: string;
  mediaType: AdMediaType;
}

export interface CreateAdPayload {
  title: string;
  mediaType: AdMediaType;
  cloudinaryPublicId: string;
  cloudinaryUrl: string;
  durationSec?: number;
  displayTarget?: AdDisplayTarget;
  targetFloor?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateAdPayload {
  title?: string;
  mediaType?: AdMediaType;
  cloudinaryPublicId?: string;
  cloudinaryUrl?: string;
  durationSec?: number;
  displayTarget?: AdDisplayTarget;
  targetFloor?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface CreateAdBottomTextPayload {
  text: string;
  displayTarget?: AdDisplayTarget;
  targetFloor?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateAdBottomTextPayload {
  text?: string;
  displayTarget?: AdDisplayTarget;
  targetFloor?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface PublicKioskDisplayPayload {
  displayEnabled: boolean;
  offlineMessage: string;
  ads: AdItem[];
  bottomTexts: AdBottomTextItem[];
}

export interface IssuePublicKioskTokenPayload {
  patientName: string;
  mobile: string;
  visitType?: VisitType;
}

export interface PublicKioskTokenResponse {
  token: TokenItem;
}

export interface PublicReceptionTvRow {
  id: string;
  tokenNumber: string;
  counter: string;
  status: string;
}

export interface PublicDoctorTvRow {
  id: string;
  tokenNumber: string;
  room: string;
  doctor: string;
  status: string;
}

export interface PublicReceptionTvDisplayPayload {
  displayEnabled: boolean;
  offlineMessage: string;
  rows: PublicReceptionTvRow[];
  ads: AdItem[];
  bottomTexts: AdBottomTextItem[];
}

export interface PublicDoctorTvDisplayPayload {
  displayEnabled: boolean;
  offlineMessage: string;
  rows: PublicDoctorTvRow[];
  ads: AdItem[];
  bottomTexts: AdBottomTextItem[];
}

export interface PublicFloorDisplayPayload {
  displayEnabled: boolean;
  offlineMessage: string;
  floor: string;
  rows: FloorAssignmentItem[];
  ads: AdItem[];
  bottomTexts: AdBottomTextItem[];
}

export interface PatientRecord {
  id: string;
  patientName: string;
  phone: string;
  visitCount: number;
  lastVisitAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PatientsListPayload {
  totalCount: number;
  patients: PatientRecord[];
}

export interface UpdatePatientPayload {
  patientName?: string;
  phone?: string;
  visitCount?: number;
}

export interface FloorAssignmentItem {
  id: string;
  floor: string;
  roomNo: string;
  specialist: string;
  doctorId: string | null;
  doctorName: string;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFloorPayload {
  floor: string;
  roomNo?: string;
  specialist: string;
  doctorId?: string | null;
  doctorName: string;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateFloorPayload {
  floor?: string;
  roomNo?: string;
  specialist?: string;
  doctorId?: string | null;
  doctorName?: string;
  active?: boolean;
  sortOrder?: number;
}

export type AppointmentStatus = "Booked" | "Checked-In" | "Cancelled";

export interface DoctorSlotItem {
  slotTime: string;
  isBooked: boolean;
  status: "Available" | "Booked" | "Checked-In";
}

export interface DoctorSlotsResponse {
  doctorId: string;
  slotDate: string;
  slots: DoctorSlotItem[];
}

export interface AppointmentItem {
  id: string;
  doctorId: string;
  patientId: string | null;
  patientName: string;
  phone: string;
  slotDate: string;
  slotTime: string;
  status: AppointmentStatus;
  tokenId: string | null;
  doctorName: string;
  doctorSpecialty: string;
  doctorRoom: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAppointmentPayload {
  doctorId: string;
  patientName: string;
  mobile: string;
  slotDate: string;
  slotTime: string;
}

export interface KioskAppointmentDoctor {
  id: string;
  name: string;
  specialty: string;
  room: string;
  shiftHours: string;
  slotDurationMinutes: number;
  status: string;
  slots: DoctorSlotItem[];
}

export interface KioskAppointmentDoctorsPayload {
  slotDate: string;
  doctors: KioskAppointmentDoctor[];
}

export interface VerifyKioskAppointmentPayload {
  doctorId: string;
  slotTime: string;
  mobile: string;
}
