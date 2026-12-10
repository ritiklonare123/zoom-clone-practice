import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/users/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("userName", data.user.name);
        navigate("/meeting");
      } else {
        alert(data.message || "Invalid credentials");
      }
    } catch (err) {
      alert("Server error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-page">
      {/* Left Animated Visual Showcase */}
      <div className="auth-visual-side">
        <div className="orb-blue"></div>
        <div className="orb-purple"></div>
        <div className="brand-logo">ZoomClone</div>
        <h1 className="visual-heading">
          Seamless video meetings, built for speed.
        </h1>
        <p className="visual-sub">
          Host crystal-clear HD video calls, share your screen in one click, and chat in real time with zero lag.
        </p>

        <div className="preview-glass-box">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontWeight: "700", fontSize: "0.95rem" }}>● Live Room Ready</span>
            <span style={{ color: "#22c55e", fontSize: "0.8rem", fontWeight: "600" }}>WebRTC Encrypted</span>
          </div>
          <div className="feature-pills">
            <span className="pill">1080p Video</span>
            <span className="pill">Screen Share</span>
            <span className="pill">Instant Chat</span>
            <span className="pill">Meeting History</span>
          </div>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="auth-form-side">
        <form className="auth-card" onSubmit={handleLogin}>
          <h2>Welcome Back</h2>
          <p>Sign in to access your meeting workspace</p>

          <label className="input-label">Email Address</label>
          <div className="input-wrapper">
            <input
              className="auth-input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <label className="input-label">Password</label>
          <div className="input-wrapper">
            <input
              className="auth-input"
              type={showPass ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="toggle-pass-btn"
              onClick={() => setShowPass(!showPass)}
            >
              {showPass ? "Hide" : "Show"}
            </button>
          </div>

          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <div className="auth-link">
            New to ZoomClone? <Link to="/register">Create an account</Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
