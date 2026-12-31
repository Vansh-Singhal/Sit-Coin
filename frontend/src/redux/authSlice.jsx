import { createSlice } from "@reduxjs/toolkit";
import api from "@/utils/api";
import { refreshPayments, clearPayments } from "./paymentSlice";

const authSlice = createSlice({
  name: "auth",
  // status: loading, out, user or team
  initialState: { status: "loading", user: null, demo: false },
  reducers: {
    setSession: (state, action) => {
      state.status = action.payload.role === "admin" ? "team" : (action.payload.role ?? "out");
      state.demo = Boolean(action.payload.demo);
      if (state.status !== "user") state.user = null;
    },
    setUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
  },
});

export const { setSession, setUser } = authSlice.actions;
export default authSlice.reducer;

// Reads who is signed in and loads their data. Used on start and after signing in, out or switching.
export const loadSession = () => async (dispatch) => {
  dispatch(clearPayments());
  const { data } = await api.get("/user/session");
  if (data.role === "user") {
    try {
      await dispatch(refresh(true));
    } catch (error) {
      if (error.response?.status !== 401) throw error;
      data.role = null;
    }
  }
  dispatch(setSession(data));
};

// Fetches the account, then everything else only if something has changed since last time.
export const refresh = (force = false) => async (dispatch, getState) => {
  const before = getState().auth.user?.changedAt;
  const { data } = await api.get("/user/me");
  dispatch(setUser(data.user));
  if (force || data.user.changedAt !== before) await dispatch(refreshPayments());
};

export const signOut = () => async (dispatch) => {
  await api.post("/user/logout");
  dispatch(setSession({ role: null }));
  dispatch(clearPayments());
};
