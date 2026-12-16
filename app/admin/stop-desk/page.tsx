import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { getStorefrontSettings } from "@/lib/storefront-settings";
import StopDeskManager from "./stop-desk-manager";

export const instant = false;

export default async function StopDeskSettingsPage() {
  await connection();
  if (!(await hasAdminSession())) redirect("/admin/login");
  const settings = await getStorefrontSettings();

  return (
    <main className="admin-page">
      <header className="admin-header">
        <Link className="shop-brand admin-shop-brand" href="/"><span className="shop-brand-mark">HK</span><span>متجر HK للقبعات</span></Link>
        <nav className="admin-header-links" aria-label="التنقل في الإدارة">
          <Link href="/admin">الطلبات والتوصيل</Link>
          <Link href="/admin/products">المنتجات</Link>
          <Link href="/admin/stop-desk" aria-current="page">بلديات Stop Desk</Link>
        </nav>
        <Link className="admin-logout-button" href="/admin">العودة إلى لوحة التحكم</Link>
      </header>
      <section className="admin-content products-content">
        <div className="admin-page-heading">
          <div>
            <span className="admin-eyebrow">إعدادات التوصيل</span>
            <h1>بلديات Stop Desk<span>.</span></h1>
            <p>حددوا البلديات التي يتوفر فيها الاستلام من مكتب DHD.</p>
          </div>
          <span className="admin-order-count">{settings.stopDeskCommuneKeys.length} بلدية مفعّلة</span>
        </div>
        <StopDeskManager stopDeskCommuneKeys={settings.stopDeskCommuneKeys} />
      </section>
    </main>
  );
}