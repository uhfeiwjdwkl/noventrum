import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useFinance as useFinanceFlag } from "@/lib/finance/store";

const EMPTY: string[] = [];

function FlagSetting() {
  const on = useFinanceFlag((s) => s.settings.autoFlag ?? true);
  const ignored = useFinanceFlag((s) => s.settings.flagIgnore) ?? EMPTY;
  const update = useFinanceFlag((s) => s.updateSettings);
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="font-medium">Flag possible wrong tickers</div>
        <div className="text-sm text-muted-foreground">
          Flags an asset when a trade price is over 10% away from that day&apos;s market price.
          {ignored.length > 0 && (
            <> Cleared: {ignored.join(", ")}. <button type="button" className="text-primary hover:underline" onClick={() => update({ flagIgnore: [] })}>Restore</button></>
          )}
        </div>
      </div>
      <Switch checked={on} onCheckedChange={(v) => update({ autoFlag: v })} aria-label="Flag possible wrong tickers" />
    </div>
  );
}
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFinance } from "@/lib/finance/store";
import { CurrencyPicker } from "@/components/finance/CurrencyPicker";
import { useKommenszlapfAuth } from "@/lib/kommenszlapfAuth";
import { toast } from "sonner";
import { ImportStatementDialog } from "@/components/finance/ImportStatementDialog";

