import { useTranslation } from "react-i18next";

export default function App() {
  const { t } = useTranslation();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <section className="mx-auto flex max-w-3xl flex-col gap-4 px-6 py-16">
        <h1 className="text-3xl font-semibold">{t("app.title")}</h1>
        <p className="text-slate-600">{t("app.description")}</p>
      </section>
    </main>
  );
}
