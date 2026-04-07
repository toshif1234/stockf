import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import Sidebar from "./Sidebar";
import FilterPopup from "./FilterPopup";
import { API_BASE_URL } from "../utils/api";

const SEARCHABLE_FIELDS = [
  "WAREHOUSE",
  "BIN",
  "HU",
  "PRODUCT",
  "BATCH",
  "UOM",
  "HU_STATUS",
  "OWNER",
  "stock_type",
  "STOCK_TYPE",
  "party_entitled",
  "PARTY_ENTITLED",
  "packaging_material",
  "PACKAGING_MATERIAL",
  "hu_type",
  "HU_TYPE",
];

const EXCLUDED_FILTER_FIELDS = [
  "ID",
  "id",
  "org_id",
  "ORG_ID",
  "local_id",
  "LOCAL_ID",
  "version",
  "VERSION",
  "createdAt",
  "CREATEDAT",
  "updatedAt",
  "UPDATEDAT",
];

const getRowId = (row) => row.ID ?? row.id ?? null;

const readValue = (row, key) => {
  if (row[key] !== undefined && row[key] !== null) return row[key];
  const upper = key.toUpperCase();
  if (row[upper] !== undefined && row[upper] !== null) return row[upper];
  const lower = key.toLowerCase();
  if (row[lower] !== undefined && row[lower] !== null) return row[lower];
  return "";
};

const joinValues = (rows, key) => {
  const unique = new Set(
    rows
      .map((row) => readValue(row, key))
      .map((value) => (typeof value === "string" ? value.trim() : value))
      .filter((value) => value !== undefined && value !== null && value !== "")
  );
  return Array.from(unique).join(", ");
};

const splitValues = (value) =>
  value
    ? value
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean)
    : [];

