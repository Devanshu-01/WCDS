import api from './config'

export interface Feedback {
  feedbackId: string
  userId: string
  serviceId: string
  serviceName: string
  comment: string
  rating: number
  sentiment: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL' | 'MIXED'
  createdAt: string
}

export const submitFeedback = async (data: {
  serviceId: string
  comment: string
  rating: number
}): Promise<Feedback> => {
  const res = await api.post('/feedback', data)
  return res.data
}

export const getAllFeedback = async (): Promise<Feedback[]> => {
  const res = await api.get('/feedback')
  return res.data
}