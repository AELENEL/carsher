// User types
export type UserStatus = 'pending' | 'verified' | 'blocked';
export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  phone: string;
  fullName: string;
  email?: string;
  status: UserStatus;
  balance: number;
  role: UserRole;
  createdAt: string;
}

// Verification types
export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export interface Verification {
  id: string;
  userId: string;
  status: VerificationStatus;
  passportFrontUrl?: string;
  passportBackUrl?: string;
  licenseFrontUrl?: string;
  licenseBackUrl?: string;
  adminNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

// Car types
export type CarStatus = 'available' | 'reserved' | 'active' | 'maintenance' | 'offline';

export interface Car {
  id: string;
  plateNumber: string;
  model: string;
  year: number;
  color: string;
  status: CarStatus;
  iotDeviceId: string;
  lastLat: number;
  lastLng: number;
  fuelLevel: number;
  pricePerMin: number;
  priceParkingMin: number;
}

// Trip types
export type TripStatus = 'reserved' | 'active' | 'parking' | 'completed' | 'cancelled';

export interface Trip {
  id: string;
  userId: string;
  carId: string;
  status: TripStatus;
  reservedAt: string;
  startedAt?: string;
  endedAt?: string;
  startLat?: number;
  startLng?: number;
  endLat?: number;
  endLng?: number;
  distanceKm?: number;
  totalCost?: number;
}

// Transaction types
export type TransactionType = 'topup' | 'trip_charge' | 'refund';
export type PaymentMethod = 'card' | 'mbank' | 'odengi' | 'elsom' | 'balance';
export type TransactionStatus = 'pending' | 'completed' | 'failed';

export interface Transaction {
  id: string;
  userId: string;
  tripId?: string;
  type: TransactionType;
  amount: number;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  externalTxId?: string;
  createdAt: string;
}

// GPS types
export interface GpsPosition {
  carId: string;
  lat: number;
  lng: number;
  speedKmh: number;
  recordedAt: string;
}

// API response wrapper
export interface ApiResponse<T> {
  data: T;
}

export interface ApiError {
  error: string;
  code: string;
}

// Error codes
export type ErrorCode =
  | 'INSUFFICIENT_BALANCE'
  | 'CAR_UNAVAILABLE'
  | 'VERIFICATION_REQUIRED'
  | 'IOT_COMMAND_FAILED'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR';
