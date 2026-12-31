import { createSlice } from "@reduxjs/toolkit";
import api from "@/utils/api";

const empty = { transactions: [], requests: [], people: [], loaded: false };

const paymentSlice = createSlice({
  name: "payments",
  initialState: empty,
  reducers: {
    setPayments: (state, action) => ({ ...state, ...action.payload, loaded: true }),
    // Shows a new or changed payment right away, before the next refresh.
    putTransaction: (state, action) => {
      const i = state.transactions.findIndex((t) => t.id === action.payload.id);
      if (i < 0) state.transactions.unshift(action.payload);
      else state.transactions[i] = action.payload;
    },
    clearPayments: () => empty,
  },
});

export const { setPayments, putTransaction, clearPayments } = paymentSlice.actions;
export default paymentSlice.reducer;

export const refreshPayments = () => async (dispatch) => {
  const [transactions, requests, people] = await Promise.all([api.get("/transaction/get/all"), api.get("/request/get/all"), api.get("/user/people")]);
  dispatch(setPayments({ transactions: transactions.data.transactions, requests: requests.data.requests, people: people.data.people }));
  return transactions.data.changedAt;
};
