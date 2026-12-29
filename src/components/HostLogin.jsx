// === [LOGIN BLOCK 1: PASSWORD-ONLY HOST LOGIN] START ===
import React, { useState } from "react";
import { authenticateByPassword } from "../utils/accounts";

export default function HostLogin({ onLoginSuccess }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const account = authenticateByPassword(password);
    if (!account) {
      setError("Wrong password. Try again.");
      return;
    }
    setError("");
    onLoginSuccess(account);
  };

  return (
    <main className="login-shell">
      <section className="card login-card">
        <h1 className="login-title">Host Login</h1>
        <p className="hint login-sub">
          Enter your password to open your outings gallery.
        </p>

        <form
          className="login-form"
          action="/host"
          method="post"
          onSubmit={handleSubmit}
        >
          {/* Visually hidden username field so Firefox Save Password recognizes the login */}
          <input
            type="text"
            name="username"
            autoComplete="username"
            value="outing-host"
            readOnly
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
          />

          <div className="field">
            <label htmlFor="host-password">Password</label>
            <input
              id="host-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter host password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
              autoFocus
              required
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="btn btn-primary btn-full">
            Unlock Host Mode
          </button>
        </form>
      </section>
    </main>
  );
}
// === [LOGIN BLOCK 1: PASSWORD-ONLY HOST LOGIN] END ===
