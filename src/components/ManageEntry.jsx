import React, { useCallback, useEffect, useMemo, useState } from "react";
import Sidebar from "./Sidebar";
import axios from "axios";
import FilterPopup from "./FilterPopup";
import { API_BASE_URL } from "../utils/api";

const SEARCHABLE_FIELDS = [
  "WAREHOUSE",
  "USER_ID",
  "BIN",
  "HU",
  "PRODUCT",
  "BATCH",
  "REC_STATUS",
  "UOM",
  "OWNER",
  "PARTY_ENTITLED",
];

const EXCLUDED_FILTER_FIELDS = [
  "id",
  "ID",
  "org_id",
  "ORG_ID",
  "hu_status",
  "HU_STATUS",
  "local_id",
  "LOCAL_ID",
  "createdAt",
  "CREATEDAT",
  "updatedAt",
  "UPDATEDAT",
  "version",
  "VERSION",
];

const getRowId = (row) => row.ID ?? row.id ?? row.Id ?? null;

const calculateWidth = (value) => {
  if (value === undefined || value === null) {
    return "140px";
  }

  const length = String(value).length;
  return `${Math.min(140 + length * 6, 280)}px`;
};

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB");
};

const normaliseToDate = (value) => {
  if (!value) return null;
  if (typeof value === "string" && !value.includes("T")) {
    return value.replace(" ", "T");
  }
  return value;
};

const formatTime = (value) => {
  if (!value) return "-";
  const candidate = normaliseToDate(value);
  const date = new Date(candidate);
  if (Number.isNaN(date.getTime())) {
    return typeof value === "string" ? value : "-";
  }
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "numeric",
    hour12: true,
  });
};

const readValue = (row, key) => {
  if (row[key] !== undefined) return row[key];
  const upper = key.toUpperCase();
  if (row[upper] !== undefined) return row[upper];
  const lower = key.toLowerCase();
  if (row[lower] !== undefined) return row[lower];
  return "";
};

