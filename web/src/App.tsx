import { useEffect, useMemo, useState } from "react";
import { runScenarios } from "../../rollup/src/scenarios";
import { BarChart, Card, Donut, Cta, Features, Footer, Hero, Kpi, Navbar, SectionHead, Split, Steps, Shell, Flow } from "./chrome";

const ROLLUP = "veilbooks-rail";
const B = "/chain/qorechain/rdk/v1";
const short = (s: string) => (s.length > 18 ? `${s.slice(0, 10)}…${s.slice(-6)}` : s);

interface Rollup { status: string; creator: string; settlement_mode: string; execution_vm: string; challenge_window_sec: string; deposit_pool: string }
interface Batch { batch_index: string; state_root: string; prev_state_root: string; tx_count: string; status: string; withdrawals_root: string }

export function App() {
  const [rollup, setRollup] = useState<Rollup | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [error, setError] = useState("");
  const results = useMemo(() => runScenarios(), []);

  useEffect(() => {
    (async () => {
      try {
        const r = (await (await fetch(`${B}/rollup/${ROLLUP}`)).json()) as { rollup: Rollup };
        const b = (await (await fetch(`${B}/batches/${ROLLUP}`)).json()) as { batches: Batch[] };
        setRollup(r.rollup);
        setBatches([...b.batches].sort((x, y) => Number(x.batch_index) - Number(y.batch_index)));
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, []);

  // Each batch must start from the state root of the batch before it. Anyone can check this from public data.
  const links = batches.map((b, i) => (i === 0 ? null : b.prev_state_root === batches[i - 1]!.state_root));
  const allLinked = links.every((l) => l !== false);

  const passed = results.filter((r) => r.pass).length;
  const finalized = batches.filter((b) => b.status === "finalized").length;
  const entries = batches.reduce((n, b) => n + Number(b.tx_count), 0);
  const deposited = rollup ? Number(rollup.deposit_pool) / 1e6 : 0;
  const loaded = rollup !== null;

  const isApp = typeof window !== "undefined" && window.location.pathname.startsWith("/app");
  return (
    <>
      {!isApp && (
      <Navbar
          kind="rail"
          name="Veilbooks Rail"
          items={[{ label: "Features", href: "#features" }, { label: "How it works", href: "#how" }]}
          cta={isApp ? undefined : { label: "Dashboard", href: "/app" }}
        />
      )}
      <Shell isApp={isApp} name="Veilbooks Rail" items={[{ label: "Dashboard", href: "#dashboard", icon: "chart" }, { label: "Batches", href: "#batches", icon: "layers" }, { label: "Watchtower", href: "#watchtower", icon: "search" }]} resources={[["Threat model", "https://github.com/ayushsingh82/veilbooks-rail/blob/main/THREAT_MODEL.md"], ["Testnet run", "https://github.com/ayushsingh82/veilbooks-rail#live-testnet-run"], ["Source", "https://github.com/ayushsingh82/veilbooks-rail"]]}>
      <main>
      {!isApp && (
        <>
      <Hero
        kind="rail"
        kicker="Private settlement rollup"
        title="Settle payroll."
        accent="Without showing it."
        lead="A private payment rollup on QoreChain. Accounts use post-quantum keys, payment manifests are sealed, and anyone can replay a batch to check that the operator told the truth."
        points={["Accounts that sign with a post-quantum key", "Payment manifests sealed, only their hash on chain", "Anyone can replay a batch and challenge the operator"]}
        stats={[
          { value: loaded ? String(batches.length) : "…", label: "batches on chain, read live" },
          { value: `${passed}/${results.length}`, label: "watchtower scenarios passing" },
          { value: rollup ? `${Number(rollup.challenge_window_sec) / 60} min` : "…", label: "challenge window" },
          { value: loaded ? `${deposited.toLocaleString()} QOR` : "…", label: "deposited in the rollup" },
        ]}
        primary={{ label: "Open dashboard", href: "/app" }}
        secondary={{ label: "See what it does", href: "#features" }}
      />

      <div className="vb-band">
      <SectionHead id="features" eyebrow="What it does" title="A payment rail where the operator can't cheat quietly" text="Batches are public and replayable. Amounts and manifests stay sealed." />
      <Features
        items={[
          { icon: "shield", title: "Post-quantum accounts", text: "Rollup accounts sign with ML-DSA-44, so a future quantum computer cannot forge a payment." },
          { icon: "lock", title: "Sealed manifests", text: "The payment manifest is encrypted to the members and only its hash goes on chain." },
          { icon: "search", title: "Watchtower", text: "Anyone can replay a batch from public data and raise a challenge when the operator's claim is wrong." },
          { icon: "link", title: "Linked batches", text: "Every batch starts from the state root of the one before it, and the page checks that link live." },
          { icon: "clock", title: "Challenge window", text: "A batch finalizes only after a window with no valid challenge, so fraud has time to be caught." },
          { icon: "coins", title: "Withdraw with proof", text: "After finalization a recipient withdraws with a Merkle proof against the batch's withdrawals root." },
        ]}
      />

      </div>

      <SectionHead id="how" eyebrow="How it works" title="From a deposit to a withdrawal" />
      <Steps
        steps={[
          { title: "Deposit", text: "Put uqor into a rollup account controlled by a post-quantum key." },
          { title: "Pay", text: "Signed transfers go to the inbox, one per person. Manifests stay sealed." },
          { title: "Batch", text: "The operator posts a state root. Anyone can replay it from public data." },
          { title: "Withdraw", text: "After the challenge window, recipients withdraw with a Merkle proof." },
        ]}
      />

      <SectionHead eyebrow="Follow the money" title="From a deposit to a withdrawal" text="Anyone can check each stage from public data." />
      <Flow
        nodes={[
          { icon: "coins", title: "Deposit", text: "uqor goes into a rollup account." },
          { icon: "layers", title: "Batch", text: "The operator posts a state root for the batch." },
          { icon: "clock", title: "Challenge window", text: "Sixty minutes for anyone to challenge it." },
          { icon: "check", title: "Withdraw", text: "A Merkle proof releases the funds." },
        ]}
      />

      <SectionHead eyebrow="Under the hood" title="Optimistic settlement that anyone can audit" text="The operator posts batches. Anyone can replay them from public data and challenge a wrong one." />
      <Split
        points={[
          { title: "Fraud has time to be caught", text: "A batch finalizes only after a challenge window with no valid challenge, so a dishonest operator can be stopped first." },
          { title: "Private payments, public proof", text: "Manifests are sealed to the members. What goes on chain is a state root anyone can check against the previous one." },
          { title: "Withdrawals you can prove", text: "After finalization a recipient withdraws with a Merkle proof against the batch's withdrawals root." },
        ]}
        spec={[["Settlement", "Optimistic, 60 minute challenge window"], ["State machine", "qledger-v1"], ["Accounts", "ML-DSA-44"], ["Manifests", "ML-KEM-1024 sealed envelopes"], ["Withdrawals", "Merkle proof"], ["Watchtower", "6 attack scenarios, all handled"]]}
      />
      <Cta title="Check the live rollup yourself" text="The dashboard reads the rollup from QoreChain testnet and the watchtower attacks a history built in your browser." label="Open dashboard" href="/app" />
        </>
      )}
      {isApp && (
        <>
      <SectionHead id="dashboard" eyebrow="Dashboard" title="The rollup right now" text="Read from QoreChain testnet when this page loaded." />
      <div className="vb-dash">
        <div className="vb-dash-head"><h3>veilbooks-rail</h3><span className="vb-live">{loaded ? `Live, ${rollup.status}` : error ? "Chain unreachable" : "Connecting"}</span></div>
        <div className="vb-kpis">
          <Kpi label="Batches" value={loaded ? batches.length : "…"} sub={`${finalized} finalized`} icon="layers" />
          <Kpi label="Ledger entries" value={loaded ? entries : "…"} sub="across all batches" icon="file" />
          <Kpi label="Deposited" value={loaded ? `${deposited.toLocaleString()} QOR` : "…"} sub="held by the rollup" icon="coins" />
          <Kpi label="Batch links" value={batches.length ? (allLinked ? "All valid" : "Broken") : "…"} sub="each starts from the previous root" icon="link" tone={batches.length ? (allLinked ? "ok" : "bad") : "mute"} />
        </div>
        <div className="vb-cards two">
          <Card title="Entries per batch" sub="green = finalized, orange = in challenge window">
            <BarChart data={batches.map((b) => ({ label: `#${b.batch_index}`, value: Number(b.tx_count), tone: b.status === "finalized" ? "ok" : "accent" }))} />
          </Card>
          <Card title="Watchtower" sub="6 attack scenarios">
            <Donut center={`${passed}/${results.length}`} caption="all handled" parts={[{ label: "Caught or cleared", value: passed, tone: "ok" }, { label: "Missed", value: results.length - passed, tone: "bad" }]} />
          </Card>
        </div>
        {rollup && (
          <div className="vb-cards">
            <Card title="Settlement"><p style={{ margin: 0 }}>{rollup.settlement_mode}, {Number(rollup.challenge_window_sec) / 60} minute challenge window.</p></Card>
            <Card title="State machine"><p style={{ margin: 0 }}>{rollup.execution_vm}</p></Card>
            <Card title="Operator"><p className="mono" style={{ margin: 0 }}>{rollup.creator}</p></Card>
          </div>
        )}
      </div>

      <section className="panel" id="batches">
        <h2>Batches and receipts</h2>
        <p className={allLinked ? "good" : "badtxt"}>{batches.length ? (allLinked ? "Every batch starts from the state root of the one before it." : "A batch does not start from the previous batch's root.") : "Loading…"}</p>
        <table>
          <thead><tr><th>#</th><th>Status</th><th>Entries</th><th>State root</th><th>Parent root</th><th>Link</th><th>Withdrawals root</th></tr></thead>
          <tbody>
            {batches.map((b, i) => (
              <tr key={b.batch_index}>
                <td>{b.batch_index}</td>
                <td><span className={`tag ${b.status === "finalized" ? "pay" : "escalate"}`}>{b.status}</span></td>
                <td>{b.tx_count}</td>
                <td className="mono">{short(b.state_root)}</td>
                <td className="mono">{short(b.prev_state_root)}</td>
                <td>{links[i] === null ? "start" : links[i] ? "ok" : "BROKEN"}</td>
                <td className="mono">{b.withdrawals_root ? short(b.withdrawals_root) : "none"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="note">To check a batch's contents too, replay its entries from the previous ledger. <code>npm run judge</code> in <code>rollup/</code> does this for a history it builds itself.</p>
      </section>

      <section className="panel" id="watchtower">
        <h2>Watchtower attack checks</h2>
        <p className="note">An honest three-batch history is built here, then attacked six ways. The watchtower replays each batch and must raise a challenge for every attack and none for the control.</p>
        <table>
          <thead><tr><th>Check</th><th>Result</th><th>What it found</th></tr></thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.name}><td>{r.name}</td><td><span className={`tag ${r.pass ? "pay" : "reject"}`}>{r.pass ? "pass" : "FAIL"}</span></td><td>{r.detail}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
        </>
      )}
      </main>
      {!isApp && (
      <Footer
          kind="rail"
          name="Veilbooks Rail"
          blurb="The quantum-safe settlement rail for private business payments."
          links={[
            { title: "Rail", items: [["Dashboard", "#dashboard"], ["Batches", "#batches"], ["Watchtower", "#watchtower"]] },
            { title: "Docs", items: [["Threat model", "https://github.com/ayushsingh82/veilbooks-rail/blob/main/THREAT_MODEL.md"], ["Testnet run", "https://github.com/ayushsingh82/veilbooks-rail#live-testnet-run"], ["Source", "https://github.com/ayushsingh82/veilbooks-rail"]] },
          ]}
        />
      )}
      </Shell>
    </>
  );
}
