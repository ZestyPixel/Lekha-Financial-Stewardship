import "./NetWorth.css";
import { useState } from "react";
import { useFormik } from "formik";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import AssetCard from "../../components/assetCard/AssetCard";

const ASSET_TYPES = [
  "Bank Account",
  "Mutual Funds",
  "Stocks",
  "Gold",
  "Real Estate",
];

export default function NetWorth() {
  const { requestWithAuth } = useAuth();
  const { assets, refreshFinanceData } = useFinance();

  const [editingAsset, setEditingAsset] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState(null);

  const validate = (values) => {
    const errors = {};

    if (!values.type) {
      errors.type = "Please select an asset type";
    } else if (!ASSET_TYPES.includes(values.type)) {
      errors.type = "Invalid asset type";
    }

    const numericValue = Number(values.currentValue);
    if (
      values.currentValue === "" ||
      values.currentValue === null ||
      !Number.isFinite(numericValue)
    ) {
      errors.currentValue = "Enter a valid asset value";
    } else if (editingAsset ? numericValue < 0 : numericValue <= 0) {
      errors.currentValue = editingAsset
        ? "Value cannot be negative"
        : "Amount must be greater than 0";
    }

    if (values.institution && values.institution.length > 100) {
      errors.institution = "Must be 100 characters or less";
    }

    return errors;
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      type: editingAsset?.type ?? "",
      currentValue: editingAsset?.currentValue ?? "",
      institution: editingAsset?.institution ?? "",
    },
    validate,
    onSubmit: async (values, { resetForm, setSubmitting }) => {
      setBanner(null);
      try {
        const payload = {
          type: values.type,
          currentValue: Number(values.currentValue),
          ...(values.institution?.trim()
            ? { institution: values.institution.trim() }
            : {}),
        };

        const url = editingAsset ? `/assets/${editingAsset._id}` : "/addasset";
        const method = editingAsset ? "PUT" : "POST";

        const response = await requestWithAuth(url, {
          method,
          body: JSON.stringify(payload),
        });
        const result = await response.json();

        if (response.ok && result.success) {
          await refreshFinanceData();
          setEditingAsset(null);
          resetForm();
          setBanner({
            type: "success",
            text: editingAsset
              ? "Asset updated successfully."
              : "Asset added successfully.",
          });
        } else {
          setBanner({
            type: "error",
            text: result.error || "Failed to save asset.",
          });
        }
      } catch (error) {
        console.error("Save asset failed:", error);
        setBanner({ type: "error", text: "Failed to save asset." });
      } finally {
        setSubmitting(false);
      }
    },
  });

  async function handleDelete(id) {
    if (!id) return;
    setBusyId(id);
    setBanner(null);
    try {
      const response = await requestWithAuth(`/assets/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (response.ok && result.success) {
        if (editingAsset?._id === id) {
          setEditingAsset(null);
        }
        await refreshFinanceData();
        setBanner({ type: "success", text: "Asset deleted." });
      } else {
        setBanner({
          type: "error",
          text: result.error || "Failed to delete asset.",
        });
      }
    } catch (error) {
      console.error("Delete asset failed:", error);
      setBanner({ type: "error", text: "Failed to delete asset." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="card-container">
        {assets.length === 0 ? (
          <p style={{ opacity: 0.75, padding: "1rem" }}>
            No assets recorded yet. Add your first asset below.
          </p>
        ) : (
          assets.map((el, idx) => (
            <AssetCard
              key={el._id || `${el.type}-${idx}`}
              id={el._id}
              Type={el.type}
              Value={el.currentValue}
              HeldBy={el.institution}
              busy={busyId === el._id}
              onEdit={() => {
                setBanner(null);
                setEditingAsset(el);
              }}
              onDelete={() => handleDelete(el._id)}
            />
          ))
        )}
      </div>

      <div className="box">
        <div className="login-title">
          {editingAsset ? "Update Asset" : "Add Asset"}
        </div>
        <form className="login-box" onSubmit={formik.handleSubmit}>
          {banner && (
            <div
              className={`form-banner ${
                banner.type === "error"
                  ? "form-banner-error"
                  : "form-banner-success"
              }`}
            >
              {banner.text}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="type" className="email-and-password">
              Asset Type:
            </label>
            <select
              id="type"
              name="type"
              className="email-bar"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.type}
            >
              <option value="" disabled>
                Select asset type
              </option>
              {ASSET_TYPES.map((assetType) => (
                <option key={assetType} value={assetType}>
                  {assetType}
                </option>
              ))}
            </select>
            {formik.touched.type && formik.errors.type && (
              <div className="error">{formik.errors.type}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="currentValue" className="email-and-password">
              {editingAsset ? "Updated Value (₹):" : "Amount to Add (₹):"}
            </label>
            <input
              id="currentValue"
              name="currentValue"
              className="email-bar"
              type="number"
              placeholder="Enter asset value (Ex: 20000)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.currentValue}
            />
            {formik.touched.currentValue && formik.errors.currentValue && (
              <div className="error">{formik.errors.currentValue}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="institution" className="email-and-password">
              Holding Institution:
            </label>
            <input
              id="institution"
              name="institution"
              className="email-bar"
              type="text"
              placeholder="Ex: HDFC Bank, Zerodha, Personal"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.institution}
            />
            {formik.touched.institution && formik.errors.institution && (
              <div className="error">{formik.errors.institution}</div>
            )}
          </div>

          <button
            type="submit"
            className="sign-up"
            disabled={formik.isSubmitting}
          >
            {formik.isSubmitting
              ? "Saving..."
              : editingAsset
                ? "Save Changes"
                : "Add Asset"}
          </button>

          {editingAsset && (
            <button
              type="button"
              className="form-secondary-btn"
              onClick={() => {
                setEditingAsset(null);
                setBanner(null);
              }}
            >
              Cancel Edit
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
