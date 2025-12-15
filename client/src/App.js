// client/src/App.js
import { useEffect, useState } from "react";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ChatRoom from "./pages/ChatRoom";
import socket from "./socket";

export default function App() {
  const [page, setPage] = useState(
    sessionStorage.getItem("user") ? "dashboard" : "login"
  );
  const [groupId, setGroupId] = useState(null);
  const [groupName, setGroupName] = useState("");

  // connect socket once
  useEffect(() => {
    socket.connect();
    return () => socket.disconnect();
  }, []);

  const handleLogout = () => {
    sessionStorage.clear();
    setPage("login");
  };

  return (
    <>
      {page === "register" && (
        <Register
          onDone={() => setPage("login")}
          goLogin={() => setPage("login")}
        />
      )}

      {page === "login" && (
        <Login
          onLogin={() => setPage("dashboard")}
          goRegister={() => setPage("register")}
        />
      )}

      {page === "dashboard" && (
        <Dashboard
          onOpenChat={(id, name) => {
            setGroupId(id);
            setGroupName(name);
            setPage("chat");
          }}
          onLogout={handleLogout}
        />
      )}

      {page === "chat" && (
        <ChatRoom
          groupId={groupId}
          groupName={groupName}
          onBack={() => setPage("dashboard")}
          onLogout={handleLogout}
        />
      )}
    </>
  );
}
