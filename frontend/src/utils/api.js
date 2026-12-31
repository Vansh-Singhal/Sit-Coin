import axios from "axios";
import { API_BASE } from "./constant.jsx";

const api = axios.create({ baseURL: API_BASE, withCredentials: true });

export const errorText = (error) =>
  error.response?.data?.message ??
  (error.request ? "We can't reach the server. Check your connection" : "Something went wrong. Please try again");

export default api;
