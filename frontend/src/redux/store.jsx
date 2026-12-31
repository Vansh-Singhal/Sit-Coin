import { configureStore } from "@reduxjs/toolkit";
import { persistReducer, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from "redux-persist";
import storage from "redux-persist/lib/storage";
import authSlice from "./authSlice.jsx";
import paymentSlice from "./paymentSlice.jsx";
import uiSlice from "./uiSlice.jsx";

// Only display choices are kept in the browser. Account data always comes from the server.
const ui = persistReducer({ key: "payfikar-ui", version: 1, storage, whitelist: ["dark", "hideBalance"] }, uiSlice);

const store = configureStore({
  reducer: { auth: authSlice, payments: paymentSlice, ui },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] } }),
});

export default store;
