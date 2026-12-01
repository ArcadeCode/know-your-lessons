export type Auth = {
    token: string // Bcrypt hash
    created_at: number
    expires_at: number
}

export type SignupResponse = {
    email: string
    name: string
}
