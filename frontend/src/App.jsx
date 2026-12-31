import { useCallback, useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { useDispatch } from "react-redux";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { ProtectedTeamRoute, ProtectedUserRoute } from "./components/protectedRoutes/ProtectedRoute";
import Layout from "./components/shared/Layout";
import { Button } from "./components/ui/button";
import { useDark } from "./hooks/useDark";
import { useWide } from "./hooks/useWide";
import Ask from "./pages/Ask";
import History from "./pages/History";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Payment from "./pages/Payment";
import Send from "./pages/Send";
import SignIn from "./pages/SignIn";
import People from "./pages/Team/People";
import Refunds from "./pages/Team/Refunds";
import Requests from "./pages/Team/Requests";
import Undo from "./pages/Undo";
import Welcome from "./pages/Welcome";
import You from "./pages/You";
import { loadSession } from "./redux/authSlice";

const AppRouter = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Welcome /> },
      { path: "/login", element: <SignIn key="account" kind="login" /> },
      { path: "/signup", element: <SignIn key="account" kind="signup" /> },
      { path: "/team/login", element: <SignIn key="team" kind="team" /> },
      {
        element: <ProtectedUserRoute />,
        children: [
          { path: "/home", element: <Home /> },
          { path: "/send", element: <Send /> },
          { path: "/ask", element: <Ask /> },
          { path: "/payments/:id", element: <Payment /> },
          { path: "/history", element: <History /> },
          { path: "/undo", element: <Undo /> },
          { path: "/you", element: <You /> },
        ],
      },
      {
        element: <ProtectedTeamRoute />,
        children: [
          { path: "/team", element: <Requests /> },
          { path: "/team/requests/:id", element: <Requests /> },
          { path: "/team/people", element: <People /> },
          { path: "/team/refunds", element: <Refunds /> },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function App() {
  const dispatch = useDispatch();
  const dark = useDark();
  const wide = useWide();
  const [failed, setFailed] = useState(false);

  const start = useCallback(() => {
    setFailed(false);
    dispatch(loadSession()).catch(() => setFailed(true));
  }, [dispatch]);
  useEffect(start, [start]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.querySelector('meta[name="theme-color"]').content = dark ? "#12688c" : "#86d0fb";
  }, [dark]);

  return (
    <MotionConfig reducedMotion="user">
      {failed ? (
        <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center"><h1 className="text-2xl">We can&apos;t reach Payfikar</h1><p className="text-mut">Check your connection and try again.</p><Button onClick={start}>Try again</Button></main>
      ) : <RouterProvider router={AppRouter} />}
      <ToastContainer position={wide ? "bottom-center" : "top-center"} toastClassName="pay-toast" hideProgressBar closeButton={false} autoClose={2800} limit={2} />
    </MotionConfig>
  );
}
