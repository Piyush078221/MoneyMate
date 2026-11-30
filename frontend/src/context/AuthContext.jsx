import { createContext, useContext, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [token, setToken] = useState(
        () => sessionStorage.getItem('token') || null
    )

    const [user, setUser] = useState(() => {
        try {
            const savedUser = sessionStorage.getItem('user')
            return savedUser ? JSON.parse(savedUser) : null
        } catch (error) {
            return null
        }
    })

    // Save authentication details after successful login/register
    const saveAuth = (data) => {
        sessionStorage.setItem('token', data.token)
        sessionStorage.setItem('user', JSON.stringify(data.user))

        setToken(data.token)
        setUser(data.user)
    }

    // Register a new user
    const register = async (name, email, password) => {
        const response = await api.post('/auth/register', {
            name,
            email,
            password
        })

        saveAuth(response.data)
        return response.data
    }

    // Login an existing user
    const login = async (email, password) => {
        const response = await api.post('auth/login', {
            email,
            password,
        })

        saveAuth(response.data)
        return response.data
    }

    // Logout the current user
    const logout = () => {
        sessionStorage.removeItem('token')
        sessionStorage.removeItem('user')

        setToken(null)
        setUser(null)
    }

    // Updated looged-in user information
    const updateUser = (updatedUser) => {
        const newUser = {
            ...user,
            ...updatedUser
        }

        sessionStorage.setItem('user', JSON.stringify(newUser))
        setUser(newUser)
    }

    const value = {
        token,
        user,
        isAuthenticated: Boolean(token),
        login,
        register,
        logout,
        updateUser
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}

// Custom hook to access information
export function useAuth() {
    const context = useContext(AuthContext)

    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider')
    }

    return context
}