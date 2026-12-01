import type { Setting } from "@prisma/client";

export function CompanyBlock({ s, compact }: { s: Setting; compact?: boolean }) {
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      {s.logo && (
        // Logo hanya data URI gambar yang sudah divalidasi saat disimpan.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.logo} alt="" style={{ width: compact ? 48 : 64, height: compact ? 48 : 64, objectFit: "contain" }} />
      )}
      <div>
        <div style={{ fontSize: compact ? 15 : 18, fontWeight: 700 }}>{s.companyName}</div>
        {s.address && <div>{s.address}</div>}
        {s.district && <div>{s.district}</div>}
        {s.phone && <div>Telp. {s.phone}</div>}
      </div>
    </div>
  );
}
