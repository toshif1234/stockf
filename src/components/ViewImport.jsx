import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "./Sidebar";
import axios from "axios";
import { Link } from "react-router-dom";
import FilterPopup from "./FilterPopup";
import { API_BASE_URL } from "../utils/api";

function ViewImport() {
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
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [warehouseOptions, setWarehouseOptions] = useState([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState(
    role === "Manager" && storedWarehouse ? storedWarehouse : ""
  );
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [toast, setToast] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const fieldMapping = useMemo(
    () => ({
      user_id: "User Id",
      bin_id: "Bin Id",
      storage_type: "Storage Type",
      storage_sec: "Storage Section",
      stock_type: "Stock",
      role: "Role",
      status: "Status",
      rec_status: "Record Status",
      owner: "Owner",
      party_entitled: "Party Entitled",
      packaging_material: "Packaging Material",
      hu_type: "HU Type",
    }),
    []
  );

  useEffect(() => {
    if (!orgId) {
      setWarehouseOptions([]);
      return;
    }

    const controller = new AbortController();

    const loadWarehouses = async () => {
      if (role === "Admin") {
        try {
          const { data: warehouseResponse } = await axios.get(
            `${API_BASE_URL}/users/warehouse`,
            {
              params: { org_id: orgId },
              signal: controller.signal,
            }
          );

          const uniqueWarehouses = warehouseResponse.filter(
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

  const fetchBins = async (warehouseValue) => {
    if (!orgId) return;

    setIsLoading(true);
    try {
      const { data: binResponse } = await axios.get(`${API_BASE_URL}/bin`, {
        params: {
          org_id: orgId,
          warehouse: warehouseValue || "a",
        },
      });

      setData(binResponse);
      setFilteredData(binResponse);
      setSelectedIds([]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBins(selectedWarehouse);
  }, [orgId, selectedWarehouse]);

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timeout);
  }, [toast]);

  const handleSelectAll = (event) => {
    const isChecked = event.target.checked;

    if (isChecked) {
      const allIds = filteredData
        .map((item) => item.ID ?? item.id)
        .filter((id) => id !== undefined && id !== null);
      setSelectedIds(allIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleCheckboxChange = (event, binId) => {
    const { checked } = event.target;
    setSelectedIds((prev) =>
      checked ? [...prev, binId] : prev.filter((id) => id !== binId)
    );
  };

  const openDeleteModal = () => {
    if (!selectedIds.length) {
      setToast({
        type: "warning",
        message: "Select at least one bin before deleting.",
      });
      return;
    }
    setIsDeleteModalOpen(true);
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedIds.length) {
      setIsDeleteModalOpen(false);
      return;
    }

    try {
      setIsDeleting(true);
      await axios.delete(`${API_BASE_URL}/bin`, {
        data: { ids: selectedIds },
      });

      setToast({
        type: "success",
        message: "Selected bins have been deleted successfully.",
      });
      setIsDeleteModalOpen(false);
      fetchBins(selectedWarehouse);
    } catch (error) {
      console.error(error);
      setToast({
        type: "error",
        message: "Could not delete the selected bins. Please try again.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const openFilterModal = () => {
    setIsFilterOpen(true);
  };

  const closeFilterModal = () => {
    setIsFilterOpen(false);
  };

  const applyFilters = (filters) => {
    setIsFilterOpen(false);

    if (!filters.length) {
      setFilteredData(data);
      return;
    }

    const filtered = data.filter((item) =>
      filters.every((filter) => {
        const value = item[filter.field];

        if (value === undefined || value === null) {
          return false;
        }

        if (filter.to === null || filter.to === undefined || filter.to === "") {
          return value
            .toString()
            .toLowerCase()
            .includes((filter.from ?? "").toString().toLowerCase());
        }

        return value >= filter.from && value <= filter.to;
      })
    );

    setFilteredData(filtered);
  };

  const clearFilters = () => {
    setIsFilterOpen(false);
    setFilteredData(data);
  };

  const handleWarehouseChange = (event) => {
    setSelectedWarehouse(event.target.value);
  };

  const handleRefresh = () => {
    fetchBins(selectedWarehouse);
  };

  const totalRecords = filteredData.length;
  const toastStyles =
    toast?.type === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : toast?.type === "warning"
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
          {toast && (
            <div
              className={`fixed right-6 top-6 z-50 flex w-full max-w-sm items-start gap-3 rounded-2xl border ${toastStyles} p-4 shadow-2xl`}
              role="alert"
            >
              <div className="flex-1 text-sm font-medium">{toast.message}</div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-current/20 bg-white/80 text-current transition hover:bg-white"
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
                  View Imported Bins
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Review incoming bin snapshots, filter by warehouse, and keep the
                  staging area clean.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/import"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-transparent bg-gradient-to-r from-slate-600 to-slate-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-500/20 transition hover:from-slate-700 hover:to-slate-600"
                >
                  <img src="/back.svg" alt="" className="h-4 w-4" />
                  Back to Import
                </Link>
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

            <div className="mt-6 grid gap-4 md:grid-cols-4">
              <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
                Warehouse
                <select
                  name="warehouse"
                  value={selectedWarehouse}
                  onChange={handleWarehouseChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">All warehouses</option>
                  {warehouseOptions.map((item, index) => (
                    <option value={item.warehouse} key={`${item.warehouse}-${index}`}>
                      {item.warehouse}
                    </option>
                  ))}
                </select>
              </label>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Records
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{totalRecords}</p>
                <p className="text-xs text-slate-500">
                  Current rows shown after any filters.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-600 md:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Tips
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Use filters to focus on specific sections, then clean up unused bins for
                  faster approvals.
                </p>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl bg-white/95 shadow-lg ring-1 ring-slate-900/5">
            <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Imported Bins</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {totalRecords
                    ? `Showing ${totalRecords} records ready for validation.`
                    : "No records to display. Upload a file to get started."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={openFilterModal}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-emerald-400 hover:text-emerald-500"
                >
                  Filter
                </button>
                <button
                  type="button"
                  onClick={openDeleteModal}
                  className="inline-flex items-center gap-2 rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-500 transition hover:border-rose-400 hover:bg-rose-50"
                >
                  Delete Selected
                  <img src="/delete.svg" alt="Delete" className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="table-scroll max-h-[65vh]">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/90 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                  <tr>
                    <th className="w-12 px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        onChange={handleSelectAll}
                        checked={
                          !!filteredData.length &&
                          selectedIds.length ===
                            filteredData.filter(
                              (item) => (item.ID ?? item.id) !== undefined
                            ).length
                        }
                        className="h-4 w-4 rounded border-slate-300 text-emerald-500 focus:ring-emerald-400"
                      />
                    </th>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Warehouse</th>
                    <th className="px-4 py-3">Bin</th>
                    <th className="px-4 py-3">Storage Type</th>
                    <th className="px-4 py-3">Storage Section</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                        Loading bin data…
                      </td>
                    </tr>
                  ) : totalRecords ? (
                    filteredData.map((item, index) => {
                      const recordId = item.id ?? item.id;
                      const isSelected = selectedIds.includes(recordId);
                      const isExported = item.export === 1;
                      const rowAccent = isSelected
                        ? "bg-emerald-50"
                        : isExported
                        ? "bg-emerald-100/60"
                        : "";

                      return (
                        <tr key={`${recordId}-${index}`} className={rowAccent}>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(event) =>
                                handleCheckboxChange(event, recordId)
                              }
                              className="h-4 w-4 rounded border-slate-300 text-emerald-500 focus:ring-emerald-400"
                            />
                          </td>
                          <td className="px-4 py-3">{index + 1}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {item.warehouse}
                          </td>
                          <td className="px-4 py-3">{item.bin_id}</td>
                          <td className="px-4 py-3">{item.storage_type}</td>
                          <td className="px-4 py-3">{item.storage_sec}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                        No bin imports available for this warehouse yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm px-4">
          <div className="w-full max-w-md space-y-5 rounded-3xl bg-white p-6 shadow-2xl">
            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-slate-900">
                Delete selected bins?
              </h2>
              <p className="text-sm text-slate-600">
                This action permanently removes the selected records from the staging
                area. You can always re-import them later if needed.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleDeleteCancel}
                className="inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="inline-flex items-center justify-center rounded-full border border-transparent bg-gradient-to-r from-rose-500 to-rose-400 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-rose-500/20 transition hover:from-rose-600 hover:to-rose-500 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isDeleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {isFilterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm px-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Filter imports</h3>
              <button
                type="button"
                onClick={closeFilterModal}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <span className="text-base font-semibold">×</span>
              </button>
            </div>
            <div className="mt-4">
              <FilterPopup
                fields={Object.keys(data[0] || {})
                  .filter(
                    (field) =>
                      !["id", "ID", "org_id", "createdAt", "updatedAt", "version"].includes(
                        field
                      )
                  )
                  .map((field) => ({
                    value: field,
                    label: fieldMapping[field] || field,
                  }))}
                onApplyFilters={applyFilters}
                onClearFilters={clearFilters}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ViewImport;
