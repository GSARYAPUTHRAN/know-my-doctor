export type DoctorStatus = "invited" | "submitted" | "verified" | "rejected";

export interface Qualification {
  degree: string;
  specialty: string;
  institution: string;
  university: string;
  year: string;
}

export interface Practice {
  hospital: string;
  role: string;
  city: string;
  state: string;
  address: string;
  timings: string;
}

export interface Registration {
  council: string;
  number: string;
  year: string;
}

export interface DoctorProfile {
  title: string;
  fullName: string;
  gender: string;
  dob: string;
  showDob: boolean;
  photo: string;
  about: string;
  languages: string[];
  primarySpecialty: string;
  practisingSince: string;
  registration: Registration;
  additionalRegistrations: Registration[];
  qualifications: Qualification[];
  practices: Practice[];
  consultationFee: string;
  memberships: string[];
  awards: string[];
  clinicPhone: string;
  publicEmail: string;
  website: string;
  declaration: boolean;
}

export interface Doctor {
  id: string;
  code: string;
  inviteToken: string;
  invitedName: string;
  invitedContact: string;
  status: DoctorStatus;
  createdAt: string;
  submittedAt?: string;
  verifiedAt?: string;
  reviewNote?: string;
  profile?: DoctorProfile;
}

export const emptyProfile = (fullName = ""): DoctorProfile => ({
  title: "Dr.",
  fullName,
  gender: "",
  dob: "",
  showDob: false,
  photo: "",
  about: "",
  languages: [],
  primarySpecialty: "",
  practisingSince: "",
  registration: { council: "", number: "", year: "" },
  additionalRegistrations: [],
  qualifications: [{ degree: "MBBS", specialty: "", institution: "", university: "", year: "" }],
  practices: [{ hospital: "", role: "", city: "", state: "", address: "", timings: "" }],
  consultationFee: "",
  memberships: [],
  awards: [],
  clinicPhone: "",
  publicEmail: "",
  website: "",
  declaration: false,
});
