import { useState } from "react";
import { useFormik } from "formik";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import AssetCard from "../../components/assetCard/AssetCard";
import cardStyles from "../../styles/cards.module.css";
import formStyles from "../../styles/forms.module.css";

const ASSET_TYPES = [
  "Bank Account",
  "Mutual Funds",
  "Stocks",
  "Gold",
  "Real Estate",
];

export default function NetWorth() {
  const { t } = useTranslation();
  const { requestWithAuth } = useAuth();
  const { assets, refreshFinanceData } = useFinance();

  const [editingAsset, setEditingAsset] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState(null);

  const validate = (values) => {
    const errors = {};

    if (!values.type) {
      errors.type = t("validation.selectAssetType");
    } else if (!ASSET_TYPES.includes(values.type)) {
      errors.type = t("validation.selectAssetType");
    }

    const numericValue = Number(values.currentValue);
    if (
      values.currentValue === "" ||
      values.currentValue === null ||
      !Number.isFinite(numericValue)
    ) {
      errors.currentValue = t("validation.enterValidAmount");
    } else if (editingAsset ? numericValue < 0 : numericValue <= 0) {
      errors.currentValue = editingAsset
        ? t("validation.cannotBeNegative")
        : t("validation.amountGreaterThanZero");
    }

    if (values.institution && values.institution.length > 100) {
      errors.institution = t("validation.maxChars100");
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
              ? t("netWorth.updatedSuccess")
              : t("netWorth.addedSuccess"),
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
        setBanner({ type: "success", text: t("netWorth.deletedSuccess") });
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
      <div className={cardStyles.cardGrid}>
        {assets.length === 0 ? (
          <p className={cardStyles.emptyNotice}>{t("netWorth.empty")}</p>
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

      <div className={formStyles.formCard}>
        <h2 className={formStyles.formTitle}>
          {editingAsset ? t("netWorth.updateTitle") : t("netWorth.title")}
        </h2>
        <form className={formStyles.form} onSubmit={formik.handleSubmit}>
          {banner && (
            <div
              className={`${formStyles.banner} ${
                banner.type === "error"
                  ? formStyles.bannerError
                  : formStyles.bannerSuccess
              }`}
            >
              {banner.text}
            </div>
          )}

          <div className={formStyles.formGroup}>
            <label htmlFor="type" className={formStyles.label}>
              {t("netWorth.assetType")}
            </label>
            <select
              id="type"
              name="type"
              className={formStyles.select}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.type}
            >
              <option value="" disabled>
                {t("netWorth.selectAssetType")}
              </option>
              {ASSET_TYPES.map((assetType) => (
                <option key={assetType} value={assetType}>
                  {t(`dashboard.${assetType}`, { defaultValue: assetType })}
                </option>
              ))}
            </select>
            {formik.touched.type && formik.errors.type && (
              <div className={formStyles.fieldError}>{formik.errors.type}</div>
            )}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="currentValue" className={formStyles.label}>
              {editingAsset
                ? t("netWorth.updatedValue")
                : t("netWorth.amountToAdd")}
            </label>
            <input
              id="currentValue"
              name="currentValue"
              className={formStyles.input}
              type="number"
              placeholder={t("netWorth.assetValuePlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.currentValue}
            />
            {formik.touched.currentValue && formik.errors.currentValue && (
              <div className={formStyles.fieldError}>
                {formik.errors.currentValue}
              </div>
            )}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="institution" className={formStyles.label}>
              {t("netWorth.holdingInstitution")}
            </label>
            <input
              id="institution"
              name="institution"
              className={formStyles.input}
              type="text"
              placeholder={t("netWorth.holdingPlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.institution}
            />
            {formik.touched.institution && formik.errors.institution && (
              <div className={formStyles.fieldError}>
                {formik.errors.institution}
              </div>
            )}
          </div>

          <button
            type="submit"
            className={formStyles.primaryBtn}
            disabled={formik.isSubmitting}
          >
            {formik.isSubmitting
              ? t("common.saving")
              : editingAsset
                ? t("common.saveChanges")
                : t("netWorth.submitButton")}
          </button>

          {editingAsset && (
            <button
              type="button"
              className={formStyles.secondaryBtn}
              onClick={() => {
                setEditingAsset(null);
                setBanner(null);
              }}
            >
              {t("common.cancelEdit")}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
