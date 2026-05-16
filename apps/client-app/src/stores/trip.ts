import { create } from 'zustand';
import type { Trip, Car } from '@carssharekg/shared-types';

interface TripState {
  activeTrip: Trip | null;
  activeCar: Car | null;
  setActiveTrip: (trip: Trip, car: Car) => void;
  clearActiveTrip: () => void;
}

export const useTripStore = create<TripState>()((set) => ({
  activeTrip: null,
  activeCar: null,
  setActiveTrip: (trip, car) => set({ activeTrip: trip, activeCar: car }),
  clearActiveTrip: () => set({ activeTrip: null, activeCar: null }),
}));
