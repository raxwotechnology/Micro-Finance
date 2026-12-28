import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearCache } from "@/lib/dataCache";

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: "admin" | "employee" | "customer";
}

export function useAuth(requiredRole?: "admin" | "employee" | "customer") {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");

      if (!userStr || !token) {
        setIsAuthenticated(false);
        setUser(null);
        setLoading(false);
        router.push("/login");
        return;
      }

      try {
        const userData = JSON.parse(userStr) as User;
        setUser(userData);
        setIsAuthenticated(true);

        // Check role if required
        if (requiredRole && userData.role !== requiredRole) {
          router.push("/login");
        }
      } catch (e) {
        console.error("Error parsing user data:", e);
        setIsAuthenticated(false);
        setUser(null);
        router.push("/login");
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [router, requiredRole]);

  const logout = () => {
    clearCache();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    setUser(null);
    setIsAuthenticated(false);
    router.push("/login");
  };

  return { user, isAuthenticated, loading, logout };
}
