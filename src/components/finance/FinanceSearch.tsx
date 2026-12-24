import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useFinance } from "@/lib/finance/store";
import { AccountDialog } from "./AccountDialog";
import { HoldingDialog } from "./HoldingDialog";

/** Search user records and open their real ledgers rather than a placeholder input. */
export function FinanceSearch() {
  const accounts = useFinance((s) => s.accounts);
  const holdings = useFinance((s) => s.holdings);
  const transactions = useFinance((s) => s.transactions);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [symbol, setSymbol] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const matches = q ? [
    ...accounts.filter((a) => `${a.name} ${a.institution}`.toLowerCase().includes(q)).map((a) => ({ key: `a:${a.id}`, label: a.name, detail: "Account", accountId: a.id, symbol: null })),
    ...holdings.filter((h) => `${h.symbol} ${h.name}`.toLowerCase().includes(q)).map((h) => ({ key: `h:${h.id}`, label: h.symbol, detail: h.name, accountId: null, symbol: h.symbol })),
    ...transactions.filter((t) => accounts.some((a) => a.id === t.accountId) && `${t.merchant} ${t.category} ${t.notes ?? ""}`.toLowerCase().includes(q)).slice(0, 8).map((t) => ({ key: `t:${t.id}`, label: t.merchant, detail: `${t.date} · ${accounts.find((a) => a.id === t.accountId)?.name}`, accountId: t.accountId, symbol: null })),
  ].slice(0, 12) : [];
  function pick(index: number) {
    const match = matches[index];
    if (!match) return;
    setAccountId(match.accountId);
    setSymbol(match.symbol);
    setFocused(false);
    setQuery("");
  }
  return (
    <div className="relative w-full" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}>
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input aria-label="Search finances" placeholder="Search transactions, tickers, accounts…" className="h-9 border-transparent bg-muted/40 pl-9" value={query}
        onFocus={() => setFocused(true)} onChange={(e) => { setQuery(e.target.value); setActive(0); setFocused(true); }}
        onKeyDown={(e) => {
          if (e.key === "Escape") { setFocused(false); return; }
          if (!focused || !matches.length) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length); }
          if (e.key === "Enter") { e.preventDefault(); pick(active); }
        }} />
      {focused && q && <div className="absolute left-0 right-0 z-50 mt-1 max-h-80 overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-lg">
        {matches.length ? matches.map((m, i) => <Button key={m.key} type="button" variant="ghost" className={`h-auto w-full justify-start whitespace-normal px-3 py-2 text-left ${active === i ? "bg-accent" : ""}`} onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => pick(i)}>
          <span className="min-w-0"><span className="block truncate">{m.label}</span><span className="block truncate text-xs font-normal text-muted-foreground">{m.detail}</span></span>
        </Button>) : <p className="px-3 py-2 text-sm text-muted-foreground">No matching finances.</p>}
      </div>}
      <AccountDialog accountId={accountId} open={Boolean(accountId)} onOpenChange={(o) => { if (!o) setAccountId(null); }} />
      <HoldingDialog symbol={symbol} open={Boolean(symbol)} onOpenChange={(o) => { if (!o) setSymbol(null); }} />
    </div>
  );
}