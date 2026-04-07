import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import Sidebar from "./Sidebar";
import { API_BASE_URL } from "../utils/api";

const DEFAULT_LABELS = {
  bin: "Bin",
  handlingUnit: "Handling Unit",
  product: "Product",
  batch: "Batch",
  quantity: "Quantity",
  uom: "UOM",
};

function Customize() {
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
  const [selectedWarehouse, setSelectedWarehouse] = useState("a");
  const [customRows, setCustomRows] = useState([]);
  const [uomText, setUomText] = useState("");
  const [uomTags, setUomTags] = useState([]);
  const [notification, setNotification] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);

  const [formData, setFormData] = useState(DEFAULT_LABELS);
  const [checkedFields, setCheckedFields] = useState({
    bin: true,
    handlingUnit: false,
    product: true,
    batch: false,
    quantity: true,
    uom: true,
  });

  const requiredFields = useMemo(() => ["bin", "product", "quantity", "uom"], []);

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

  const updateWarehouseData = async (warehouseValue) => {
    if (warehouseValue === "a") {
      setCustomRows([]);
      setUomText("");
      setUomTags([]);
      setFormData(DEFAULT_LABELS);
      setCheckedFields({
        bin: true,
        handlingUnit: false,
        product: true,
        batch: false,
        quantity: true,
        uom: true,
      });
      return;
    }

    setIsLoadingData(true);
    try {
      const [customResponse, uomResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/custom/entered`, {
          params: { org_id: orgId, warehouse: warehouseValue },
        }),
        axios.get(`${API_BASE_URL}/custom/uom`, {
          params: { org_id: orgId, warehouse: warehouseValue },
        }),
      ]);

      const customData = Array.isArray(customResponse.data) ? customResponse.data : [];
      setCustomRows(customData);

      if (customData.length) {
        const nextFormData = { ...DEFAULT_LABELS };
        const nextChecked = { ...checkedFields };

        customData.forEach((item) => {
          const key = item.FIELD_KEY ?? item.field_key ?? "";
          const label = item.EDITED_NAME ?? item.edited_name ?? "";
          const status = item.STATUS ?? item.status ?? "0";

          if (key && label) {
            const lowerKey = key.toLowerCase();
            if (nextFormData[lowerKey] !== undefined) {
              nextFormData[lowerKey] = label;
            }
            if (nextChecked[lowerKey] !== undefined) {
              nextChecked[lowerKey] = status === "1";
            }
          }
        });

        setFormData(nextFormData);
        setCheckedFields(nextChecked);
      } else {
        setFormData(DEFAULT_LABELS);
        setCheckedFields({
          bin: true,
          handlingUnit: false,
          product: true,
          batch: false,
          quantity: true,
          uom: true,
        });
      }

      const uomList = Array.isArray(uomResponse.data) ? uomResponse.data : [];
      const tags = uomList.map((item) => item.UOM ?? item.uom).filter(Boolean);
      setUomTags(tags);
      setUomText(tags.join(", "));
    } catch (error) {
      console.error(error);
      setNotification({
        type: "error",
        message: "Unable to load customization data for the selected warehouse.",
      });
      setCustomRows([]);
      setUomTags([]);
      setUomText("");
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    updateWarehouseData(selectedWarehouse);
  }, [selectedWarehouse]);

  const handleWarehouseChange = (event) => {
    setSelectedWarehouse(event.target.value);
  };

  const handleTagInputChange = (event) => {
    const value = event.target.value;
    const tags = value
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    setUomText(value);
    setUomTags(tags);
  };

  const removeTag = (target) => {
    const updated = uomTags.filter((tag) => tag !== target);
    setUomTags(updated);
    setUomText(updated.join(", "));
  };

  const handleFormFieldChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFieldToggleChange = (event) => {
    const { name, checked } = event.target;
    setCheckedFields((prev) => ({ ...prev, [name]: checked }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (selectedWarehouse === "a") {
      setNotification({ type: "warning", message: "Select a warehouse before saving changes." });
      return;
    }

    if (!uomTags.length) {
      setNotification({
        type: "warning",
        message: "Add at least one UOM to continue.",
      });
      return;
    }

    const missingLabel = Object.entries(formData).find(
      ([key, value]) => (!value || !value.trim()) && checkedFields[key]
    );

    if (missingLabel) {
      setNotification({
        type: "warning",
        message: `Provide a label for ${missingLabel[0]} or uncheck it.`,
      });
      return;
    }

    const disabledRequired = requiredFields.find((field) => !checkedFields[field]);
    if (disabledRequired) {
      setNotification({
        type: "warning",
        message: `Field “${DEFAULT_LABELS[disabledRequired]}” is required and cannot be disabled.`,
      });
      return;
    }

    try {
      setIsSubmitting(true);
      await Promise.all([
        axios.post(`${API_BASE_URL}/custom`, {
          params: {
            org_id: orgId,
            warehouse: selectedWarehouse,
            formData,
            checkedFields,
          },
        }),
        axios.post(`${API_BASE_URL}/uom`, {
          params: {
            org_id: orgId,
            warehouse: selectedWarehouse,
            tags: uomTags,
          },
        }),
      ]);

      setNotification({
        type: "success",
        message: "Customization saved successfully.",
      });
      updateWarehouseData(selectedWarehouse);
    } catch (error) {
      console.error(error);
      setNotification({
        type: "error",
        message: "Unable to save your changes. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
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
                <h1 className="mt-2 text-3xl font-bold text-slate-900">Customize Stock Count</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Tailor field labels and UOM options per warehouse so floor teams see meaningful
                  terminology.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-100"
                  href="https://toshif1234.github.io/I-ET/stocksnap/help/#customization"
                  target="_blank"
                  rel="noreferrer"
                >
                  <img src="/info.svg" alt="Help" className="h-5 w-5" />
                </a>
                <button
                  type="button"
                  onClick={() => updateWarehouseData(selectedWarehouse)}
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
                  onChange={handleWarehouseChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="a">Select warehouse</option>
                  {warehouseOptions.map((item, index) => (
                    <option value={item.warehouse} key={`${item.warehouse}-${index}`}>
                      {item.warehouse}
                    </option>
                  ))}
                </select>
              </label>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Status
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {selectedWarehouse === "a" ? "Select warehouse" : "Ready"}
                </p>
                <p className="text-xs text-slate-500">Fields update instantly after saving.</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Active fields
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {Object.values(checkedFields).filter(Boolean).length}
                </p>
                <p className="text-xs text-slate-500">Mandatory fields stay enabled by default.</p>
              </div>
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <div className="rounded-3xl bg-white/95 p-6 shadow-lg ring-1 ring-slate-900/5">
                <h2 className="text-lg font-semibold text-slate-900">Unit of Measure</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Provide a comma-separated list. Each UOM appears as an option during data entry.
                </p>
                <textarea
                  className="mt-4 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                  rows={3}
                  value={uomText}
                  onChange={handleTagInputChange}
                  placeholder="Example: EA, BOX, CASE"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  {uomTags.length ? (
                    uomTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="text-emerald-500 transition hover:text-emerald-700"
                        >
                          ×
                        </button>
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-400">No UOM values yet.</span>
                  )}
                </div>
              </div>

              <div className="rounded-3xl bg-white/95 p-6 shadow-lg ring-1 ring-slate-900/5">
                <div className="table-shell__toolbar mb-4">
                  <div>
                    <h2>Customized Labels</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {isLoadingData
                        ? "Loading latest configuration…"
                        : customRows.length
                        ? `Configured labels for ${customRows.length} fields.`
                        : "No saved customization for this warehouse yet."}
                    </p>
                  </div>
                </div>
                {customRows.length ? (
                  <div className="table-scroll max-h-64">
                    <table className="min-w-full divide-y divide-slate-100 text-sm">
                      <thead className="bg-slate-50/90 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Field</th>
                          <th className="px-4 py-3">Label</th>
                          <th className="px-4 py-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {customRows.map((item) => (
                          <tr key={`${item.FIELD_KEY}-${item.EDITED_NAME}`}>
                            <td className="px-4 py-2 text-sm font-medium text-slate-500">
                              {item.FIELD_KEY ?? item.field_key ?? "-"}
                            </td>
                            <td className="px-4 py-2 text-sm font-semibold text-slate-900">
                              {item.EDITED_NAME ?? item.edited_name ?? "-"}
                            </td>
                            <td className="px-4 py-2 text-center">
                              <span
                                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                                  (item.STATUS ?? item.status) === "1"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-slate-200 text-slate-600"
                                }`}
                              >
                                {(item.STATUS ?? item.status) === "1" ? "Active" : "Inactive"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    Customize labels using the form and save to see them listed here.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-3xl bg-white/95 p-6 shadow-lg ring-1 ring-slate-900/5">
              <h2 className="text-lg font-semibold text-slate-900">Field Labels</h2>
              <p className="mt-1 text-sm text-slate-500">
                Rename or hide fields to match your operational language. Required fields stay
                active.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {Object.keys(DEFAULT_LABELS).map((fieldKey) => {
                  const labelText = DEFAULT_LABELS[fieldKey];
                  const isRequired = requiredFields.includes(fieldKey);
                  const inputId = `${fieldKey}-label`;
                  const checkboxId = `${fieldKey}-toggle`;

                  return (
                    <div
                      key={fieldKey}
                      className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor={inputId}
                          className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400"
                        >
                          {labelText}
                          {isRequired && (
                            <span className="ml-1 text-emerald-500" aria-hidden="true">
                              *
                            </span>
                          )}
                        </label>
                        <input
                          id={inputId}
                          name={fieldKey}
                          type="text"
                          value={formData[fieldKey]}
                          onChange={handleFormFieldChange}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                        />
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                          Visible
                        </span>
                        <input
                          id={checkboxId}
                          name={fieldKey}
                          type="checkbox"
                          checked={checkedFields[fieldKey]}
                          onChange={handleFieldToggleChange}
                          disabled={isRequired}
                          className="h-5 w-5 rounded border-slate-300 text-emerald-500 focus:ring-emerald-400 disabled:cursor-not-allowed"
                        />
                      </div>
                    </div>
                  );
                })}

                <button
                  type="submit"
                  disabled={isSubmitting || selectedWarehouse === "a"}
                  className="inline-flex items-center justify-center rounded-full border border-transparent bg-gradient-to-r from-emerald-500 to-emerald-400 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-600 hover:to-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Saving…" : "Save Customization"}
                </button>
              </form>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Customize;
