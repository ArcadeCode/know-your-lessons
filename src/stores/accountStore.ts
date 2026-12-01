import { ref, computed } from 'vue'
import type { Ref } from 'vue'
import { defineStore } from 'pinia'
import type { Auth, SignupResponse } from '@/ts/types/auth'
import axiosErrorHandler from '@/ts/errorHandler'

import axios from 'axios'
import type { AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios'

const API_URL = import.meta.env.API_URL
const TOKEN_REFRESH_RATE = 3600 * 24 * 7 // Each week, TODO: When switching to JIT token need to change this rate.

// This Pinia store contain all account and sign informations utilities.
const useAccountStore = defineStore('accountStore', () => {
    const email: Ref<string | undefined, string | undefined> = ref(undefined)
    const name: Ref<string | undefined, string | undefined> = ref(undefined)
    const auth: Ref<Auth | undefined, Auth | undefined> = ref(undefined)

    // Signal defining if the user is register, if not the ConnexionPopup will pop.
    const is_registered: Ref<boolean, boolean> = ref(false)

    // Signal defining if the user is currently connected to the API.
    // TODO: For now, KYL work only online, if is_connected false, the app will
    // refuse to do any remove, edit and will wait for a connexion.
    const is_connected: Ref<boolean, boolean> = ref(true) // For debug purpose, in a future switching to false by default.

    // Create an account, and get a token
    async function create_account(password: string): Promise<SignupResponse> {
        const response = await axios
            .post<SignupResponse>(`$(API_URL)/api/v1/connexion/signup`, { email, password, name })
            .catch(function (e: AxiosError) {
                axiosErrorHandler(e)
            })

        const result_signup: SignupResponse = {
            email: response.data.email,
            name: response.data.name,
        }

        email.value = result_signup.email
        name.value = result_signup.name

        return result_signup
    }

    // Send a request to KYL api at '/api/v1/token/create' to create a new token.
    async function request_token(password: string): Promise<Auth> {
        const response = await axios
            .post<Auth>(`${API_URL}/api/v1/token/create`, {
                email,
                password,
            })
            .catch(function (e: AxiosError) {
                axiosErrorHandler(e)
            })

        const result_token: Auth = {
            token: response.data.token,
            created_at: response.data.created_at,
            expires_at: response.data.expires_at,
        }

        auth.value = result_token // Refreshing the token

        return result_token // Returning the token
    }

    // Send a request to KYL api at '/api/v1/token/create' to request a new token from the old one.
    async function update_token(): Promise<Auth> {
        //
    }

    function is_token_expired() {
        if (auth.value != undefined) {
            if (auth.value.expires_at) {
                //
            }
        } else {
            console.error('Auth content undefined')
        }
    }

    // Delete any Account related data.
    function disconnect() {
        email.value = undefined
        name.value = undefined
        auth.value = undefined
        is_registered.value = false

        console.log('AccountStore reset, account disconnected')
    }

    return {
        email,
        name,
        auth,
        is_registered,
        is_connected,
        create_account,
        request_token,
        is_token_expired,
        disconnect,
    }
})

export default useAccountStore