const TIMEZONES = [
  "UTC", "Australia/Sydney", "Australia/Melbourne", "Australia/Brisbane", "Australia/Adelaide",
  "Australia/Perth", "Pacific/Auckland", "Asia/Tokyo", "Asia/Singapore", "Asia/Hong_Kong",
  "Asia/Shanghai", "Asia/Kolkata", "Asia/Dubai", "Europe/London", "Europe/Dublin",
  "Europe/Paris", "Europe/Berlin", "Europe/Madrid", "Europe/Rome", "Europe/Zurich",
  "Europe/Stockholm", "Europe/Moscow", "Africa/Johannesburg", "America/Sao_Paulo",
  "America/New_York", "America/Toronto", "America/Chicago", "America/Denver",
  "America/Los_Angeles", "America/Vancouver", "Pacific/Honolulu",
];

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Noventrum" },
      { name: "description", content: "Set your default currency, timezone, notification preferences and manage your Noventrum data." },
      { property: "og:title", content: "Settings — Noventrum" },
      { property: "og:description", content: "Default currency, timezone, alerts and data controls for your Noventrum finances." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const resetAll = useFinance((s) => s.resetAll);
  const baseCurrency = useFinance((s) => s.settings.baseCurrency);
  const setBaseCurrency = useFinance((s) => s.setBaseCurrency);
  const rebasing = useFinance((s) => s.rebasing);
  const settings = useFinance((s) => s.settings);
  const updateSettings = useFinance((s) => s.updateSettings);
  const { user } = useKommenszlapfAuth();
  const [timezone, setTimezone] = useState(
    settings.timezone ?? "UTC",
  );
  const [profileName, setProfileName] = useState(settings.profileName ?? "");
  const [profileEmail, setProfileEmail] = useState(settings.profileEmail ?? "");
  useEffect(() => { setTimezone(settings.timezone ?? "UTC"); }, [settings.timezone]);
  useEffect(() => { setProfileName(settings.profileName ?? ""); }, [settings.profileName]);
  useEffect(() => { setProfileEmail(settings.profileEmail ?? ""); }, [settings.profileEmail]);

  async function changeBase(code: string) {
    if (code === baseCurrency) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Change your default currency to ${code}? Every trade will be re-valued using historical exchange rates. This can take a moment.`,
      )
    )
      return;
    const t = toast.loading(`Re-basing everything to ${code}…`);
    try {
      await setBaseCurrency(code);
      toast.success(`Default currency is now ${code}`, { id: t });
    } catch {
      toast.error("Couldn't change the currency. Please try again.", { id: t });
    }
  }

  function handleReset() {
    if (typeof window !== "undefined" && !window.confirm("Delete ALL accounts, transactions, holdings, budgets and goals? This cannot be undone.")) return;
    resetAll();
    toast.success("All data cleared");
  }

  function exportData() {
    const state = useFinance.getState();
    const data = {
      accounts: state.accounts,
      transactions: state.transactions,
      holdings: state.holdings,
      trades: state.trades,
      budgets: state.budgets,
      goals: state.goals,
      dividends: state.dividends,
      properties: state.properties,
      physicalAssets: state.physicalAssets,
      incomeSources: state.incomeSources,
      recurringRules: state.recurringRules,
      watchlist: state.watchlist.map(({ symbol, name }) => ({ symbol, name })),
      assetMeta: state.assetMeta,
      settings: state.settings,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `noventrum-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell title="Settings" subtitle="Preferences, profile and data.">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <h2 className="font-semibold mb-1">Profile</h2>
          <p className="text-sm text-muted-foreground">Basic account information.</p>
        </div>
        <Card className="p-6 lg:col-span-2 gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {!user && (
              <>
                <div><Label>Name</Label><Input value={profileName} onChange={(e) => setProfileName(e.target.value)} placeholder="Your name" className="mt-1.5" /></div>
                <div><Label>Email</Label><Input type="email" value={profileEmail} onChange={(e) => setProfileEmail(e.target.value)} placeholder="you@example.com" className="mt-1.5" /></div>
              </>
            )}
            <div><Label>Default currency</Label>
              <div className="mt-1.5">
                <CurrencyPicker value={baseCurrency} onChange={changeBase} />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {rebasing
                  ? "Recalculating your ledger at historical rates…"
                  : "All balances, holdings and returns are reported in this currency."}
              </p>
            </div>

            <div>
              <Label>Timezone</Label>
              <Select value={timezone} onValueChange={setTimezone}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {TIMEZONES.map((tz) => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {user && (
            <p className="text-xs text-muted-foreground">
              Signed in as {user.email} — name and email are managed in your Kommenszlapf account.
            </p>
          )}
          <div><Button onClick={() => { updateSettings({ timezone, ...(!user ? { profileName: profileName.trim(), profileEmail: profileEmail.trim() } : {}) }); toast.success("Preferences saved"); }}>Save changes</Button></div>
        </Card>

        <Separator className="lg:col-span-3" />

        <div className="lg:col-span-1">
          <h2 className="font-semibold mb-1">Preferences</h2>
          <p className="text-sm text-muted-foreground">Appearance and notifications.</p>
        </div>
        <Card className="p-6 lg:col-span-2 gap-4">
          <div className="flex items-center justify-between gap-4">
            <div><div className="font-medium">Weekly summary email</div><div className="text-sm text-muted-foreground">Email summaries are not available yet.</div></div>
            <Switch checked={false} disabled aria-label="Weekly summary email" />
          </div>
          {([
            ["Budget alerts", "Notify me when I'm nearing a limit", "budgetAlerts"],
            ["Large transactions", "Alert for transactions over $500", "largeTransactionAlerts"],
            ["Investment updates", "Notify me of daily moves over 10%", "investmentAlerts"],
          ] as const).map(([t, d, key]) => (
            <div key={key} className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">{t}</div>
                <div className="text-sm text-muted-foreground">{d}</div>
              </div>
              <Switch checked={settings[key] ?? true} onCheckedChange={(on) => updateSettings({ [key]: on })} aria-label={t} />
            </div>
          ))}
          <FlagSetting />
        </Card>

        <Separator className="lg:col-span-3" />

        <div className="lg:col-span-1">
          <h2 className="font-semibold mb-1">Data</h2>
          <p className="text-sm text-muted-foreground">Export or reset your data. Everything is stored locally on this device.</p>
        </div>
        <Card className="p-6 lg:col-span-2 flex flex-wrap gap-3">
          <ImportStatementDialog />
          <Button variant="outline" onClick={exportData}>Export all data (JSON)</Button>
          <Button variant="destructive" onClick={handleReset}>Delete all data</Button>
        </Card>
      </div>
    </AppShell>
  );
}
