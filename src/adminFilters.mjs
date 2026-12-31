const contains = (value, query) => String(value ?? "").toLowerCase().includes(query);
export function filterEnquiries(rows, { search = "", statusFilter = "all", serviceFilter = "all", sortOrder = "newest" } = {}) {
  const q = search.trim().toLowerCase();
  return (Array.isArray(rows) ? rows : []).filter((r) => {
    if (statusFilter === "unread" ? r.read : statusFilter !== "all" && r.status !== statusFilter) return false;
    if (serviceFilter !== "all" && r.data?.service !== serviceFilter) return false;
    return !q || [r.tracking_code, r.data?.name, r.data?.email, r.data?.company, r.data?.business_name, r.phone, r.data?.phone, r.data?.whatsapp, r.data?.description, r.notes].some(v => contains(v, q));
  }).sort((a,b) => (sortOrder === "oldest" ? 1 : -1) * ((Date.parse(a.created_at) || 0) - (Date.parse(b.created_at) || 0)));
}
export function filterProjects(rows, { search = "", statusFilter = "all" } = {}) {
  const q = search.trim().toLowerCase();
  return (Array.isArray(rows) ? rows : []).filter(p => (statusFilter === "all" || p.status === statusFilter) && (!q || [p.title,p.tracking_code,p.client_name,p.client_email,p.company,p.service].some(v => contains(v,q))));
}