function ViewApproved() {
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
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [bulkEditForm, setBulkEditForm] = useState({
    warehouses: "",
    bins: "",
    hus: "",
    products: "",
    stockType: "",
    huType: "",
    packagingMaterial: "",
    owner: "",
    partyEntitled: "",
  });

  const fetchWarehouses = useCallback(
    async (controller) => {
      if (role === "Admin") {
        const { data } = await axios.get(`${API_BASE_URL}/users/warehouse`, {
          params: { org_id: orgId },
          signal: controller.signal,
        });

        const uniqueWarehouses = data.filter(
          (item, index, self) =>
            index === self.findIndex((candidate) => candidate.warehouse === item.warehouse)
        );

        setWarehouseOptions(uniqueWarehouses);
      } else if (role === "Manager" && storedWarehouse) {
        setWarehouseOptions([{ warehouse: storedWarehouse }]);
        setSelectedWarehouse(storedWarehouse);
      } else {
        setWarehouseOptions([]);
      }
    },
    [orgId, role, storedWarehouse]
  );

  const fetchApprovedRows = useCallback(async () => {
    if (!orgId) {
      setBaseRows([]);
      setRows([]);
      setSelectedIds([]);
      return;
    }

    setIsLoading(true);
    try {
      const warehouseParam =
        role === "Manager"
          ? storedWarehouse
          : !selectedWarehouse || selectedWarehouse === "a"
          ? "a"
          : selectedWarehouse;

      const { data } = await axios.get(`${API_BASE_URL}/finial`, {
        params: {
          org_id: orgId,
          warehouse: warehouseParam,
        },
      });

      const safeData = Array.isArray(data) ? data : [];
      setBaseRows(safeData);
      setRows(safeData);
      setSelectedIds([]);
    } catch (error) {
      console.error(error);
      setBaseRows([]);
      setRows([]);
      setSelectedIds([]);
      setToast({
        type: "error",
        message: "Unable to load approved inventory. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }, [orgId, role, storedWarehouse, selectedWarehouse]);

  useEffect(() => {
    if (!orgId) return;

    const controller = new AbortController();

    fetchWarehouses(controller)
      .then(() => fetchApprovedRows())
      .catch((error) => {
        if (!axios.isCancel(error)) {
          console.error(error);
        }
      });

    return () => controller.abort();
  }, [orgId, fetchWarehouses, fetchApprovedRows]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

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

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }

      return { key, direction: "asc" };
    });
  };

  const sortIndicator = (key) =>
    sortConfig.key === key ? (sortConfig.direction === "asc" ? "↑" : "↓") : "";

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
    setSelectedIds((prev) =>
      checked ? [...new Set([...prev, rowId])] : prev.filter((id) => id !== rowId)
    );
  };

  const handleWarehouseChange = (event) => {
    setSelectedWarehouse(event.target.value);
  };

  const handleRefresh = () => {
    fetchApprovedRows();
  };

  const handleExportSelected = async () => {
    if (!selectedIds.length) {
      setToast({ type: "warning", message: "Select at least one entry to export." });
      return;
    }

    try {
      setIsExporting(true);
      const response = await axios.get(`${API_BASE_URL}/finial/nonewm`, {
        params: { ids: selectedIds },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "Final_stock.csv";
      anchor.click();
      window.URL.revokeObjectURL(url);
      setToast({ type: "success", message: "Export started. Check your downloads." });
    } catch (error) {
      console.error(error);
      setToast({ type: "error", message: "Failed to export. Please try again." });
    } finally {
      setIsExporting(false);
    }
  };

  const openDeleteModal = () => {
    if (!selectedIds.length) {
      setToast({ type: "warning", message: "Select entries to delete first." });
      return;
    }

    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedIds.length) {
      setIsDeleteModalOpen(false);
      return;
    }

    try {
      setIsDeleting(true);
      await axios.delete(`${API_BASE_URL}/finial`, {
        data: { ids: selectedIds },
      });

      setToast({ type: "success", message: "Selected entries deleted." });
      setIsDeleteModalOpen(false);
      fetchApprovedRows();
    } catch (error) {
      console.error(error);
      setToast({ type: "error", message: "Unable to delete entries. Please try again." });
    } finally {
      setIsDeleting(false);
    }
  };

  const openBulkEditModal = () => {
    if (!selectedIds.length) {
      setToast({ type: "warning", message: "Select entries to bulk edit first." });
      return;
    }

    const selectedRows = rows.filter((row) => selectedIds.includes(getRowId(row)));
    if (!selectedRows.length) {
      setToast({ type: "warning", message: "Selected rows are no longer available." });
      return;
    }

    setBulkEditForm({
      warehouses: joinValues(selectedRows, "WAREHOUSE"),
      bins: joinValues(selectedRows, "BIN"),
      hus: joinValues(selectedRows, "HU"),
      products: joinValues(selectedRows, "PRODUCT"),
      stockType: "",
      huType: joinValues(selectedRows, "hu_type"),
      packagingMaterial: joinValues(selectedRows, "packaging_material"),
      owner: joinValues(selectedRows, "OWNER"),
      partyEntitled: joinValues(selectedRows, "party_entitled"),
    });

    setIsBulkEditOpen(true);
  };

  const handleBulkEditChange = (event) => {
    const { name, value } = event.target;

    if (name === "huType") {
      const matchingRow = rows.find((row) => readValue(row, "hu_type") === value);
      setBulkEditForm((prev) => ({
        ...prev,
        huType: value,
        packagingMaterial:
          matchingRow && readValue(matchingRow, "packaging_material")
            ? readValue(matchingRow, "packaging_material")
            : prev.packagingMaterial,
      }));
    } else {
      setBulkEditForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleBulkEditSubmit = async (event) => {
    event.preventDefault();

    if (!selectedIds.length) {
      setIsBulkEditOpen(false);
      return;
    }

    const massdata = {
      org_id: orgId,
      warehouse: splitValues(bulkEditForm.warehouses),
      binid: splitValues(bulkEditForm.bins),
      huId: splitValues(bulkEditForm.hus),
      huType: bulkEditForm.huType,
      stockType: bulkEditForm.stockType,
      packagingMaterial: bulkEditForm.packagingMaterial,
      productid: splitValues(bulkEditForm.products),
      owner: bulkEditForm.owner,
      partyEntitledToDispose: bulkEditForm.partyEntitled,
    };

    try {
      await axios.put(`${API_BASE_URL}/finial/update`, { massdata });
      setToast({ type: "success", message: "Bulk edit saved successfully." });
      setIsBulkEditOpen(false);
      fetchApprovedRows();
    } catch (error) {
      console.error(error);
      setToast({ type: "error", message: "Unable to save changes. Please try again." });
    }
  };

  const applyFilters = (filters) => {
    setIsFilterOpen(false);

    if (!filters.length) {
      setRows(baseRows);
      setSelectedIds((prev) =>
        prev.filter((id) => baseRows.some((row) => getRowId(row) === id))
      );
      return;
    }

    const filtered = baseRows.filter((row) =>
      filters.every((filter) => {
        const value = readValue(row, filter.field);
        if (value === null || value === undefined || value === "") {
          return false;
        }

        if (filter.to === null || filter.to === undefined || filter.to === "") {
          return String(value).toLowerCase().includes(String(filter.from).toLowerCase());
        }

        const valueNumber = Number(value);
        const fromNumber = Number(filter.from);
        const toNumber = Number(filter.to);

        if (!Number.isNaN(valueNumber) && !Number.isNaN(fromNumber) && !Number.isNaN(toNumber)) {
          return valueNumber >= fromNumber && valueNumber <= toNumber;
        }

        const valueString = String(value).toLowerCase();
        const fromString = String(filter.from).toLowerCase();
        const toString = String(filter.to).toLowerCase();
        return valueString >= fromString && valueString <= toString;
      })
    );

    setRows(filtered);
    setSelectedIds((prev) =>
      prev.filter((id) => filtered.some((row) => getRowId(row) === id))
    );
  };

  const clearFilters = () => {
    setRows(baseRows);
    setIsFilterOpen(false);
  };

  const selectedWarehousesSummary = useMemo(
    () => splitValues(bulkEditForm.warehouses),
    [bulkEditForm.warehouses]
  );
  const selectedBinsSummary = useMemo(
    () => splitValues(bulkEditForm.bins),
    [bulkEditForm.bins]
  );
  const selectedHusSummary = useMemo(
    () => splitValues(bulkEditForm.hus),
    [bulkEditForm.hus]
  );
  const selectedProductsSummary = useMemo(
    () => splitValues(bulkEditForm.products),
    [bulkEditForm.products]
  );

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
                <h1 className="mt-2 text-3xl font-bold text-slate-900">Approved Inventory</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Review validated records, export them downstream, or apply bulk updates when
                  needed.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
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
                  placeholder="Search by bin, HU, product…"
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
                <h2 className="text-lg font-semibold text-slate-900">Approved records</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {visibleRecordCount
                    ? `Showing ${visibleRecordCount} ready-for-export records.`
                    : "No approved records match your filters yet."}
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
                  onClick={handleExportSelected}
                  disabled={isExporting}
                  className="inline-flex items-center gap-2 rounded-full border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-600 transition hover:border-emerald-400 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isExporting ? "Exporting…" : "Export Selected"}
                </button>
                <button
                  type="button"
                  onClick={openBulkEditModal}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-emerald-400 hover:text-emerald-500"
                >
                  Bulk Edit
                </button>
                <button
                  type="button"
                  onClick={openDeleteModal}
                  disabled={!selectedIds.length}
                  className="inline-flex items-center gap-2 rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-500 transition hover:border-rose-400 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Delete Selected
                  <img src="/delete.svg" alt="Delete" className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="table-scroll max-h-[65vh]">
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
                    <th className="cursor-pointer px-3 py-3" onClick={() => handleSort("BIN")}>
                      Bin ID {sortIndicator("BIN")}
                    </th>
                    <th className="cursor-pointer px-3 py-3" onClick={() => handleSort("HU")}>
                      Handling Unit {sortIndicator("HU")}
                    </th>
                    <th className="cursor-pointer px-3 py-3" onClick={() => handleSort("PRODUCT")}>
                      Product ID {sortIndicator("PRODUCT")}
                    </th>
                    <th className="cursor-pointer px-3 py-3" onClick={() => handleSort("BATCH")}>
                      Batch {sortIndicator("BATCH")}
                    </th>
                    <th className="cursor-pointer px-3 py-3" onClick={() => handleSort("UOM")}>
                      UOM {sortIndicator("UOM")}
                    </th>
                    <th
                      className="cursor-pointer px-3 py-3"
                      onClick={() => handleSort("QUENTITY")}
                    >
                      Quantity {sortIndicator("QUENTITY")}
                    </th>
                    <th className="px-3 py-3">HU Status</th>
                    <th className="px-3 py-3">Owner</th>
                    <th className="px-3 py-3">Stock Type</th>
                    <th className="px-3 py-3">Party Entitled</th>
                    <th className="px-3 py-3">Packaging Material</th>
                    <th className="px-3 py-3">HU Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {isLoading ? (
                    <tr>
                      <td colSpan={13} className="px-4 py-10 text-center text-slate-500">
                        Loading approved records…
                      </td>
                    </tr>
                  ) : displayRows.length ? (
                    displayRows.map((row, index) => {
                      const rowId = getRowId(row);
                      const isSelected = rowId !== null && selectedIds.includes(rowId);
                      const isExported = Number(readValue(row, "EXPORT")) === 1;
                      const rowAccent = isSelected
                        ? "bg-emerald-50"
                        : isExported
                        ? "bg-emerald-100/60"
                        : "";

                      return (
                        <tr
                          key={`${rowId ?? "row"}-${index}`}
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
                          <td className="px-3 py-2 text-xs font-semibold text-slate-900">
                            {readValue(row, "BIN")}
                          </td>
                          <td className="px-3 py-2 text-xs">{readValue(row, "HU")}</td>
                          <td className="px-3 py-2 text-xs">{readValue(row, "PRODUCT")}</td>
                          <td className="px-3 py-2 text-xs">{readValue(row, "BATCH")}</td>
                          <td className="px-3 py-2 text-xs">{readValue(row, "UOM")}</td>
                          <td className="px-3 py-2 text-xs">{readValue(row, "QUENTITY")}</td>
                          <td className="px-3 py-2 text-xs">{readValue(row, "HU_STATUS")}</td>
                          <td className="px-3 py-2 text-xs">{readValue(row, "OWNER")}</td>
                          <td className="px-3 py-2 text-xs">
                            {readValue(row, "stock_type") || readValue(row, "STOCK_TYPE")}
                          </td>
                          <td className="px-3 py-2 text-xs">
                            {readValue(row, "party_entitled") || readValue(row, "PARTY_ENTITLED")}
                          </td>
                          <td className="px-3 py-2 text-xs">
                            {readValue(row, "packaging_material") ||
                              readValue(row, "PACKAGING_MATERIAL")}
                          </td>
                          <td className="px-3 py-2 text-xs">
                            {readValue(row, "hu_type") || readValue(row, "HU_TYPE")}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={13} className="px-4 py-10 text-center text-slate-500">
                        No approved records found for the current filters.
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
                This permanently removes the selected approved records. Make sure you have exported
                any required data first.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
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
              <h3 className="text-lg font-semibold text-slate-900">Filter approved records</h3>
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
                  .map((field) => {
                    const label =
                      field === "BIN"
                        ? "Bin Id"
                        : field === "HU"
                        ? "Handling Unit"
                        : field === "HU_STATUS"
                        ? "HU Status"
                        : field
                            .replace(/_/g, " ")
                            .replace(/\b\w/g, (c) => c.toUpperCase());
                    return { value: field, label };
                  })}
                onApplyFilters={applyFilters}
                onClearFilters={clearFilters}
              />
            </div>
          </div>
        </div>
      )}

      {isBulkEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm px-4">
      <div className="w-full max-w-3xl space-y-6 rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-slate-900/5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Bulk Edit</h3>
            <p className="text-sm text-slate-500">
              Update shared attributes across the selected approved entries.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsBulkEditOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50"
          >
            <span className="text-base font-semibold">×</span>
          </button>
        </div>

        <section className="rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-4">
          <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
            Selected scope
          </h4>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-slate-500">Warehouses</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {selectedWarehousesSummary.map((value) => (
                  <span
                    key={`warehouse-${value}`}
                    className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-slate-900/5"
                  >
                    {value}
                  </span>
                ))}
                {!selectedWarehousesSummary.length && (
                  <span className="text-xs text-slate-400">None</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Bins</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {selectedBinsSummary.slice(0, 6).map((value) => (
                  <span
                    key={`bin-${value}`}
                    className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-slate-900/5"
                  >
                    {value}
                  </span>
                ))}
                {selectedBinsSummary.length > 6 && (
                  <span className="text-xs text-slate-400">
                    +{selectedBinsSummary.length - 6} more
                  </span>
                )}
                {!selectedBinsSummary.length && <span className="text-xs text-slate-400">None</span>}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Handling units</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {selectedHusSummary.slice(0, 6).map((value) => (
                  <span
                    key={`hu-${value}`}
                    className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-slate-900/5"
                  >
                    {value || "—"}
                  </span>
                ))}
                {selectedHusSummary.length > 6 && (
                  <span className="text-xs text-slate-400">
                    +{selectedHusSummary.length - 6} more
                  </span>
                )}
                {!selectedHusSummary.length && <span className="text-xs text-slate-400">None</span>}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Products</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {selectedProductsSummary.slice(0, 6).map((value) => (
                  <span
                    key={`product-${value}`}
                    className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-slate-900/5"
                  >
                    {value}
                  </span>
                ))}
                {selectedProductsSummary.length > 6 && (
                  <span className="text-xs text-slate-400">
                    +{selectedProductsSummary.length - 6} more
                  </span>
                )}
                {!selectedProductsSummary.length && (
                  <span className="text-xs text-slate-400">None</span>
                )}
              </div>
            </div>
          </div>
        </section>

        <form className="space-y-6" onSubmit={handleBulkEditSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
              Stock type
              <input
                name="stockType"
                type="text"
                value={bulkEditForm.stockType}
                onChange={handleBulkEditChange}
                placeholder="Leave blank to keep current values"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
              HU Type
              <input
                name="huType"
                type="text"
                value={bulkEditForm.huType}
                onChange={handleBulkEditChange}
                placeholder="Example: EURO"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
              Packaging material
              <input
                name="packagingMaterial"
                type="text"
                value={bulkEditForm.packagingMaterial}
                onChange={handleBulkEditChange}
                placeholder="Example: PALLET"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500">
              Owner
              <input
                name="owner"
                type="text"
                value={bulkEditForm.owner}
                onChange={handleBulkEditChange}
                placeholder="Leave blank to keep current owners"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="flex flex-col gap-2 text-xs font-semibold text-slate-500 md:col-span-2">
              Party entitled to dispose
              <input
                name="partyEntitled"
                type="text"
                value={bulkEditForm.partyEntitled}
                onChange={handleBulkEditChange}
                placeholder="Leave blank to keep current values"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
          </div>

          <p className="text-xs text-slate-500">
            Fields you leave empty will keep their current values for each selected record.
          </p>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsBulkEditOpen(false)}
              className="inline-flex items-center justify-center rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-full border border-transparent bg-gradient-to-r from-emerald-500 to-emerald-400 px-6 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-600 hover:to-emerald-500"
            >
              Save changes
            </button>
          </div>
        </form>
      </div>
        </div>
      )}
    </div>
  );
}

export default ViewApproved;

