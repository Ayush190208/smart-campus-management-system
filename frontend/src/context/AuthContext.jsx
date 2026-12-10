import { useState } from "react";
import { AuthContext } from "./authContext";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedUser = sessionStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [token, setToken] = useState(() => {
    return sessionStorage.getItem("access_token");
  });

  const login = (loginResponse) => {
    setUser(loginResponse.user);
    setToken(loginResponse.access_token);

    sessionStorage.setItem(
      "user",
      JSON.stringify(loginResponse.user)
    );

    sessionStorage.setItem(
      "access_token",
      loginResponse.access_token
    );
  };

  const logout = () => {
    setUser(null);
    setToken(null);

    sessionStorage.removeItem("user");
    sessionStorage.removeItem("access_token");
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}