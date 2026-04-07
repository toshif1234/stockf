import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import Sidebar from "./Sidebar";
import { API_BASE_URL } from "../utils/api";

const StatCard = ({ title, value, subtitle, accent = "from-emerald-500 via-emerald-400 to-emerald-500" }) => (
  <div className="relative overflow-hidden rounded-2xl bg-white/95 shadow-lg ring-1 ring-slate-900/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
    <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`}></div>
    <div className="space-y-3 p-6">
      <p className="text-sm font-semibold text-slate-500">{title}</p>
      <p className="text-4xl font-semibold text-slate-900">{value}</p>
      {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
    </div>
  </div>
);

const CircularProgressCard = ({
  title,
  percent = 0,
  stats = [],
  color = "#10b981",
}) => {
  const safePercent = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;

  return (
    <div className="rounded-2xl bg-white/95 p-6 shadow-lg ring-1 ring-slate-900/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
      <p className="text-sm font-semibold text-slate-500">{title}</p>
      <div className="mt-6 flex items-center gap-6">
        <div className="relative h-28 w-28">
          <div
            className="absolute inset-0 rounded-full"
            style={{ background: `conic-gradient(${color} ${safePercent * 3.6}deg, #e2e8f0 0deg)` }}
          ></div>
          <div className="absolute inset-3 flex items-center justify-center rounded-full bg-white">
            <span className="text-2xl font-semibold text-slate-900">{Math.round(safePercent)}%</span>
          </div>
        </div>
        <div className="flex-1 space-y-2">
          {stats.map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between text-sm">
              <span className="text-slate-500">{label}</span>
              <span className="font-semibold text-slate-900">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

function Dashbord() {
  const [warehouse, setWarehouse] = useState("a");
  const [selectedDate, setSelectedDate] = useState("");
  const [response, setResponse] = useState({});
  const [totalUniqueStaging, setTotalUniqueStaging] = useState(0);
  const [totalApproved, setTotalApproved] = useState(0);
  const [approvedPercent, setApprovedPercent] = useState(0);
  const [exportedWithHU, setExportedWithHU] = useState(0);
  const [exportedWithoutHU, setExportedWithoutHU] = useState(0);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [warehouses, setWarehouses] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const storedUserData = localStorage.getItem("user_data");
  let userData = null;
  try {
    userData = storedUserData ? JSON.parse(storedUserData) : null;
    // console.log("Parsed user data:", userData);
  } catch (error) {
    console.error("Failed to parse user data", error);
  }

  const orgId = userData?.org_id ?? "";
  const role = userData?.role ?? "";
  const storedWarehouse = userData?.warehouse ?? "";
  // console.log("Organization ID:", storedWarehouse);
  const numberFormatter = useMemo(() => new Intl.NumberFormat("en-US"), []);

  const clearAnalytics = () => {
    setResponse({});
    setTotalUniqueStaging(0);
    setTotalApproved(0);
    setApprovedPercent(0);
    setExportedWithHU(0);
    setExportedWithoutHU(0);
  };

  useEffect(() => {
    if (!orgId) {
      clearAnalytics();
      return;
    }

    const controller = new AbortController();

    const loadReferenceData = async () => {
      try {
        if (role === "Admin") {
          const warehouseResponse = await axios.get(
            `${API_BASE_URL}/users/warehouse`,
            {
              params: { org_id: orgId },
              signal: controller.signal,
            }
          );

          console.log("Warehouse Response:", warehouseResponse);
          console.log("Warehouse Data:", warehouseResponse.data);

          // Validate that data is an array
          if (Array.isArray(warehouseResponse.data)) {
            const uniqueWarehouses = warehouseResponse.data.filter(
              (item, index, self) => index === self.findIndex((t) => t.warehouse === item.warehouse)
            );

            console.log("Unique Warehouses:", uniqueWarehouses);
            setWarehouses(uniqueWarehouses);
          } else {
            console.error("Warehouse data is not an array:", warehouseResponse.data);
            setWarehouses([]);
          }
        } else if (role === "Manager" && storedWarehouse) {
          console.log("Setting manager warehouse:", storedWarehouse);
          setWarehouses([{ warehouse: storedWarehouse }]);
          setWarehouse(storedWarehouse);
        }
      } catch (error) {
        if (!axios.isCancel(error)) {
          console.error("Error loading warehouses:", error);
          console.error("Error details:", error.response?.data || error.message);
          setWarehouses([]);
        }
      }
    };

    loadReferenceData();

    return () => controller.abort();
  }, [orgId, role, storedWarehouse]);

  useEffect(() => {
    if (!orgId || warehouse === "a") {
      clearAnalytics();
      return;
    }

    const controller = new AbortController();

    const loadDashboardMetrics = async () => {
      const requestPayload = {
        params: {
          org_id: orgId,
          warehouse,
        },
      };

      let binEndpoint = `${API_BASE_URL}/bin/count`;
      let approvalEndpoint = `${API_BASE_URL}/finial/approvedstatus`;

      if (selectedDate) {
        requestPayload.params.date = selectedDate;
        binEndpoint += "/date";
        approvalEndpoint += "/date";
      }

      try {
        const [binResponse, approvalResponse] = await Promise.all([
          axios.post(binEndpoint, requestPayload, { signal: controller.signal }),
          axios.post(approvalEndpoint, requestPayload, { signal: controller.signal }),
        ]);

        setResponse(binResponse.data || {});

        const approvalData = approvalResponse.data || {};
        setApprovedPercent(Number(approvalData.approvedstatus) || 0);
        setTotalApproved(Number(approvalData.approved) || 0);
        setTotalUniqueStaging(Number(approvalData.unique_manage) || 0);
        setExportedWithoutHU(Number(approvalData.expnohu) || 0);
        setExportedWithHU(Number(approvalData.exphu) || 0);
      } catch (error) {
        if (!axios.isCancel(error)) {
          console.error(error);
          clearAnalytics();
        }
      }
    };

    loadDashboardMetrics();

    return () => controller.abort();
  }, [orgId, warehouse, selectedDate, refreshKey]);

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  const handleSelectChange = (event) => {
    const value = event.target.value;
    setWarehouse(value);

    if (value === "a") {
      clearAnalytics();
    }
  };

  const handleDateChange = (event) => {
    setSelectedDate(event.target.value);
  };

  const safeResponse = response && typeof response === "object" ? response : {};

  const productCount = Number(safeResponse.productc) || 0;
  const handlingUnitCount = Number(safeResponse.huc) || 0;
  const scannedBins = Number(safeResponse.binc) || 0;
  const totalBins = Number(safeResponse.tbinc) || 0;
  const scannedPercentage = totalBins ? (scannedBins / totalBins) * 100 : 0;
  const missingBins = Math.max(totalBins - scannedBins, 0);

  const uniqueRecords = Number(totalUniqueStaging) || 0;
  const approvedRecords = Number(totalApproved) || 0;
  const pendingRecords = Math.max(uniqueRecords - approvedRecords, 0);

  const exportTotal = exportedWithHU + exportedWithoutHU;
  const exportPercent = approvedRecords ? (exportTotal / approvedRecords) * 100 : 0;
  const pendingExport = Math.max(approvedRecords - exportTotal, 0);

  const displayApprovalPercent = Number.isFinite(Number(approvedPercent)) && Number(approvedPercent) >= 0
    ? Number(approvedPercent)
    : uniqueRecords
    ? (approvedRecords / uniqueRecords) * 100
    : 0;

  const formatInteger = (value) => numberFormatter.format(Math.max(0, Math.round(value || 0)));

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
          <section className="rounded-3xl bg-white/95 p-6 shadow-xl ring-1 ring-slate-900/5">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="mt-2 text-3xl font-bold text-slate-900">Analytics Overview</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Monitor stock performance, approvals, and export readiness in real time.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <a
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-100"
                  href="https://toshif1234.github.io/I-ET/stocksnap/help/#user-entry"
                  target="_blank"
                  rel="noreferrer"
                >
                  <img src="/info.svg" alt="Help" className="h-5 w-5" />
                </a>
                <button
                  onClick={handleRefresh}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-600 hover:to-emerald-500"
                  type="button"
                >
                  <img src="/refresh.svg" alt="Refresh" className="h-5 w-5" />
                  Refresh
                </button>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-4">
              <label className="flex w-full flex-col gap-2 text-xs font-semibold text-slate-500 sm:w-56">
                Warehouse
                <select
                  name="warehouse"
                  value={warehouse}
                  onChange={handleSelectChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="a">
                    {warehouses.length === 0 ? "No warehouses found" : "Select warehouse"}
                  </option>
                  {warehouses && Array.isArray(warehouses) && warehouses.map((item, index) => (
                    <option value={item.warehouse} key={`${item.warehouse}-${index}`}>
                      {item.warehouse}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex w-full flex-col gap-2 text-xs font-semibold text-slate-500 sm:w-56">
                Snapshot date
                <input
                  type="date"
                  value={selectedDate}
                  onChange={handleDateChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <div className="flex min-h-[70px] flex-1 items-center justify-between rounded-2xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
                <span>Available warehouses</span>
                <span className="text-lg font-semibold text-slate-900">{formatInteger(warehouses.length)}</span>
              </div>
            </div>
          </section>

          <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Inventory Items"
              value={formatInteger(productCount)}
              subtitle="Distinct products identified in the selected warehouse"
              accent="from-emerald-500 via-emerald-400 to-emerald-500"
            />
            <StatCard
              title="Handling Units"
              value={formatInteger(handlingUnitCount)}
              subtitle="Total HUs captured across scanned bins"
              accent="from-sky-500 via-cyan-400 to-sky-500"
            />
            <StatCard
              title="Unique Records"
              value={formatInteger(uniqueRecords)}
              subtitle="Records awaiting review or approval"
              accent="from-violet-500 via-purple-400 to-violet-500"
            />
            <StatCard
              title="Approved Records"
              value={formatInteger(approvedRecords)}
              subtitle="Fully validated and ready for export"
              accent="from-orange-500 via-amber-400 to-orange-500"
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <div className="h-full rounded-2xl bg-white/95 p-6 shadow-lg ring-1 ring-slate-900/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-500">Scanned bins</p>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
                    {Math.round(scannedPercentage)}%
                  </span>
                </div>
                <p className="mt-2 text-xl font-semibold text-slate-900">
                  {formatInteger(scannedBins)} of {formatInteger(totalBins)} bins processed
                </p>
                <div className="mt-6 h-3 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-500 transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, scannedPercentage || 0))}%` }}
                  ></div>
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 text-sm">
                    <p className="text-slate-500">Scanned bins</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">{formatInteger(scannedBins)}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 text-sm">
                    <p className="text-slate-500">Total bins</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">{formatInteger(totalBins)}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 text-sm">
                    <p className="text-slate-500">Remaining</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">{formatInteger(missingBins)}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-6 xl:col-span-5">
              <CircularProgressCard
                title="Approval rate"
                percent={displayApprovalPercent}
                color="#0ea5e9"
                stats={[
                  { label: "Unique records", value: formatInteger(uniqueRecords) },
                  { label: "Approved", value: formatInteger(approvedRecords) },
                  { label: "Pending", value: formatInteger(pendingRecords) },
                ]}
              />
              <CircularProgressCard
                title="Export readiness"
                percent={exportPercent}
                color="#6366f1"
                stats={[
                  { label: "Approved total", value: formatInteger(approvedRecords) },
                  { label: "With HU", value: formatInteger(exportedWithHU) },
                  { label: "Without HU", value: formatInteger(exportedWithoutHU) },
                  { label: "Pending export", value: formatInteger(pendingExport) },
                ]}
              />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Dashbord;

