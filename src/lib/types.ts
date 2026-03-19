export type UserRole = "admin" | "organizer" | "member";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Post {
  id: string;
  author_id: string;
  type: "announcement" | "question";
  title: string;
  content: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  author?: Profile;
  comments?: Comment[];
  reactions?: Reaction[];
}

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author?: Profile;
}

export interface Reaction {
  id: string;
  post_id: string;
  author_id: string;
  type: "like";
  created_at: string;
}

export interface Survey {
  id: string;
  author_id: string;
  title: string;
  description: string | null;
  status: "open" | "closed";
  created_at: string;
  author?: Profile;
  questions?: SurveyQuestion[];
}

export interface SurveyQuestion {
  id: string;
  survey_id: string;
  type: "date_poll" | "multiple_choice" | "yes_no" | "free_text";
  label: string;
  options: string[];
  order_index: number;
}

export interface SurveyResponse {
  id: string;
  question_id: string;
  user_id: string;
  answer: string;
}

export interface Event {
  id: string;
  author_id: string;
  title: string;
  description: string | null;
  location: string | null;
  start_date: string;
  end_date: string;
  carpooling_enabled: boolean;
  created_at: string;
  author?: Profile;
  nights?: EventNight[];
  meals?: EventMeal[];
  registrations?: EventRegistration[];
}

export interface EventNight {
  id: string;
  event_id: string;
  label: string;
  date: string;
}

export interface EventMeal {
  id: string;
  event_id: string;
  label: string;
  date: string;
  meal_type: "breakfast" | "lunch" | "dinner" | "brunch" | "snack";
}

export interface EventRegistration {
  id: string;
  event_id: string;
  user_id: string;
  night_ids: string[];
  meal_ids: string[];
  created_at: string;
  user?: Profile;
}

export interface CarpoolDriver {
  id: string;
  event_id: string;
  user_id: string;
  seats_available: number;
  user?: Profile;
}

export interface CarpoolPassenger {
  id: string;
  event_id: string;
  user_id: string;
  user?: Profile;
}

export interface CarpoolAssignment {
  id: string;
  event_id: string;
  driver_id: string;
  passenger_id: string;
  driver?: Profile;
  passenger?: Profile;
}
