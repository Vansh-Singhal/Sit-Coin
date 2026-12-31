import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { loadSession, refresh } from "@/redux/authSlice";

// Checks for news every 8 seconds while the app is on screen, and at once when it comes back.
const useLiveUpdates = () => {
  const dispatch = useDispatch();
  useEffect(() => {
    const check = () => {
      if (document.hidden) return;
      dispatch(refresh()).catch((error) => {
        if (error.response?.status === 401) dispatch(loadSession()).catch(() => {});
      });
    };
    const timer = setInterval(check, 8000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [dispatch]);
};

export default useLiveUpdates;
