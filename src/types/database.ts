export type UserRole = "student" | "teacher" | "admin";
export type TeacherStatus = "unclaimed" | "pending" | "verified";
export type VerifType = "student_enrollment" | "teacher_identity";
export type VerifStatus = "pending" | "approved" | "rejected";

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  country: string | null;
  created_at: string;
  email?: string;
}

export interface Institution {
  id: string;
  name: string;
  country: string | null;
  city: string | null;
  created_by: string | null;
}

export interface Teacher {
  id: string;
  full_name: string;
  created_by: string | null;
  claimed_by: string | null;
  status: TeacherStatus;
  is_demo: boolean;
  created_at: string;
}

export interface TeacherAffiliation {
  id: string;
  teacher_id: string;
  institution_id: string;
  start_year: number | null;
  end_year: number | null;
  created_at: string;
}

export interface Course {
  id: string;
  teacher_id: string;
  institution_id: string;
  name: string;
  confirmed: boolean;
  code?: string | null;
  filiere_code?: string | null;
  credits?: number | null;
  semester?: number | null;
  ue_name?: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Filiere {
  code: string;
  label: string;
}

export interface VerificationRequest {
  id: string;
  user_id: string;
  type: VerifType;
  institution_id: string | null;
  teacher_id: string | null;
  file_path: string;
  status: VerifStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  teacher_id: string;
  course_id: string;
  author_id: string;
  rating: number;
  comment: string;
  created_at: string;
  updated_at: string | null;
}
