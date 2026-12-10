import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/users/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        alert("Account created! Please sign in.");
        navigate("/login");
      } else {
        alert(data.message || "Registration failed");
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
          Start collaborating in seconds.
        </h1>
        <p className="visual-sub">
          Create your free account to launch instant rooms, track your meeting history, and connect with anyone.
        </p>

        <div className="preview-glass-box">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontWeight: "700", fontSize: "0.95rem" }}>● Instant Room Generator</span>
            <span style={{ color: "#38bdf8", fontSize: "0.8rem", fontWeight: "600" }}>Free Forever</span>
          </div>
          <div className="feature-pills">
            <span className="pill">No Time Limits</span>
            <span className="pill">Secure Auth</span>
            <span className="pill">Peer-to-Peer</span>
          </div>
        </div>
      </div>

      {/* Right Register Form */}
      <div className="auth-form-side">
        <form className="auth-card" onSubmit={handleRegister}>
          <h2>Create Account</h2>
          <p>Join ZoomClone and host your first meeting</p>

          <label className="input-label">Full Name</label>
          <div className="input-wrapper">
            <input
              className="auth-input"
              type="text"
              placeholder="e.g. Ritik Lonare"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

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
              placeholder="Create a strong password"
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
            {loading ? "Creating Account..." : "Create Account"}
          </button>

          <div className="auth-link">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;
