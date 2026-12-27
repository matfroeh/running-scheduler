import { request } from "./http";

export const signUp = (formData) =>
  request("/auth/signup", { method: "POST", body: formData });

export const login = (formData) =>
  request("/auth/login", { method: "POST", body: formData });

export const logout = () => request("/auth/logout");

// Returns the logged in user or throws
export const checkAuth = () => request("/auth/me");

export const changePassword = (formData) =>
  request("/auth/me", { method: "PUT", body: formData });

// changes: { userName, email, profileImageId }, all optional
export const updateUser = (changes) =>
  request("/auth/me", { method: "PATCH", body: changes });

export const deleteUser = () => request("/auth/me", { method: "DELETE" });
