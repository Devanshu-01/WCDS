import {
    CognitoUserPool,
    CognitoUser,
    AuthenticationDetails,
    CognitoUserAttribute,
  } from 'amazon-cognito-identity-js'
  import api from './config'
  
  // ── Cognito pool setup ────────────────────────────────────
  const poolData = {
    UserPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID as string,
    ClientId: import.meta.env.VITE_COGNITO_CLIENT_ID as string,
  }
  const userPool = new CognitoUserPool(poolData)
  
  // ── Register a new user via Cognito ──────────────────────
  export function registerUser(
    username: string,
    password: string,
    email: string,
    role: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const attributeList = [
        new CognitoUserAttribute({ Name: 'email', Value: email }),
        new CognitoUserAttribute({ Name: 'custom:role', Value: role }),
      ]
      userPool.signUp(username, password, attributeList, [], (err) => {
        if (err) return reject(err)
        resolve()
      })
    })
  }
  
  // ── Factor 1: Cognito username + password ────────────────
  export function loginFactor1(
    username: string,
    password: string
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const authDetails = new AuthenticationDetails({ Username: username, Password: password })
      const cognitoUser = new CognitoUser({ Username: username, Pool: userPool })
  
      cognitoUser.authenticateUser(authDetails, {
        onSuccess: (result) => {
          const token = result.getIdToken().getJwtToken()
          resolve(token)
        },
        onFailure: (err) => reject(err),
      })
    })
  }
  
  // ── Factor 2: Fetch security question for user ───────────
  export async function getSecurityQuestion(username: string): Promise<string> {
    const res = await api.get(`/auth/question?username=${username}`)
    return res.data.question
  }
  
  // ── Factor 2: Verify security question answer ────────────
  export async function verifySecurityAnswer(
    username: string,
    answer: string
  ): Promise<boolean> {
    const res = await api.post('/auth/question/verify', { username, answer })
    return res.data.success
  }
  
  // ── Factor 3: Get Caesar cipher challenge ────────────────
  export async function getCaesarChallenge(
    username: string
  ): Promise<{ encoded: string; shift: number }> {
    const res = await api.get(`/auth/cipher?username=${username}`)
    return res.data
  }
  
  // ── Factor 3: Verify decoded answer ─────────────────────
  export async function verifyCaesarAnswer(
    username: string,
    answer: string
  ): Promise<{ success: boolean; role: string }> {
    const res = await api.post('/auth/cipher/verify', { username, answer })
    return res.data
  }