export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type AppRole = "employee" | "supervisor" | "admin";
type ProfileStatus = "pending" | "approved" | "suspended";
type ProgramName =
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
type ShiftCategory = "standard" | "emergency";
type ShiftStatus = "open" | "covered" | "cancelled" | "draft";
type RequestStatus =
  | "pending_supervisor_approval"
  | "approved"
  | "declined"
  | "cancelled";
type AutomatedMessageEvent = "request_submitted" | "time_off_approved" | "time_off_declined";
type AutomatedEmailStatus = "queued" | "sent" | "failed";
type SkillName =
  | "Direct care"
  | "Case management"
  | "Driving"
  | "Wraparound service coordination";

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row & Record<string, unknown>;
  Insert: Insert & Record<string, unknown>;
  Update: Update & Record<string, unknown>;
  Relationships: [];
};

type UserRow = {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  avatar_url: string | null;
  phone: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  previous_sign_in_at: string | null;
  deleted_at: string | null;
  account_type_changed_at: string | null;
};

type WorkerProfileRow = {
  id: string;
  user_id: string;
  status: ProfileStatus;
  program_name: ProgramName;
  program_names: ProgramName[];
  approved_program_names: ProgramName[];
  availability: Json;
  skills: SkillName[];
  account_information: Json;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
  last_sign_in_at: string | null;
};

type SupervisorProfileRow = {
  id: string;
  user_id: string;
  status: ProfileStatus;
  program_names: ProgramName[];
  requested_program_names: ProgramName[] | null;
  location_name: string | null;
  front_desk_location_name: string | null;
  title: string | null;
  created_at: string;
  updated_at: string;
  last_sign_in_at: string | null;
};

type AdminProfileRow = {
  id: string;
  user_id: string;
  status: ProfileStatus;
  program_names: ProgramName[];
  requested_program_names: ProgramName[] | null;
  is_super_admin: boolean;
  created_at: string;
  updated_at: string;
  last_sign_in_at: string | null;
};

type StaffLoginEventRow = {
  id: number;
  user_id: string;
  signed_in_at: string;
  is_prior_last_sign_in: boolean;
  created_at: string;
};

