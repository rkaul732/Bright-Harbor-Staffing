export type AppRole = "employee" | "supervisor" | "admin";

export type ProgramName =
  "Accounting"
  | "Arrive Together"
  | "Barricaded Subjects"
  | "Billing"
  | "Bright Horizons"
  | "Crisis Stabilization"
  | "Facilities"
  | "HR"
  | "IT"
  | "Marketing/Development"
  | "Nursing & Medical"
  | "Nursing Case Management"
  | "On POINT"
  | "Payroll"
  | "Primary Care"
  | "QADC"
  | "Recovery Services"
  | "Salt Bridge Farms"
  | "Community Resources for Emergency Support and Treatment (CREST)"
  | "Crisis Diversion"
  | "Involuntary Outpatient Commitment"
  | "PACT I"
  | "PACT II"
  | "Access"
  | "LEAP (Arrive Together, On POINT, Barricaded Subjects)"
  | "Outpatient Services"
  | "Intensive Family Support Services"
  | "Oasis"
  | "Integrated System of Care (ISC)"
  | "Intensive Outpatient"
  | "Level I Outpatient"
  | "Medication Assisted Treatment (MAT)"
  | "Shore Haven"
  | "Code Red/Code Blue"
  | "Front Desk"
  | "Building Empowerment to Achieve Community Housing (BEACH)"
  | "Beacon/ Anchor"
  | "Chelsea"
  | "Supportive Housing Assistance to Reach Excellence (SHARE)"
  | "Wellness Assistance Valuing Excellence (WAVE)"
  | "Progressive Assistance to Transition from Homelessness (PATH)"
  | "Housing Supports Program (HSP)"
  | "TIDES"
  | "Bayside"
  | "Empowering Mind, Body and Recovery after Challenging Experiences (EMBRACE)"
  | "Intensive In Community Services (IIC)"
  | "Children & Families Outpatient Services"
  | "Healing through Outpatient Perinatal Education & Support (HOPES)"
  | "Keeping Families Together - OCEAN"
  | "Keeping Families Together - MONMOUTH"
  | "Supervised Visits"
  | "Directions"
  | "Youth Electronic Monitoring"
  | "Youth Recovery Services (YRS)"
  | "Family Crisis Intervention Unit (FCIU)"
  | "REAL Team"
  | "The NOOK"
  | "Ocean Academy"
  | "SOLAS";

export type LocationName =
  | "Point Pleasant"
  | "Little Egg Harbor"
  | "Berkeley"
  | "Toms River";

export type SkillName =
  | "Direct care"
  | "Case management"
  | "Driving"
  | "Wraparound service coordination";

export type ShiftCategory = "standard" | "emergency";

export type ShiftStatus = "open" | "covered" | "cancelled" | "draft";

export type RequestStatus =
  | "pending_supervisor_approval"
  | "approved"
  | "declined"
  | "cancelled";

export type AutomatedMessageEvent = "request_submitted" | "time_off_approved" | "time_off_declined";

export type AutomatedEmailStatus = "queued" | "sent" | "failed";

export type ProfileStatus = "pending" | "approved" | "suspended";

export type CalendarMode = "month" | "day";

export type AppUser = {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  avatar_url?: string | null;
  phone?: string | null;
  created_at: string;
  last_sign_in_at?: string | null;
  previous_sign_in_at?: string | null;
  deleted_at?: string | null;
  account_type_changed_at?: string | null;
};

export type WorkerProfile = {
  id: string;
  user_id: string;
  status: ProfileStatus;
  program_name: ProgramName;
  program_names: ProgramName[];
  approved_program_names: ProgramName[];
  availability: string[];
  skills: SkillName[];
  account_information?: Record<string, string>;
  photo_url?: string | null;
  created_at: string;
  last_sign_in_at?: string | null;
};

export type SupervisorProfile = {
  id: string;
  user_id: string;
  status: ProfileStatus;
  program_names: ProgramName[];
  requested_program_names?: ProgramName[] | null;
  location_name?: LocationName | null;
  front_desk_location_name?: string | null;
  title?: string | null;
  created_at: string;
  last_sign_in_at?: string | null;
};

export type AdminProfile = {
  id: string;
  user_id: string;
  status: ProfileStatus;
  program_names: ProgramName[];
  requested_program_names?: ProgramName[] | null;
  is_super_admin: boolean;
  created_at: string;
  last_sign_in_at?: string | null;
};

export type ShiftPost = {
  id: string;
  title: string;
  details: string | null;
  program_name: ProgramName;
  location_name: LocationName;
  shift_date: string;
  start_time: string;
  end_time: string;
  requirements: SkillName[];
  openings: number;
  filled_openings: number;
  pay_rate: number;
  category: ShiftCategory;
  urgent: boolean;
  status: ShiftStatus;
  created_by: string;
  posted_by_role: AppRole;
  owner_user_id: string | null;
  supervisor_email: string | null;
  created_at: string;
  updated_at: string;
};

