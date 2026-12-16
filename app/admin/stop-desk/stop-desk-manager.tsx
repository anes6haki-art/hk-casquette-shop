"use client";

import { useState } from "react";
import {
  COMMUNES_BY_WILAYA,
  DEFAULT_STOP_DESK_COMMUNE_KEYS,
  getCommuneLabelAr,
  getStopDeskChefLieu,
  getWilayaLabelAr,
  WILAYAS,
} from "@/lib/store-data";
import { saveStopDeskCommunesAction } from "./actions";

const AVAILABILITY_NOTE = "متوفر مكتب Stop Desk";

export default function StopDeskManager({
  stopDeskCommuneKeys: initialKeys,
}: {
  stopDeskCommuneKeys: string[];
}) {
  const [wilaya, setWilaya] = useState<string>(WILAYAS[0]);
  const [communeKeys, setCommuneKeys] = useState(initialKeys);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const communes = COMMUNES_BY_WILAYA[wilaya] ?? [];
  const enabledCount = communes.filter((commune) => communeKeys.includes(`${wilaya}|${commune}`)).length;

  function toggleCommune(commune: string) {
    const key = `${wilaya}|${commune}`;
    setCommuneKeys((current) => current.includes(key)
      ? current.filter((value) => value !== key)
      : [...current, key]);
    setSuccess(null);
  }

  async function save() {
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    try {
      const result = await saveStopDeskCommunesAction(communeKeys);
      if (result.error) {
        setError(result.error);
        return;
      }
      setSuccess("تم حفظ بلديات التوصيل إلى المكتب.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "تعذر حفظ الإعدادات.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="admin-table-card stop-desk-manager" aria-labelledby="stop-desk-title">
      <div className="admin-table-heading">
        <div>
          <h2 id="stop-desk-title">البلديات حسب الولاية</h2>
          <p>فعّلوا المكتب للبلديات التي تستقبل طلبات Stop Desk.</p>
        </div>
        <span className="admin-order-count">{enabledCount} / {communes.length}</span>
      </div>
      <div className="stop-desk-toolbar">
        <label className="product-field">
          <span>الولاية</span>
          <select value={wilaya} onChange={(event) => setWilaya(event.currentTarget.value)}>
            {WILAYAS.map((name) => (
              <option value={name} key={name}>{getWilayaLabelAr(name)}</option>
            ))}
          </select>
        </label>
        <button
          className="stop-desk-centres-button"
          type="button"
          disabled={isSaving}
          onClick={() => {
            setCommuneKeys([...DEFAULT_STOP_DESK_COMMUNE_KEYS]);
            setSuccess(null);
            setError(null);
          }}
        >
          تحديد مقرات الولايات فقط
        </button>
      </div>
      <p className="stop-desk-centre-hint">
        مقر هذه الولاية: {getCommuneLabelAr(getStopDeskChefLieu(wilaya), wilaya)}
      </p>
      <div className="stop-desk-commune-list" aria-label={`بلديات ${getWilayaLabelAr(wilaya)}`}>
        {communes.map((commune) => {
          const isEnabled = communeKeys.includes(`${wilaya}|${commune}`);
          return (
            <label className="stop-desk-commune-option" key={commune}>
              <input
                type="checkbox"
                checked={isEnabled}
                disabled={isSaving}
                onChange={() => toggleCommune(commune)}
              />
              <span>{getCommuneLabelAr(commune, wilaya)}</span>
              {commune === getStopDeskChefLieu(wilaya) && <small>مقر الولاية</small>}
              <span className="stop-desk-option-state">{isEnabled ? AVAILABILITY_NOTE : "غير متوفر"}</span>
            </label>
          );
        })}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="admin-success-message" role="status">{success}</p>}
      <div className="stop-desk-save-row">
        <button className="admin-primary-button" type="button" onClick={() => void save()} disabled={isSaving}>
          {isSaving ? "جارٍ الحفظ…" : "حفظ البلديات"}
        </button>
        <span>الإعدادات المحفوظة تطبق فوراً على الطلبات الجديدة.</span>
      </div>
    </section>
  );
}