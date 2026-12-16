export type BusinessLocation = {
  id: string;
  name: string | null;
  address: string | null;
  area: string | null;
  emirate: string | null;
  latitude: number | null;
  longitude: number | null;
  opening_hours: Record<string, unknown> | null;
};

export type BusinessCheckinCode = {
  id: string;
  secure_token: string;
  is_active: boolean;
};

export type Business = {
  id: string;
  owner_id: string;
  name: string;
  category: string | null;
  short_description: string | null;
  description: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  status: "active" | "suspended";
  is_listed: boolean;
  business_locations: BusinessLocation[];
  business_checkin_codes: BusinessCheckinCode[];
};

export type BusinessCheckin = {
  id: string;
  business_id: string;
  visitor_id: string;
  points_awarded: number;
  status: string;
  created_at: string;
};

export type BusinessRedemption = {
  id: string;
  business_id: string;
  reward_id: string;
  reward_name: string;
  visitor_id: string;
  points_spent: number;
  status: string;
  redeemed_at: string;
  completed_at: string | null;
};

export type BusinessOutletContext = {
  biz: Business;
  reload: () => Promise<void>;
};