export type ShiftRequest = {
  id: string;
  shift_id: string;
  requestor_id: string;
  requestor_name: string;
  note: string | null;
  status: RequestStatus;
  supervisor_email: string | null;
  routed_at: string;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_comment?: string | null;
  created_at: string;
};

export type TimeOffType = "vacation" | "personal" | "birthday" | "sick" | "admin" | "training";

export type TimeOffRequest = {
  id: string;
  user_id: string;
  employee_name: string;
  program_name: ProgramName;
  start_date: string;
  end_date: string;
  leave_type?: TimeOffType | null;
  start_time?: string | null;
  end_time?: string | null;
  reason: string;
  special_approval_requested?: boolean;
  date_conflict?: boolean;
  blackout_conflict?: boolean;
  status: RequestStatus;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_comment?: string | null;
  created_at: string;
};

export type CalendarTimeOffEntry = Pick<
  TimeOffRequest,
  "id" | "employee_name" | "program_name" | "start_date" | "end_date" | "start_time" | "end_time" | "status"
> & { isSupervisor?: boolean; isAnonymous?: boolean };

export type OceanAcademyBlackout = {
  id: string;
  start_date: string;
  end_date: string;
  note: string | null;
  created_by: string;
  created_at: string;
};

export type Message = {
  id: string;
  request_id: string | null;
  shift_id: string | null;
  sender_id: string;
  sender_name: string;
  recipient_id: string | null;
  body: string;
  created_at: string;
  read_at?: string | null;
};

export type RequestView = {
  reviewer_id: string;
  request_kind: "shift" | "time-off";
  request_id: string;
  viewed_at: string;
};

export type Reschedule = {
  id: string;
  shift_id: string;
  requested_by: string;
  old_shift_date: string;
  old_start_time: string;
  old_end_time: string;
  new_shift_date: string;
  new_start_time: string;
  new_end_time: string;
  reason: string | null;
  status: RequestStatus;
  created_at: string;
};

export type Cancelation = {
  id: string;
  shift_id: string;
  requested_by: string;
  reason: string | null;
  status: RequestStatus;
  created_at: string;
};

export type SavedShift = {
  id: string;
  shift_id: string;
  user_id: string;
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string | null;
  role: AppRole | "all";
  title: string;
  body: string;
  created_at: string;
  read_at?: string | null;
  request_kind?: "shift" | "time-off" | null;
  request_id?: string | null;
};

export type AdSlot = {
  id: string;
  title: string;
  body: string;
  cta_label: string;
  cta_href: string;
  program_name: string;
  placement: "dashboard" | "calendar" | "mobile";
  active: boolean;
  created_at: string;
};

export type MonthlyWinner = {
  id: string;
  month: string;
  user_id: string;
  worker_name: string;
  approved_shift_count: number;
  location_name?: LocationName | null;
  created_at: string;
};

export type AutomatedMessageTemplate = {
  id: string;
  name: string;
  event_type: AutomatedMessageEvent;
  program_names: ProgramName[];
  subject: string;
  body_html: string;
  active: boolean;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type AutomatedEmailDelivery = {
  id: string;
  template_id: string | null;
  request_id: string | null;
  event_type: AutomatedMessageEvent;
  program_name: ProgramName;
  recipient_user_id: string | null;
  recipient_email: string;
  recipient_name: string;
  subject: string;
  body_html: string;
  status: AutomatedEmailStatus;
  metadata: Record<string, unknown>;
  error_message: string | null;
  created_at: string;
  sent_at: string | null;
};

export type AnalyticsSummary = {
  openShifts: number;
  coveredShifts: number;
  pendingRequests: number;
  pendingTimeOffRequests: number;
  approvedWorkers: number;
  activeSupervisors: number;
  thisMonthRequests: number;
};

export type DashboardData = {
  currentUser: AppUser;
  users: AppUser[];
  workerProfiles: WorkerProfile[];
  supervisorProfiles: SupervisorProfile[];
  adminProfiles: AdminProfile[];
  shifts: ShiftPost[];
  requests: ShiftRequest[];
  timeOffRequests: TimeOffRequest[];
  oceanAcademyBlackouts: OceanAcademyBlackout[];
  reviewableTimeOffRequestIds: string[];
  requestViews: RequestView[];
  messages: Message[];
  savedShifts: SavedShift[];
  notifications: Notification[];
  adSlots: AdSlot[];
  monthlyWinners: MonthlyWinner[];
  analytics: AnalyticsSummary;
  isDemo: boolean;
};
