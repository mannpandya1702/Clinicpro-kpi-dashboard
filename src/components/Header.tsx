import logo from "../assets/clinicpro-logo.png";
import ClientSelect from "./ClientSelect";
import type { Client } from "./ClientSelect";

export default function Header({
  clients,
  selectedClient,
  onClientChange,
}: {
  clients: Client[];
  selectedClient: Client;
  onClientChange: (c: Client) => void;
}) {
  return (
    <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-6 py-4 flex items-center justify-between">
        {/* LEFT: Logo + Title */}
        <div className="flex items-center gap-3">
          <img src={logo} alt="ClinicPro" className="h-8 w-8 rounded-lg object-contain" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">ClinicPro</p>
            <p className="text-xs text-slate-500">KPI Dashboard · Last 30 Days</p>
          </div>
        </div>

        {/* RIGHT: Client Select */}
        <ClientSelect
          clients={clients}
          value={selectedClient}
          onChange={onClientChange}
        />
      </div>
    </header>
  );
}
