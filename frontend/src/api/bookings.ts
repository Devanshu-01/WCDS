import api from './config'

export interface Booking {
  bookingId: string
  userId: string
  serviceId: string
  serviceName: string
  scheduledDate: string
  scheduledTime: string
  status: 'pending' | 'confirmed' | 'cancelled'
  referenceCode: string
}

export const createBooking = async (data: {
  serviceId: string
  scheduledDate: string
  scheduledTime: string
}): Promise<Booking> => {
  const res = await api.post('/bookings', data)
  return res.data
}

export const getMyBookings = async (): Promise<Booking[]> => {
  const res = await api.get('/bookings/me')
  return res.data
}

export const getAllBookings = async (): Promise<Booking[]> => {
  const res = await api.get('/bookings')
  return res.data
}