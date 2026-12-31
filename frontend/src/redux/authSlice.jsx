import { createSlice } from "@reduxjs/toolkit";
import api from "@/utils/api";
import { refreshPayments, clearPayments } from "./paymentSlice";

const authSlice = createSlice({
  name: "auth",
  // status: loading, out, user or team
  initialState: { status: "loading", user: null },
  reducers: {
    setSession: (state, action) => {
      state.status = action.payload.role === "admin" ? "team" : (action.payload.role ?? "out");
      if (state.status !== "user") state.user = null;
    },
    setUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
  },
});

export const { setSession, setUser } = authSlice.actions;
export default authSlice.reducer;

// Reads who is signed in and loads their data. Used on start and after signing in.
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

const loadAccount = () => async (dispatch, getState) => {
  const before = getState().auth.user?.changedAt;
  const { data } = await api.get("/user/me");
  // changedAt describes the payments on screen, so it only moves when those are loaded.
  const { changedAt, ...user } = data.user;
  dispatch(setUser(user));
  return changedAt !== before;
};

const loadPayments = () => async (dispatch) => dispatch(setUser({ changedAt: await dispatch(refreshPayments()) }));

// Fetches the account, and everything else if something has changed since last time. With force, both load together.
export const refresh = (force = false) => async (dispatch) => {
  if (force) await Promise.all([dispatch(loadAccount()), dispatch(loadPayments())]);
  else if (await dispatch(loadAccount())) await dispatch(loadPayments());
};

export const signOut = () => async (dispatch) => {
  await api.post("/user/logout");
  dispatch(setSession({ role: null }));
  dispatch(clearPayments());
};
