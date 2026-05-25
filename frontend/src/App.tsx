import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "createBadge", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "description", type: "string" }, { name: "emoji", type: "string" }, { name: "category", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "award", type: "function", stateMutability: "nonpayable", inputs: [{ name: "badgeId", type: "uint256" }, { name: "recipient", type: "address" }], outputs: [] },
  { name: "getBadge", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "creator", type: "address" }, { name: "name", type: "string" }, { name: "description", type: "string" }, { name: "emoji", type: "string" }, { name: "category", type: "string" }, { name: "totalAwarded", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyBadges", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "myCreated", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }, { name: "", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "hasBadge", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalBadges", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#e879f9";
const CATS = ["🏆 Achievement", "🎖️ Honor", "💡 Innovation", "🤝 Community", "⚡ Speed", "🔥 Streak", "🌟 Excellence", "🎯 Precision"];
const EMOJIS = ["🏆", "🎖️", "🌟", "⚡", "🔥", "💎", "🦁", "🚀", "🎯", "👑", "🏅", "✨", "🌈", "⚔️", "🛡️", "🎪"];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"browse" | "mine" | "create">("browse");
  const [badgeName, setBadgeName] = useState("");
  const [badgeDesc, setBadgeDesc] = useState("");
  const [badgeEmoji, setBadgeEmoji] = useState("🏆");
  const [badgeCat, setBadgeCat] = useState(CATS[0]);
  const [awardId, setAwardId] = useState("");
  const [awardTo, setAwardTo] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalBadges" });
  const { data: myBadgeIds, refetch: refetchMy } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyBadges", query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); refetchMy(); setBadgeName(""); setBadgeDesc(""); setAwardTo(""); setTxHash(undefined); } }, [isSuccess]);

  const totalNum = Number(total ?? 0);
  const allBadgeIds = Array.from({ length: Math.min(totalNum, 20) }, (_, i) => BigInt(totalNum - 1 - i));
  const myBadges = (myBadgeIds as bigint[]) ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🏅 BadgeForge</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalNum} badges created</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
          {(["browse", "mine", "create"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 12 }}>
              {t === "browse" ? "Browse" : t === "mine" ? "My Badges" : "+ Create"}
            </button>
          ))}
        </div>

        {tab === "browse" && (
          <div>
            {/* Award form */}
            {address && (
              <div style={{ background: "#1e293b", borderRadius: 10, padding: 14, marginBottom: 16 }}>
                <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Award a badge you created</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input value={awardId} onChange={e => setAwardId(e.target.value)} placeholder="Badge ID..." type="number" style={{ width: 80, background: "#0f172a", border: "1px solid #334155", borderRadius: 6, padding: "7px 10px", color: "#e2e8f0", fontSize: 12 }} />
                  <input value={awardTo} onChange={e => setAwardTo(e.target.value)} placeholder="Recipient address..." style={{ flex: 1, background: "#0f172a", border: "1px solid #334155", borderRadius: 6, padding: "7px 10px", color: "#e2e8f0", fontSize: 12 }} />
                  <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "award", args: [BigInt(awardId || "0"), awardTo as `0x${string}`] }, { onSuccess: h => setTxHash(h) })} disabled={!awardId || !awardTo || isPending} style={{ padding: "7px 14px", background: ACCENT, color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Award</button>
                </div>
              </div>
            )}
            {/* Badge grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {allBadgeIds.map(id => <BadgeCard key={id.toString()} id={id} address={address} />)}
            </div>
            {totalNum === 0 && <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No badges yet. Create the first!</div>}
          </div>
        )}

        {tab === "mine" && (
          !address ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet first</div> :
            myBadges.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No badges collected yet.</div> : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {myBadges.map(id => <BadgeCard key={id.toString()} id={id} address={address} collected />)}
              </div>
            )
        )}

        {tab === "create" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <input value={badgeName} onChange={e => setBadgeName(e.target.value)} placeholder="Badge name..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <textarea value={badgeDesc} onChange={e => setBadgeDesc(e.target.value)} placeholder="Badge description..." rows={2} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 10 }} />
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Emoji: <span style={{ fontSize: 20 }}>{badgeEmoji}</span></div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {EMOJIS.map(e => (
                      <button key={e} onClick={() => setBadgeEmoji(e)} style={{ fontSize: 20, background: badgeEmoji === e ? ACCENT + "33" : "#0f172a", border: `1px solid ${badgeEmoji === e ? ACCENT : "#334155"}`, borderRadius: 6, padding: "4px 6px", cursor: "pointer" }}>{e}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Category</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {CATS.map(c => (
                      <button key={c} onClick={() => setBadgeCat(c)} style={{ padding: "4px 10px", background: badgeCat === c ? ACCENT : "#0f172a", color: badgeCat === c ? "#fff" : "#94a3b8", border: `1px solid ${badgeCat === c ? ACCENT : "#334155"}`, borderRadius: 6, cursor: "pointer", fontSize: 11 }}>{c}</button>
                    ))}
                  </div>
                </div>
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "createBadge", args: [badgeName, badgeDesc, badgeEmoji, badgeCat] }, { onSuccess: h => setTxHash(h) })} disabled={!badgeName || isPending} style={{ width: "100%", padding: 12, background: badgeName ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: badgeName ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Forging..." : isSuccess ? "✅ Badge Created!" : "🏅 Forge Badge"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function BadgeCard({ id, address, collected }: { id: bigint; address?: string; collected?: boolean }) {
  const { data: badge } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBadge", args: [id] });
  const { data: myHas } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasBadge", args: id !== undefined && address ? [id, address as `0x${string}`] : undefined, query: { enabled: !!address } });
  if (!badge) return null;
  const b = badge as any;
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", borderTop: `3px solid #e879f9`, textAlign: "center" }}>
      <div style={{ fontSize: 40, marginBottom: 8 }}>{b.emoji}</div>
      <div style={{ color: "#e2e8f0", fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{b.name}</div>
      <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 6 }}>{b.description}</div>
      <div style={{ fontSize: 10, color: "#64748b" }}>#{id.toString()} • {b.totalAwarded.toString()} awarded</div>
      {myHas && <div style={{ color: "#e879f9", fontSize: 11, marginTop: 4, fontWeight: 700 }}>✓ You have this</div>}
    </div>
  );
}