function ManageEntry() {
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
  const [selectedWarehouse, setSelectedWarehouse] = useState(
    role === "Manager" && storedWarehouse ? storedWarehouse : "a"
  );
  const [baseRows, setBaseRows] = useState([]);
  const [rows, setRows] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const fieldMapping = useMemo(
    () => ({
      USER_ID: "User Id",
      BIN: "Bin Id",
      HU: "Handling Unit",
      PRODUCT: "Product Id",
      BATCH: "Batch Number",
      UOM: "Unit of Measure",
      QUENTITY: "Quantity",
      REC_STATUS: "Record Status",
      OWNER: "Owner",
      PARTY_ENTITLED: "Party Entitled",
      PACKAGING_MATERIAL: "Packaging Material",
      HU_TYPE: "HU Type",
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

  const scopeRowsByWarehouse = useCallback((sourceRows, warehouseValue) => {
    if (!warehouseValue || warehouseValue === "a") {
      return sourceRows;
    }

    const target = warehouseValue.toLowerCase();
    return sourceRows.filter((row) =>
      String(row.WAREHOUSE ?? row.warehouse ?? "")
        .toLowerCase()
        .includes(target)
    );
  }, []);

  const fetchStagingEntries = useCallback(async () => {
    if (!orgId) {
      setBaseRows([]);
      setRows([]);
      setSelectedIds([]);
      return;
    }

    setIsLoading(true);
    try {
      const params = {
        org_id: orgId,
        warehouse: role === "Manager" ? storedWarehouse : "a",
      };

      const { data } = await axios.get(`${API_BASE_URL}/staging`, { params });
      const safeData = Array.isArray(data) ? data : [];

      setBaseRows(safeData);
      const scoped = scopeRowsByWarehouse(safeData, selectedWarehouse);
      setRows(scoped);
      setSelectedIds([]);
    } catch (error) {
      console.error(error);
      setBaseRows([]);
      setRows([]);
      setToast({ type: "error", message: "Failed to load staging entries." });
    } finally {
      setIsLoading(false);
    }
  }, [orgId, role, storedWarehouse, selectedWarehouse, scopeRowsByWarehouse]);

  useEffect(() => {
    fetchStagingEntries();
  }, [fetchStagingEntries]);

  useEffect(() => {
    const scoped = scopeRowsByWarehouse(baseRows, selectedWarehouse);
    setRows(scoped);
    setSelectedIds((prev) =>
      prev.filter((id) => scoped.some((row) => getRowId(row) === id))
    );
  }, [baseRows, selectedWarehouse, scopeRowsByWarehouse]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  const displayRows = useMemo(() => {
    let working = rows;

    if (searchQuery.trim()) {
      const term = searchQuery.trim().toLowerCase();
      working = working.filter((row) =>
        SEARCHABLE_FIELDS.some((field) =>
          String(readValue(row, field)).toLowerCase().includes(term)
        )
      );
    }

    if (!sortConfig.key) {
      return [...working];
    }

    const { key, direction } = sortConfig;
    return [...working].sort((a, b) => {
      const aValue = readValue(a, key);
      const bValue = readValue(b, key);

      if (aValue === bValue) return 0;

      const aNumber = Number(aValue);
      const bNumber = Number(bValue);

      if (!Number.isNaN(aNumber) && !Number.isNaN(bNumber)) {
        return direction === "asc" ? aNumber - bNumber : bNumber - aNumber;
      }

      const aString = String(aValue).toLowerCase();
      const bString = String(bValue).toLowerCase();

      if (aString < bString) return direction === "asc" ? -1 : 1;
      if (aString > bString) return direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [rows, searchQuery, sortConfig]);

  const visibleRecordCount = displayRows.length;
  const selectedCount = selectedIds.length;

  const handleEdit = (rowId, key, value) => {
    setRows((prev) =>
      prev.map((row) => (getRowId(row) === rowId ? { ...row, [key]: value } : row))
    );
    setBaseRows((prev) =>
      prev.map((row) => (getRowId(row) === rowId ? { ...row, [key]: value } : row))
    );
  };

  const handleSelectAll = (event) => {
    if (event.target.checked) {
      const allIds = displayRows
        .map((row) => getRowId(row))
        .filter((value) => value !== null);
      setSelectedIds(allIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleCheckboxChange = (rowId, checked) => {
    setSelectedIds((prev) => {
      if (checked) {
        if (prev.includes(rowId)) return prev;
        return [...prev, rowId];
      }
      return prev.filter((id) => id !== rowId);
    });
  };

  const openDeleteModal = () => {
    if (!selectedIds.length) {
      setToast({ type: "warning", message: "Select at least one entry first." });
      return;
    }
    setIsDeleteModalOpen(true);
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
  };

  const extractMessage = (result, fallback) => {
    if (!result) return fallback;
    if (typeof result === "string") return result;
    if (Array.isArray(result)) return result.join(", ");
    if (typeof result.message === "string") return result.message;
    if (typeof result.data === "string") return result.data;
    return fallback;
  };

  const handleDeleteConfirm = async () => {
    if (!selectedIds.length) {
      setIsDeleteModalOpen(false);
      return;
    }

    try {
      setIsDeleting(true);
      await axios.delete(`${API_BASE_URL}/staging`, {
        data: { ids: selectedIds },
      });

      setToast({ type: "success", message: "Selected entries deleted." });
      setIsDeleteModalOpen(false);
      fetchStagingEntries();
    } catch (error) {
      console.error(error);
      setToast({ type: "error", message: "Failed to delete entries. Please try again." });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedIds.length) {
      setToast({ type: "warning", message: "Select entries to approve first." });
      return;
    }

    try {
      setIsApproving(true);
      const response = await axios.post(`${API_BASE_URL}/staging/approve`, {
        params: { ids: selectedIds },
      });

      const message = extractMessage(response?.data, "Approval completed.");
      const lowered = message.toLowerCase();
      const type = lowered.includes("already") ? "warning" : "success";

      setToast({ type, message });
      fetchStagingEntries();
    } catch (error) {
      console.error(error);
      setToast({ type: "error", message: "Failed to approve entries. Please try again." });
    } finally {
      setIsApproving(false);
    }
  };

  const handleSaveEdits = async () => {
    if (!rows.length) {
      setToast({ type: "warning", message: "Nothing to save yet." });
      return;
    }

    const payload = rows.map((row) => ({
      id: row.id ?? row.ID,
      org_id: orgId,
      warehouse: row.warehouse ?? row.WAREHOUSE,
      user_id: row.user_id ?? row.USER_ID,
      bin: row.bin ?? row.BIN,
      hu: row.hu ?? row.HU,
      product: row.product ?? row.PRODUCT,
      batch: row.batch ?? row.BATCH,
      uom: row.uom ?? row.UOM,
      quentity: row.quentity ?? row.QUENTITY,
      rec_status: row.rec_status ?? row.REC_STATUS,
      hu_status: row.hu_status ?? row.HU_STATUS,
      owner: row.owner ?? row.OWNER,
      party_entitled: row.party_entitled ?? row.PARTY_ENTITLED,
      packaging_material: row.packaging_material ?? row.PACKAGING_MATERIAL,
      hu_type: row.hu_type ?? row.HU_TYPE,
    }));

    try {
      setIsSaving(true);
      const response = await axios.put(`${API_BASE_URL}/staging`, payload);
      if (response.status === 200) {
        setToast({ type: "success", message: "Changes saved successfully." });
      } else {
        setToast({ type: "warning", message: "Save completed with warnings." });
      }
    } catch (error) {
      console.error(error);
      setToast({ type: "error", message: "Failed to save changes. Please try again." });
    } finally {
      setIsSaving(false);
    }
  };

  const applyFilters = (filters) => {
    setIsFilterOpen(false);

    const scoped = scopeRowsByWarehouse(baseRows, selectedWarehouse);
    if (!filters.length) {
      setRows(scoped);
      setSelectedIds((prev) =>
        prev.filter((id) => scoped.some((row) => getRowId(row) === id))
      );
      return;
    }

    const filtered = scoped.filter((row) =>
      filters.every((filter) => {
        const rowValue = readValue(row, filter.field);
        if (rowValue === undefined || rowValue === null || rowValue === "") {
          return false;
        }

        if (filter.to === null || filter.to === undefined || filter.to === "") {
          return String(rowValue)
            .toLowerCase()
            .includes(String(filter.from).toLowerCase());
        }

        const rowNumber = Number(rowValue);
        const fromNumber = Number(filter.from);
        const toNumber = Number(filter.to);

        if (!Number.isNaN(rowNumber) && !Number.isNaN(fromNumber) && !Number.isNaN(toNumber)) {
          return rowNumber >= fromNumber && rowNumber <= toNumber;
        }

        const rowString = String(rowValue).toLowerCase();
        const fromString = String(filter.from).toLowerCase();
        const toString = String(filter.to).toLowerCase();
        return rowString >= fromString && rowString <= toString;
      })
    );

    setRows(filtered);
    setSelectedIds((prev) =>
      prev.filter((id) => filtered.some((row) => getRowId(row) === id))
    );
  };

  const clearFilters = () => {
    const scoped = scopeRowsByWarehouse(baseRows, selectedWarehouse);
    setRows(scoped);
    setIsFilterOpen(false);
    setSelectedIds((prev) =>
      prev.filter((id) => scoped.some((row) => getRowId(row) === id))
    );
  };

  const handleRefresh = () => {
    fetchStagingEntries();
  };

  const handleWarehouseChange = (event) => {
    setSelectedWarehouse(event.target.value);
  };

  const toastStyles =
    toast?.type === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : toast?.type === "warning"
      ? "border-amber-200 bg-amber-50 text-amber-800"
      : "border-rose-200 bg-rose-50 text-rose-800";

  const sortIndicator = (key) =>
    sortConfig.key === key ? (sortConfig.direction === "asc" ? "↑" : "↓") : "";

  const disableApprove = isApproving || !selectedIds.length;
  const disableDelete = isDeleting || !selectedIds.length;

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
                <h1 className="mt-2 text-3xl font-bold text-slate-900">Manage Staging Entries</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Review floor submissions, edit inline, and approve before moving downstream.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-100"
                  href="https://toshif1234.github.io/I-ET/stocksnap/help/#approval-process"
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
            <div className="mt-6 grid gap-4 md:grid-cols-4">
              <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
                Warehouse
                <select
                  name="warehouse"
                  value={selectedWarehouse}
                  onChange={handleWarehouseChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="a">All warehouses</option>
                  {warehouseOptions.map((item, index) => (
                    <option value={item.warehouse} key={`${item.warehouse}-${index}`}>
                      {item.warehouse}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
                Search entries
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search by bin, HU, product, user…"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Visible records
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{visibleRecordCount}</p>
                <p className="text-xs text-slate-500">After search and filters.</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Selected
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{selectedCount}</p>
                <p className="text-xs text-slate-500">Entries ready for bulk actions.</p>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl bg-white/95 shadow-lg ring-1 ring-slate-900/5">
            <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Staging Entries</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {visibleRecordCount
                    ? `Showing ${visibleRecordCount} records ready for review.`
                    : "No records to display. Upload or adjust filters to get started."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-emerald-400 hover:text-emerald-500"
                >
                  Filter
                </button>
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={disableApprove}
                  className="inline-flex items-center gap-2 rounded-full border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-600 transition hover:border-emerald-400 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isApproving ? "Approving…" : "Approve"}
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdits}
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-emerald-400 hover:text-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? "Saving…" : "Save Edits"}
                </button>
                <button
                  type="button"
                  onClick={openDeleteModal}
                  disabled={disableDelete}
                  className="inline-flex items-center gap-2 rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-500 transition hover:border-rose-400 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isDeleting ? "Deleting…" : "Delete Selected"}
                  <img src="/delete.svg" alt="Delete" className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="table-scroll max-h-[72vh]">
              <table className="min-w-full divide-y divide-slate-100 text-center">
                <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                  <tr>
                    <th className="w-12 px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        onChange={handleSelectAll}
                        checked={
                          !!displayRows.length &&
                          selectedIds.length ===
                            displayRows.filter((row) => getRowId(row) !== null).length
                        }
                        className="h-4 w-4 rounded border-slate-300 text-emerald-500 focus:ring-emerald-400"
                      />
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("REC_STATUS")}
                    >
                      Record Status {sortIndicator("REC_STATUS")}
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("BIN")}
                    >
                      Bin ID {sortIndicator("BIN")}
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("HU")}
                    >
                      Handling Unit {sortIndicator("HU")}
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("PRODUCT")}
                    >
                      Product ID {sortIndicator("PRODUCT")}
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("BATCH")}
                    >
                      Batch {sortIndicator("BATCH")}
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("QUENTITY")}
                    >
                      Quantity {sortIndicator("QUENTITY")}
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("UOM")}
                    >
                      UOM {sortIndicator("UOM")}
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("createdAt")}
                    >
                      Date {sortIndicator("createdAt")}
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("createdAt")}
                    >
                      Time {sortIndicator("createdAt")}
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("USER_ID")}
                    >
                      User ID {sortIndicator("USER_ID")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {isLoading ? (
                    <tr>
                      <td colSpan={11} className="px-4 py-10 text-center text-slate-500">
                        Loading staging entries…
                      </td>
                    </tr>
                  ) : displayRows.length ? (
                    displayRows.map((row) => {
                      const rowId = getRowId(row);
                      const isSelected = rowId !== null && selectedIds.includes(rowId);
                      const isLocal =
                        Number(readValue(row, "LOCAL_ID")) === 1 ||
                        Number(readValue(row, "local_id")) === 1;

                      const recStatus = readValue(row, "REC_STATUS");
                      const bin = readValue(row, "BIN");
                      const hu = readValue(row, "HU");
                      const product = readValue(row, "PRODUCT");
                      const batch = readValue(row, "BATCH");
                      const quantity = readValue(row, "QUENTITY");
                      const uom = readValue(row, "UOM");
                      const userIdValue = readValue(row, "USER_ID");
                      const createdAtValue =
                        row.createdAt ?? row.CREATEDAT ?? row.CREATED_AT ?? null;
                      const updatedAtValue =
                        row.updatedAt ?? row.UPDATEDAT ?? row.UPDATED_AT ?? null;

                      const rowAccent = isSelected
                        ? "bg-emerald-50"
                        : isLocal
                        ? "bg-emerald-100/60"
                        : "";

                      return (
                        <tr
                          key={rowId ?? Math.random()}
                          className={`${rowAccent} transition-colors hover:bg-emerald-50/60`}
                        >
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={rowId === null}
                              onChange={(event) =>
                                handleCheckboxChange(rowId, event.target.checked)
                              }
                              className="h-4 w-4 rounded border-slate-300 text-emerald-500 focus:ring-emerald-400 disabled:cursor-not-allowed"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={recStatus}
                              onChange={(event) =>
                                handleEdit(rowId, "REC_STATUS", event.target.value)
                              }
                              className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 shadow-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={bin}
                              onChange={(event) => handleEdit(rowId, "BIN", event.target.value)}
                              style={{ width: calculateWidth(bin) }}
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 shadow-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={hu}
                              onChange={(event) => handleEdit(rowId, "HU", event.target.value)}
                              style={{ width: calculateWidth(hu) }}
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 shadow-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={product}
                              onChange={(event) =>
                                handleEdit(rowId, "PRODUCT", event.target.value)
                              }
                              style={{ width: calculateWidth(product) }}
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 shadow-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={batch}
                              onChange={(event) => handleEdit(rowId, "BATCH", event.target.value)}
                              style={{ width: calculateWidth(batch) }}
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 shadow-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={quantity}
                              onChange={(event) =>
                                handleEdit(rowId, "QUENTITY", event.target.value)
                              }
                              className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 shadow-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={uom}
                              onChange={(event) => handleEdit(rowId, "UOM", event.target.value)}
                              className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 shadow-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            />
                          </td>
                          <td className="px-2 py-2 text-xs font-medium text-slate-600">
                            {formatDate(createdAtValue)}
                          </td>
                          <td className="px-2 py-2 text-xs font-medium text-slate-600">
                            {formatTime(updatedAtValue)}
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={userIdValue}
                              readOnly
                              className="w-full cursor-not-allowed rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-500"
                            />
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={11} className="px-4 py-10 text-center text-slate-500">
                        No staging entries found for the current filters.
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
              <h2 className="text-xl font-semibold text-slate-900">Delete selected entries?</h2>
              <p className="text-sm text-slate-600">
                This permanently removes the selected records from staging. You can re-import them
                later if needed.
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
              <h3 className="text-lg font-semibold text-slate-900">Filter staging entries</h3>
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <span className="text-base font-semibold">×</span>
              </button>
            </div>
            <div className="mt-4">
              <FilterPopup
                fields={Object.keys(baseRows[0] || {})
                  .filter((field) => !EXCLUDED_FILTER_FIELDS.includes(field))
                  .map((field) => ({
                    value: field,
                    label:
                      fieldMapping[field] ||
                      fieldMapping[field.toUpperCase()] ||
                      fieldMapping[field.toLowerCase()] ||
                      field,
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

export default ManageEntry;

