export type AuthState = {
  status: "idle" | "ok" | "error";
  message: string;
};

export const initialAuthState: AuthState = {
  status: "idle",
  message: "",
};
