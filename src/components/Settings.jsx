import React, { useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "./Sidebar";

function Settings() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const storedUserData = localStorage.getItem("user_data");
  const userData = storedUserData ? JSON.parse(storedUserData) : {};
  const org_id = userData.org_id;
  const user_id = userData.user_id;
  const email = userData.email;
 

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-100 via-slate-200/70 to-slate-100">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      <div
        className={`flex-1 transition-all duration-300 ${
          isSidebarCollapsed ? "ml-20" : "ml-60"
        } p-4`}
      >
        <div className="mx-auto max-w-7xl space-y-8 px-6 py-10">
          <section className="rounded-3xl bg-white/95 p-6 shadow-xl ring-1 ring-slate-900/5">
            <div className="flex flex-col gap-2">
              <h1 className="text-3xl font-bold text-slate-900">Account Settings</h1>
              <p className="text-sm text-slate-500">
                View your organization details and update your password when needed.
              </p>
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-3xl bg-white/95 p-6 shadow-lg ring-1 ring-slate-900/5 lg:col-span-2">
              <h2 className="text-lg font-semibold text-slate-900">Profile summary</h2>
              <p className="mt-1 text-sm text-slate-500">
                These details come from your account registration.
              </p>
              <dl className="mt-6 divide-y divide-slate-100 text-sm">
                <div className="grid grid-cols-3 gap-4 py-4">
                  <dt className="text-slate-500">Organization ID</dt>
                  <dd className="col-span-2 font-semibold text-slate-900">{org_id || "—"}</dd>
                </div>
                <div className="grid grid-cols-3 gap-4 py-4">
                  <dt className="text-slate-500">Username</dt>
                  <dd className="col-span-2 font-semibold text-slate-900">{user_id || "—"}</dd>
                </div>
                <div className="grid grid-cols-3 gap-4 py-4">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="col-span-2 font-semibold text-slate-900">{email || "—"}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-3xl bg-white/95 p-6 shadow-lg ring-1 ring-slate-900/5">
              <h3 className="text-lg font-semibold text-slate-900">Security</h3>
              <p className="mt-1 text-sm text-slate-500">
                Update your password regularly to keep your account secure.
              </p>
              <Link
                to="/resetpassword"
                className="mt-4 inline-flex w-full items-center justify-center rounded-full border border-transparent bg-gradient-to-r from-emerald-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-600 hover:to-emerald-500"
              >
                Reset Password
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Settings;
