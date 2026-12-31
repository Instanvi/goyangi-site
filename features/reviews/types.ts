export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  /** First name and initial. Null when the passenger has no name on their account. */
  author: string | null;
  origin: string;
  destination: string;
  departureAt: string;
  reply: string | null;
  repliedAt: string | null;
  organization: { id: string; name: string; slug: string | null; logo: string | null };
}

export interface MyReview extends Review {
  tripId: string;
  reference: string | null;
  hidden: boolean;
}

/** A finished trip without a review. */
export interface ReviewableTrip {
  tripId: string;
  organizationId: string;
  organizationName: string;
  organizationLogo: string | null;
  bookingId: string;
  reference: string;
  departureAt: string;
  origin: string;
  destination: string;
}
