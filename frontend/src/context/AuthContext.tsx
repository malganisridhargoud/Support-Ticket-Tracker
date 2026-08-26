import React, { createContext, useContext, useState, useEffect } from "react";
import { useClient } from "urql";
import { User, UserRole } from "../types";
import { GET_ME_QUERY, LOGIN_MUTATION, REGISTER_MUTATION } from "../graphql/queries";

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string, role: UserRole) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  switchTestAccount: (email: string, password: string) => Promise<void>;
  refetchUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [loading, setLoading] = useState<boolean>(true);
  const client = useClient();

  const refetchUser = async () => {
    const currentToken = localStorage.getItem("token");
    if (!currentToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const result = await client.query(GET_ME_QUERY, {}, { requestPolicy: "network-only" }).toPromise();
      if (result.data?.me) {
        setUser(result.data.me);
      } else {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
      }
    } catch {
      localStorage.removeItem("token");
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetchUser();
  }, [token]);

  const login = async (email: string, password: string) => {
    try {
      const result = await client.mutation(LOGIN_MUTATION, { email, password }).toPromise();
      if (result.error) {
        return { success: false, error: result.error.message.replace(/\[GraphQL\]\s*/, "") };
      }
      if (result.data?.login) {
        const { token: newToken, user: newUser } = result.data.login;
        localStorage.setItem("token", newToken);
        setToken(newToken);
        setUser(newUser);
        return { success: true };
      }
      return { success: false, error: "Invalid credentials" };
    } catch (err: any) {
      return { success: false, error: err.message || "An unexpected error occurred" };
    }
  };

  const register = async (name: string, email: string, password: string, role: UserRole) => {
    try {
      const result = await client.mutation(REGISTER_MUTATION, { name, email, password, role }).toPromise();
      if (result.error) {
        return { success: false, error: result.error.message.replace(/\[GraphQL\]\s*/, "") };
      }
      if (result.data?.register) {
        const { token: newToken, user: newUser } = result.data.register;
        localStorage.setItem("token", newToken);
        setToken(newToken);
        setUser(newUser);
        return { success: true };
      }
      return { success: false, error: "Registration failed" };
    } catch (err: any) {
      return { success: false, error: err.message || "An unexpected error occurred" };
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  const switchTestAccount = async (email: string, password: string) => {
    setLoading(true);
    await login(email, password);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        switchTestAccount,
        refetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
