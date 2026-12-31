import { createSlice } from "@reduxjs/toolkit";

const uiSlice = createSlice({
  name: "ui",
  // dark is null until someone chooses, and follows the device until then.
  initialState: { dark: null, hideBalance: false, flips: 0 },
  reducers: {
    setDark: (state, action) => { state.dark = action.payload; },
    setHideBalance: (state, action) => { state.hideBalance = action.payload; },
    flipCoin: (state) => { state.flips += 1; },
  },
});

export const { setDark, setHideBalance, flipCoin } = uiSlice.actions;
export default uiSlice.reducer;
