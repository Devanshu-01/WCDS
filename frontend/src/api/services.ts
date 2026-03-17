import api from './config'

export interface Service {
  serviceId: string
  name: string
  description: string
  hourlyRate: number
  category: string
  available: boolean
}

export const getServices = async (): Promise<Service[]> => {
  const res = await api.get('/services')
  return res.data
}

export const createService = async (service: Omit<Service, 'serviceId'>): Promise<Service> => {
  const res = await api.post('/services', service)
  return res.data
}

export const updateService = async (
  serviceId: string,
  updates: Partial<Service>
): Promise<Service> => {
  const res = await api.put(`/services/${serviceId}`, updates)
  return res.data
}