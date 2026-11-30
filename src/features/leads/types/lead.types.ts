export type LeadSource = 'Phone' | 'WhatsApp' | 'WebsiteForm' | 'MetaAds' | 'ManualEntry' | 'Justdial' | 'Referrals';
export type LeadStatus = 'New' | 'Contacted' | 'FollowUp' | 'Qualified' | 'QuotationSent' | 'Booked' | 'Lost';

export interface LeadNote {
  id: string;
  note_text: string;
  created_at: string;
  createdBy?: {
    name: string;
  };
}

export interface Lead {
  id: string;
  phone: string;
  name?: string | null;
  source: LeadSource;
  status: LeadStatus;
  city_id?: string | null;
  service_id?: string | null;
  assigned_to?: string | null;
  lost_reason_id?: string | null;
  service_location?: string | null;
  follow_up_date?: string | null;
  created_at: string;
  assignedTo?: {
    id: string;
    name: string;
  } | null;
  city?: {
    id: string;
    name: string;
  } | null;
  service?: {
    id: string;
    name: string;
  } | null;
  notes?: LeadNote[];
  history?: any[];
}

export interface LeadsResponse {
  status: string;
  message: string;
  data: Lead[];
}

export interface LeadResponse {
  status: string;
  message: string;
  data: Lead;
}
