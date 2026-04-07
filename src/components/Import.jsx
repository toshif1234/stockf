import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import Sidebar from "./Sidebar";
import { API_BASE_URL } from "../utils/api";

function Import() {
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
  const [response, setResponse] = useState(null);
  const [selectedWarehouse, setSelectedWarehouse] = useState(
    role === "Manager" && storedWarehouse ? storedWarehouse : ""
  );
  const [file, setFile] = useState(null);
  const [isCsv, setIsCsv] = useState(false);
  const [csvData, setCsvData] = useState([]);
  const [fileName, setFileName] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const previewHeaders = csvData.length ? csvData[0] : [];
  const previewRows = csvData.length > 1 ? csvData.slice(1, 6) : [];
  const hasPreview = isCsv && previewRows.length > 0;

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
              index === self.findIndex((t) => t.warehouse === item.warehouse)
          );

          setWarehouseOptions(uniqueWarehouses);
        } catch (error) {
          if (!axios.isCancel(error)) {
            console.error(error);
          }
        }
      } else if (role === "Manager" && storedWarehouse) {
        setWarehouseOptions([{ warehouse: storedWarehouse }]);
        setSelectedWarehouse((prev) => prev || storedWarehouse);
      } else {
        setWarehouseOptions([]);
      }
    };

    loadWarehouses();

    return () => controller.abort();
  }, [orgId, role, storedWarehouse]);

  const handleFileChange = (event) => {
    const nextFile = event.target.files?.[0];

    setFile(nextFile || null);
    setFileName(nextFile?.name || "");
    setResponse(null);

    if (nextFile && nextFile.name.toLowerCase().endsWith(".csv")) {
      setIsCsv(true);
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const contents = loadEvent.target?.result;
        if (typeof contents === "string") {
          const parsed = contents
            .split(/\r?\n/)
            .map((row) =>
              row
                .split(",")
                .map((cell) => cell.replace(/\r/g, "").trim())
            )
            .filter((row) => row.some((cell) => cell));
          setCsvData(parsed);
        } else {
          setCsvData([]);
        }
      };
      reader.readAsText(nextFile);
    } else {
      setIsCsv(false);
      setCsvData([]);
    }
  };

  const handleUpload = async () => {
    if (!isCsv || !file) {
      setResponse({ message: "Please upload a CSV file before submitting." });
      return;
    }

    if (!selectedWarehouse) {
      setResponse({ message: "Select Warehouse" });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("org_id", orgId);
    formData.append("warehouse", selectedWarehouse);

    try {
      setIsUploading(true);
      const uploadResponse = await fetch(`${API_BASE_URL}/bin/imports`, {
        method: "POST",
        body: formData,
      });
      const data = await uploadResponse.json();
      setResponse(data);
    } catch (error) {
      console.error(error);
      setResponse({ message: "We couldn’t upload the file. Please try again." });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = "/Bin.csv";
    link.download = "Bin.csv";
    link.click();
  };

  const handleSelectChange = (event) => {
    setSelectedWarehouse(event.target.value);
    setResponse(null);
  };

  const dismissResponse = () => {
    setResponse(null);
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  const responseMessage =
    typeof response?.message === "string" ? response.message : null;
  const normalizedMessage = responseMessage?.toLowerCase() || "";
  const isSuccessNotification =
    responseMessage === "" || normalizedMessage.includes("success");
  const isWarningNotification =
    normalizedMessage.includes("select warehouse") ||
    normalizedMessage.includes("please upload");
  const hasHtmlContent =
    typeof responseMessage === "string" && /<\/?[a-z][\s\S]*>/i.test(responseMessage);

  const notificationStyles = isSuccessNotification
    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : isWarningNotification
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
          {responseMessage !== null && (
            <div
              className={`fixed right-6 top-6 z-50 flex w-full max-w-sm items-start gap-3 rounded-2xl border ${notificationStyles} p-4 shadow-2xl`}
              role="alert"
            >
              <div className="flex-1 space-y-2 text-sm">
                {isSuccessNotification ? (
                  <p className="font-semibold">Upload successful</p>
                ) : isWarningNotification && !hasHtmlContent ? (
                  <p className="font-semibold">{response?.message}</p>
                ) : hasHtmlContent ? (
                  <>
                    <div
                      className="max-h-32 overflow-y-auto"
                      dangerouslySetInnerHTML={{ __html: response?.message }}
                    />
                    <p className="text-xs text-slate-500">
                      Please update the file and try again.
                    </p>
                  </>
                ) : (
                  <p>{response?.message}</p>
                )}
              </div>
              <button
                type="button"
                onClick={dismissResponse}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-current/20 bg-white/70 text-current transition hover:bg-white"
                aria-label="Close notification"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 14 14"
                  className="h-3.5 w-3.5"
                  fill="none"
                >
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
                <h1 className="mt-2 text-3xl font-bold text-slate-900">
                  Import Bin Data
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Upload the latest warehouse bin snapshot and keep your inventory
                  analytics in sync.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <a
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-100"
                  href="https://toshif1234.github.io/I-ET/stocksnap/help/#template"
                  target="_blank"
                  rel="noreferrer"
                >
                  <img src="/info.svg" alt="Help" className="h-5 w-5" />
                </a>
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-600 hover:to-emerald-500"
                >
                  <img src="/refresh.svg" alt="Refresh" className="h-5 w-5" />
                  Refresh
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
                Warehouse
                <select
                  name="warehouse"
                  value={selectedWarehouse}
                  onChange={handleSelectChange}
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
              <Link
                to="/viewimport"
                className="inline-flex items-center justify-center rounded-xl border border-transparent bg-gradient-to-r from-slate-600 to-slate-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-500/20 transition hover:from-slate-700 hover:to-slate-600"
              >
                View Imports
              </Link>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center justify-center rounded-xl border border-transparent bg-gradient-to-r from-emerald-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-600 hover:to-emerald-500"
              >
                Download Template
                <img src="/import.svg" alt="" className="ml-2 h-4 w-4" />
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-amber-200/70 bg-amber-50/80 p-6 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-wide text-amber-700">
              Important
            </p>
            <p className="mt-2 text-sm leading-6 text-amber-800">
              Ensure that your upload file matches the latest template or includes the
              following headers:{" "}
              <span className="font-semibold">
                Storage_Bin, Storage_Type, Storage_Section
              </span>
              . Clean data reduces validation errors and speeds up approvals.
            </p>
          </section>

          <section className="grid gap-6 lg:grid-cols-5">
            <div className="rounded-3xl bg-white/95 p-6 shadow-lg ring-1 ring-slate-900/5 lg:col-span-3">
              <h2 className="text-lg font-semibold text-slate-900">Upload CSV</h2>
              <p className="mt-1 text-sm text-slate-500">
                Drag and drop your file or browse to select it from your computer.
              </p>

              <label
                htmlFor="dropzone-file"
                className="mt-6 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-6 py-16 text-center text-slate-500 transition hover:border-emerald-300 hover:bg-emerald-50/40"
              >
                <div className="flex flex-col items-center gap-3">
                  <svg
                    className="h-10 w-10 text-slate-400"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"
                    />
                  </svg>
                  <div className="text-sm">
                    <span className="font-semibold text-slate-700">Click to upload</span>{" "}
                    or drag and drop
                  </div>
                  <p className="text-xs">Supported format: CSV</p>
                </div>
                <input
                  id="dropzone-file"
                  type="file"
                  className="hidden"
                  onChange={handleFileChange}
                  accept=".csv"
                />
              </label>

              {isCsv ? (
                <div className="mt-6 space-y-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-800">
                    <p className="font-semibold">File ready to upload</p>
                    <p className="mt-1 truncate text-xs font-medium text-emerald-700">
                      {fileName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUpload}
                    disabled={isUploading}
                    className="inline-flex w-full items-center justify-center rounded-xl border border-transparent bg-gradient-to-r from-emerald-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-600 hover:to-emerald-500 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isUploading ? "Uploading…" : "Upload to Backend"}
                  </button>
                </div>
              ) : (
                <p className="mt-6 text-sm text-slate-500">
                  No file selected yet. Upload a CSV file to continue.
                </p>
              )}
            </div>

            <div className="rounded-3xl bg-white/95 p-6 shadow-lg ring-1 ring-slate-900/5 lg:col-span-2">
              <h3 className="text-lg font-semibold text-slate-900">Template Preview</h3>
              <p className="mt-1 text-sm text-slate-500">
                Review the first few rows to confirm the correct headers are present.
              </p>

              {hasPreview ? (
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50/90 text-slate-600">
                      <tr>
                        {previewHeaders.map((header, index) => (
                          <th
                            key={`${header}-${index}`}
                            className="px-4 py-2 text-left font-semibold"
                          >
                            {header || `Column ${index + 1}`}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {previewRows.map((row, rowIndex) => (
                        <tr key={`row-${rowIndex}`} className="hover:bg-slate-50/70">
                          {row.map((cell, cellIndex) => (
                            <td key={`cell-${rowIndex}-${cellIndex}`} className="px-4 py-2">
                              {cell || <span className="text-slate-400">—</span>}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {csvData.length > 6 && (
                    <p className="bg-slate-50/70 px-4 py-2 text-xs text-slate-500">
                      Showing first {previewRows.length} rows. Additional rows are hidden.
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
                  Upload a CSV file to see a quick preview here.
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Import;
