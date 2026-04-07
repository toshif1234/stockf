import React, { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "./Sidebar";
import { API_BASE_URL } from "../utils/api";

function Export() {
  const storedUserData = localStorage.getItem("user_data");
  let userData = null;

  try {
    userData = storedUserData ? JSON.parse(storedUserData) : null;
  } catch (error) {
    console.error("Failed to parse user data", error);
  }

  const orgId = userData?.org_id ?? "";
  const role = userData?.role ?? "";
  const storedWarehouse = userData?.warehouse ?? "";

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [warehouseOptions, setWarehouseOptions] = useState([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState("");
  const [selectedHuType, setSelectedHuType] = useState("");
  const [selectedExportScope, setSelectedExportScope] = useState("");
  const [notification, setNotification] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!orgId) {
      setWarehouseOptions([]);
      return;
    }

    const controller = new AbortController();

    const loadWarehouses = async () => {
      if (role === "Admin") {
        try {
          const { data } = await axios.get(`${API_BASE_URL}/users/warehouse`, {
            params: { org_id: orgId },
            signal: controller.signal,
          });

          const uniqueWarehouses = data.filter(
            (item, index, self) =>
              index === self.findIndex((candidate) => candidate.warehouse === item.warehouse)
          );

          setWarehouseOptions(uniqueWarehouses);
        } catch (error) {
          if (!axios.isCancel(error)) {
            console.error(error);
          }
        }
      } else if (role === "Manager" && storedWarehouse) {
        setWarehouseOptions([{ warehouse: storedWarehouse }]);
        setSelectedWarehouse(storedWarehouse);
      } else {
        setWarehouseOptions([]);
      }
    };

    loadWarehouses();

    return () => controller.abort();
  }, [orgId, role, storedWarehouse]);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  const handleExport = async () => {
    if (!selectedWarehouse) {
      setNotification({ type: "warning", message: "Select a warehouse before exporting." });
      return;
    }

    if (!selectedHuType) {
      setNotification({ type: "warning", message: "Select an export HU type." });
      return;
    }

    if (!selectedExportScope) {
      setNotification({ type: "warning", message: "Select an export scope." });
      return;
    }

    const filename =
      selectedHuType === "hu" ? "EWM_stock_with_HU.csv" : "EWM_stock_without_HU.csv";

    try {
      setIsExporting(true);
      const response = await axios.get(`${API_BASE_URL}/finial/export/hu`, {
        params: {
          org_id: orgId,
          warehouse: selectedWarehouse,
          type: selectedHuType,
          export: selectedExportScope,
        },
        responseType: "blob",
      });

      const blob = response.data;
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      window.URL.revokeObjectURL(url);
      setNotification({ type: "success", message: "Export started. Check your downloads." });
    } catch (error) {
      console.error(error);
      setNotification({
        type: "error",
        message: "We couldn’t start the export. Please try again.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const toastStyles =
    notification?.type === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : notification?.type === "warning"
      ? "border-amber-200 bg-amber-50 text-amber-800"
      : "border-rose-200 bg-rose-50 text-rose-800";

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-100 via-slate-200/70 to-slate-100">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />
      <main
        className={`flex-1 transition-all duration-300 ${
          isSidebarCollapsed ? "ml-20" : "ml-60"
        }`}
      >
        <div className="mx-auto max-w-7xl space-y-8 px-6 py-10">
          {notification && (
            <div
              className={`fixed right-6 top-6 z-50 flex w-full max-w-sm items-start gap-3 rounded-2xl border ${toastStyles} p-4 shadow-2xl`}
              role="alert"
            >
              <div className="flex-1 text-sm font-medium">{notification.message}</div>
              <button
                type="button"
                onClick={() => setNotification(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-current/20 bg-white/80 text-current transition hover:bg-white"
                aria-label="Close notification"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none">
                  <path
                    d="M1 1l6 6m0 0l6 6M7 7l6-6M7 7l-6 6"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.6"
                  />
                </svg>
              </button>
            </div>
          )}

          <section className="rounded-3xl bg-white/95 p-6 shadow-xl ring-1 ring-slate-900/5">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="mt-2 text-3xl font-bold text-slate-900">Export Inventory Snapshot</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Generate a CSV directly from staging to share with downstream systems or auditing.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExport}
                disabled={isExporting}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-600 hover:to-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isExporting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/70 border-t-transparent" />
                    Exporting…
                  </>
                ) : (
                  <>
                    <img src="/import.svg" alt="Export" className="h-5 w-5 rotate-180" />
                    Start Export
                  </>
                )}
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
                Warehouse
                <select
                  name="warehouse"
                  value={selectedWarehouse}
                  onChange={(event) => setSelectedWarehouse(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">Select warehouse</option>
                  {warehouseOptions.map((item, index) => (
                    <option value={item.warehouse} key={`${item.warehouse}-${index}`}>
                      {item.warehouse}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
                Export HU Type
                <select
                  name="huType"
                  value={selectedHuType}
                  onChange={(event) => setSelectedHuType(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">Select export HU type</option>
                  <option value="hu">With HU</option>
                  <option value="nohu">Without HU</option>
                </select>
              </label>
              <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
                Export Scope
                <select
                  name="exportScope"
                  value={selectedExportScope}
                  onChange={(event) => setSelectedExportScope(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">Select export scope</option>
                  <option value="all">Export All</option>
                  <option value="latest">Export Delta</option>
                </select>
              </label>
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
              Tip
            </p>
            <p className="text-sm text-slate-500">
              Delta exports include entries approved since your last export and are perfect for daily
              integrations.
            </p>
          </section>

        </div>
      </main>
    </div>
  );
}

export default Export;
