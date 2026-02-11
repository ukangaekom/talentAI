export type UserType = 'ORGANIZATION' | 'APPLICANT' | null;

export interface User {
  id: string;
  email: string;
  type: UserType;
  name: string;
}

export interface Organization extends User {
  type: 'ORGANIZATION';
  description: string;
  address: string;
  phone: string;
  website: string;
  industry: string;
}

export interface Applicant extends User {
  type: 'APPLICANT';
  firstName: string;
  lastName: string;
  gender: string;
  phone: string;
  address: string;
  qualification: string;
  dateOfBirth: string;
  age: number;
  desiredJob: string;
  
  nin: string; // National ID Number
  cvBase64?: string; // Storing base64 for demo purposes
  cvMimeType?: string;
  skills: string[];
}

export interface Job {
  id: string;
  orgId: string;
  orgName: string;
  title: string;
  location: string;
  requirements: string;
  minAge: number;
  maxAge: number;
  postedAt: number;
  applicants: string[]; // List of Applicant IDs
}

export interface JobApplication {
  id: string;
  jobId: string;
  applicantId: string;
  appliedAt: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  aiMatchScore?: number;
  aiAnalysis?: string;
}