type ShiftPostRow = {
  id: string;
  title: string;
  details: string | null;
  program_name: ProgramName;
  location_name: string;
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

type RequestRow = {
  id: string;
  shift_id: string;
  requestor_id: string;
  requestor_name: string;
  note: string | null;
  status: RequestStatus;
  supervisor_email: string | null;
  routed_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_comment: string | null;
  created_at: string;
};

type TimeOffRequestRow = {
  id: string;
  user_id: string;
  employee_name: string;
  program_name: ProgramName;
  start_date: string;
  end_date: string;
  leave_type: "vacation" | "personal" | "birthday" | "sick" | "admin" | "training" | null;
  start_time: string | null;
  end_time: string | null;
  reason: string;
  special_approval_requested: boolean;
  date_conflict: boolean;
  blackout_conflict: boolean;
  status: RequestStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_comment: string | null;
  created_at: string;
};

type OceanAcademyBlackoutRow = {
  id: string;
  start_date: string;
  end_date: string;
  note: string | null;
  created_by: string;
  created_at: string;
};

type RequestViewRow = {
  reviewer_id: string;
  request_kind: "shift" | "time-off";
  request_id: string;
  viewed_at: string;
};

type MessageRow = {
  id: string;
  request_id: string | null;
  shift_id: string | null;
  sender_id: string;
  sender_name: string;
  recipient_id: string | null;
  body: string;
  created_at: string;
  read_at: string | null;
};

type SavedShiftRow = {
  id: string;
  shift_id: string;
  user_id: string;
  created_at: string;
};

type RescheduleRow = {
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
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

type CancelationRow = {
  id: string;
  shift_id: string;
  requested_by: string;
  reason: string | null;
  status: RequestStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

type NotificationRow = {
  id: string;
  user_id: string | null;
  role: AppRole | "all";
  title: string;
  body: string;
  created_at: string;
  read_at: string | null;
  request_kind: "shift" | "time-off" | null;
  request_id: string | null;
};

type AdSlotRow = {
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

type MonthlyWinnerRow = {
  id: string;
  month: string;
  user_id: string;
  worker_name: string;
  approved_shift_count: number;
  location_name: string | null;
  created_at: string;
};

type AutomatedMessageTemplateRow = {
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

type AutomatedEmailDeliveryRow = {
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
  metadata: Json;
  error_message: string | null;
  created_at: string;
  sent_at: string | null;
};

export type Database = {
  public: {
    Tables: {
      users: Table<
        UserRow,
        {
          id: string;
          email: string;
          full_name?: string;
          role?: AppRole;
          avatar_url?: string | null;
          phone?: string | null;
          created_at?: string;
          last_sign_in_at?: string | null;
          previous_sign_in_at?: string | null;
          deleted_at?: string | null;
        }
      >;
      worker_profiles: Table<
        WorkerProfileRow,
        Partial<WorkerProfileRow> & { user_id: string }
      >;
      supervisor_profiles: Table<
        SupervisorProfileRow,
        Partial<SupervisorProfileRow> & { user_id: string }
      >;
      admin_profiles: Table<
        AdminProfileRow,
        Partial<AdminProfileRow> & { user_id: string }
      >;
      staff_login_events: Table<
        StaffLoginEventRow,
        { user_id: string; signed_in_at: string; is_prior_last_sign_in?: boolean }
      >;
      shift_posts: Table<
        ShiftPostRow,
        Partial<ShiftPostRow> & {
          title: string;
          location_name: string;
          shift_date: string;
          start_time: string;
          end_time: string;
          created_by: string;
          posted_by_role: AppRole;
        }
      >;
      requests: Table<
        RequestRow,
        Partial<RequestRow> & {
          shift_id: string;
          requestor_id: string;
          requestor_name: string;
        }
      >;
      time_off_requests: Table<
        TimeOffRequestRow,
        Partial<TimeOffRequestRow> & {
          user_id: string;
          employee_name: string;
          program_name: ProgramName;
          start_date: string;
          end_date: string;
          reason: string;
        }
      >;
      ocean_academy_blackouts: Table<
        OceanAcademyBlackoutRow,
        Pick<OceanAcademyBlackoutRow, "start_date" | "end_date" | "created_by"> & Partial<OceanAcademyBlackoutRow>
      >;
      request_views: Table<
        RequestViewRow,
        Pick<RequestViewRow, "reviewer_id" | "request_kind" | "request_id"> & Partial<RequestViewRow>
      >;
      messages: Table<
        MessageRow,
        Partial<MessageRow> & {
          sender_id: string;
          sender_name: string;
          body: string;
        }
      >;
      saved_shifts: Table<
        SavedShiftRow,
        Partial<SavedShiftRow> & {
          shift_id: string;
          user_id: string;
        }
      >;
      reschedules: Table<
        RescheduleRow,
        Partial<RescheduleRow> & {
          shift_id: string;
          requested_by: string;
          old_shift_date: string;
          old_start_time: string;
          old_end_time: string;
          new_shift_date: string;
          new_start_time: string;
          new_end_time: string;
        }
      >;
      cancelations: Table<
        CancelationRow,
        Partial<CancelationRow> & {
          shift_id: string;
          requested_by: string;
        }
      >;
      notifications: Table<
        NotificationRow,
        Partial<NotificationRow> & {
          title: string;
          body: string;
        }
      >;
      ad_slots: Table<
        AdSlotRow,
        Partial<AdSlotRow> & {
          title: string;
          body: string;
          cta_label: string;
          cta_href: string;
          program_name: string;
        }
      >;
      monthly_winners: Table<
        MonthlyWinnerRow,
        Partial<MonthlyWinnerRow> & {
          month: string;
          user_id: string;
          worker_name: string;
        }
      >;
      automated_message_templates: Table<
        AutomatedMessageTemplateRow,
        Partial<AutomatedMessageTemplateRow> & {
          name: string;
          event_type: AutomatedMessageEvent;
          subject: string;
          body_html: string;
        }
      >;
      automated_email_deliveries: Table<
        AutomatedEmailDeliveryRow,
        Partial<AutomatedEmailDeliveryRow> & {
          event_type: AutomatedMessageEvent;
          program_name: ProgramName;
          recipient_email: string;
          recipient_name: string;
          subject: string;
          body_html: string;
        }
      >;
    };
    Views: Record<string, never>;
    Functions: {
      current_reviewable_time_off_request_ids: {
        Args: Record<string, never>;
        Returns: string[];
      };
      current_reviewer_can_decide_time_off: {
        Args: { requester_id: string; target_program: string };
        Returns: boolean;
      };
      current_reviewer_can_decide_shift: {
        Args: { requester_id: string; target_program: string };
        Returns: boolean;
      };
      current_reviewer_can_decide_ocean_special: {
        Args: { requester_id: string };
        Returns: boolean;
      };
      ocean_academy_special_reviewers: {
        Args: { target_requester_id: string };
        Returns: { user_id: string; email: string; full_name: string; role: string }[];
      };
      ocean_academy_special_notification_recipients: {
        Args: { target_requester_id: string };
        Returns: { user_id: string; email: string; full_name: string; role: string }[];
      };
      request_review_recipients: {
        Args: { target_kind: string; target_program: string; target_requester_id: string };
        Returns: { user_id: string; email: string; full_name: string; role: string }[];
      };
      current_account_active: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      record_current_user_login: {
        Args: { login_at?: string };
        Returns: undefined;
      };
    };
    Enums: {
      app_role: AppRole;
      profile_status: ProfileStatus;
      shift_category: ShiftCategory;
      shift_status: ShiftStatus;
      request_status: RequestStatus;
      automated_message_event: AutomatedMessageEvent;
      automated_email_status: AutomatedEmailStatus;
      skill_name: SkillName;
    };
    CompositeTypes: Record<string, never>;
  };
};
