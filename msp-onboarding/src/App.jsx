import { useState, useEffect } from "react";

const TEMPLATES = {
  "Standard SMB Onboarding": [
    { category: "Discovery", tasks: ["Collect client IT inventory", "Document network topology", "Identify key stakeholders", "Review existing contracts/licenses"] },
    { category: "Microsoft 365", tasks: ["Create M365 tenant / verify domain", "Set up admin accounts", "Configure MFA for all users", "Deploy email & calendar", "Configure SharePoint/OneDrive"] },
    { category: "Security", tasks: ["Deploy endpoint protection (antivirus/EDR)", "Configure firewall rules", "Enable email filtering/spam protection", "Set up backup solution", "Document recovery procedures"] },
    { category: "Networking", tasks: ["Configure DNS settings", "Set up VPN access", "Document IP scheme", "Test internet failover"] },
    { category: "Handover", tasks: ["Create client knowledge base entry", "Train key users", "Provide support contact info", "Send onboarding completion report"] }
  ],
  "Microsoft 365 Setup": [
    { category: "Tenant Setup", tasks: ["Create M365 tenant", "Verify custom domain", "Set up admin accounts", "Configure security defaults"] },
    { category: "Users & Licensing", tasks: ["Create user accounts", "Assign licenses", "Set up distribution lists", "Configure shared mailboxes"] },
    { category: "Security", tasks: ["Enable MFA for all users", "Configure Conditional Access", "Set up Defender for Business", "Enable audit logging"] },
    { category: "Apps & Data", tasks: ["Deploy Microsoft Teams", "Configure SharePoint sites", "Set up OneDrive policies", "Migrate existing data"] },
    { category: "Testing", tasks: ["Test email flow", "Test MFA login", "Verify backup", "User acceptance sign-off"] }
  ]
};

const STATUS_COLORS = {
  "Not Started": { bg: "#F1EFE8", text: "#5F5E5A", border: "#B4B2A9" },
  "In Progress": { bg: "#E6F1FB", text: "#185FA5", border: "#85B7EB" },
  "Completed": { bg: "#EAF3DE", text: "#3B6D11", border: "#97C459" },
  "Blocked": { bg: "#FCEBEB", text: "#A32D2D", border: "#F09595" }
};

const STATUSES = ["Not Started", "In Progress", "Completed", "Blocked"];

function genId() { return Math.random().toString(36).slice(2, 9); }

function loadData() {
  try {
    const d = localStorage.getItem("msp_onboarding");
    return d ? JSON.parse(d) : { projects: [] };
  } catch { return { projects: [] }; }
}

function saveData(data) {
  try { localStorage.setItem("msp_onboarding", JSON.stringify(data)); } catch {}
}

export default function App() {
  const [data, setData] = useState(loadData);
  const [view, setView] = useState("dashboard");
  const [activeProject, setActiveProject] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [newClient, setNewClient] = useState({ name: "", template: "Standard SMB Onboarding", tech: "" });

  useEffect(() => { saveData(data); }, [data]);

  function createProject() {
    if (!newClient.name.trim()) return;
    const tmpl = TEMPLATES[newClient.template];
    const categories = tmpl.map(c => ({
      id: genId(), name: c.category,
      tasks: c.tasks.map(t => ({ id: genId(), name: t, status: "Not Started", notes: "" }))
    }));
    const proj = { id: genId(), client: newClient.name.trim(), tech: newClient.tech, template: newClient.template, createdAt: new Date().toISOString(), categories };
    setData(d => ({ projects: [...d.projects, proj] }));
    setNewClient({ name: "", template: "Standard SMB Onboarding", tech: "" });
    setShowNew(false);
    setActiveProject(proj.id);
    setView("project");
  }

  function updateTask(projId, catId, taskId, field, val) {
    setData(d => ({
      projects: d.projects.map(p => p.id !== projId ? p : {
        ...p, categories: p.categories.map(c => c.id !== catId ? c : {
          ...c, tasks: c.tasks.map(t => t.id !== taskId ? t : { ...t, [field]: val })
        })
      })
    }));
  }

  function deleteProject(projId) {
    setData(d => ({ projects: d.projects.filter(p => p.id !== projId) }));
    setView("dashboard");
    setActiveProject(null);
  }

  function getProgress(proj) {
    const all = proj.categories.flatMap(c => c.tasks);
    const done = all.filter(t => t.status === "Completed").length;
    return { done, total: all.length, pct: all.length ? Math.round((done / all.length) * 100) : 0 };
  }

  const proj = data.projects.find(p => p.id === activeProject);

  if (view === "project" && proj) {
    const progress = getProgress(proj);
    const statusCounts = STATUSES.map(s => ({
      s, count: proj.categories.flatMap(c => c.tasks).filter(t => t.status === s).length
    }));

    return (
      <div style={{ padding: "1.5rem", fontFamily: "var(--font-sans)", color: "var(--color-text-primary)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "1.5rem" }}>
          <button onClick={() => setView("dashboard")} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)", fontSize: "14px", padding: "4px 0" }}>← Back</button>
          <span style={{ color: "var(--color-border-secondary)" }}>|</span>
          <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 500 }}>{proj.client}</h2>
          <span style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginLeft: "auto" }}>{proj.template}</span>
          {proj.tech && <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>· Tech: {proj.tech}</span>}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: "10px", marginBottom: "1.5rem" }}>
          <div style={{ background: "var(--color-background-secondary)", borderRadius: "8px", padding: "1rem" }}>
            <div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>Overall progress</div>
            <div style={{ fontSize: "24px", fontWeight: 500 }}>{progress.pct}%</div>
            <div style={{ marginTop: "8px", height: "4px", borderRadius: "2px", background: "var(--color-border-tertiary)" }}>
              <div style={{ height: "4px", borderRadius: "2px", background: "#639922", width: `${progress.pct}%`, transition: "width 0.3s" }} />
            </div>
          </div>
          {statusCounts.map(({ s, count }) => (
            <div key={s} style={{ background: "var(--color-background-secondary)", borderRadius: "8px", padding: "1rem" }}>
              <div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>{s}</div>
              <div style={{ fontSize: "24px", fontWeight: 500, color: STATUS_COLORS[s].text }}>{count}</div>
            </div>
          ))}
        </div>

        {proj.categories.map(cat => {
          const catDone = cat.tasks.filter(t => t.status === "Completed").length;
          return (
            <div key={cat.id} style={{ marginBottom: "1.25rem", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "12px", overflow: "hidden" }}>
              <div style={{ padding: "12px 16px", background: "var(--color-background-secondary)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontWeight: 500, fontSize: "15px" }}>{cat.name}</span>
                <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>{catDone}/{cat.tasks.length}</span>
              </div>
              {cat.tasks.map((task, i) => {
                const sc = STATUS_COLORS[task.status];
                return (
                  <div key={task.id} style={{ padding: "12px 16px", display: "flex", alignItems: "center", gap: "12px", borderTop: i === 0 ? "none" : "0.5px solid var(--color-border-tertiary)", background: "var(--color-background-primary)" }}>
                    <input type="checkbox" checked={task.status === "Completed"} onChange={e => updateTask(proj.id, cat.id, task.id, "status", e.target.checked ? "Completed" : "Not Started")} style={{ width: "16px", height: "16px", cursor: "pointer", flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: "14px", textDecoration: task.status === "Completed" ? "line-through" : "none", color: task.status === "Completed" ? "var(--color-text-secondary)" : "var(--color-text-primary)" }}>{task.name}</span>
                    <select value={task.status} onChange={e => updateTask(proj.id, cat.id, task.id, "status", e.target.value)}
                      style={{ fontSize: "12px", padding: "3px 8px", borderRadius: "6px", border: `0.5px solid ${sc.border}`, background: sc.bg, color: sc.text, cursor: "pointer" }}>
                      {STATUSES.map(s => <option key={s}>{s}</option>)}
                    </select>
                    <input value={task.notes} onChange={e => updateTask(proj.id, cat.id, task.id, "notes", e.target.value)} placeholder="Notes..." style={{ fontSize: "13px", width: "180px", padding: "3px 8px", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "6px", background: "transparent", color: "var(--color-text-primary)" }} />
                  </div>
                );
              })}
            </div>
          );
        })}

        <button onClick={() => { if (confirm("Delete this project?")) deleteProject(proj.id); }} style={{ marginTop: "0.5rem", fontSize: "13px", color: "var(--color-text-danger)", background: "none", border: "none", cursor: "pointer", padding: 0 }}>Delete project</button>
      </div>
    );
  }

  const stats = {
    total: data.projects.length,
    active: data.projects.filter(p => { const pr = getProgress(p); return pr.pct > 0 && pr.pct < 100; }).length,
    complete: data.projects.filter(p => getProgress(p).pct === 100).length
  };

  return (
    <div style={{ padding: "1.5rem", fontFamily: "var(--font-sans)", color: "var(--color-text-primary)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <svg width="32" height="32" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <circle cx="50" cy="50" r="50" fill="#E02020"/>
            <g transform="translate(28, 18)">
              <path d="M6 4 L38 4 L34 52 L10 52 Z" fill="white" opacity="0.15"/>
              <path d="M8 8 L36 8 L32 48 L12 48 Z" fill="none" stroke="white" strokeWidth="3.5" strokeLinejoin="round"/>
              <path d="M5 14 L39 14" stroke="white" strokeWidth="3.5" strokeLinecap="round"/>
            </g>
          </svg>
          <div>
            <span style={{ fontSize: "18px", fontWeight: 700, color: "#E02020", letterSpacing: "-0.3px" }}>red cup</span>
            <span style={{ fontSize: "18px", fontWeight: 700, color: "var(--color-text-primary)", letterSpacing: "-0.3px" }}> IT</span>
          </div>
        </div>
        <button onClick={() => setShowNew(true)} style={{ fontSize: "14px", padding: "6px 16px", borderRadius: "8px", border: "0.5px solid var(--color-border-secondary)", background: "transparent", cursor: "pointer", color: "var(--color-text-primary)" }}>+ New client</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: "10px", marginBottom: "1.5rem" }}>
        {[["Total projects", stats.total, "var(--color-text-primary)"], ["In progress", stats.active, "#185FA5"], ["Completed", stats.complete, "#3B6D11"]].map(([label, val, color]) => (
          <div key={label} style={{ background: "var(--color-background-secondary)", borderRadius: "8px", padding: "1rem" }}>
            <div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>{label}</div>
            <div style={{ fontSize: "28px", fontWeight: 500, color }}>{val}</div>
          </div>
        ))}
      </div>

      {showNew && (
        <div style={{ marginBottom: "1.5rem", border: "0.5px solid var(--color-border-secondary)", borderRadius: "12px", padding: "1.25rem", background: "var(--color-background-primary)" }}>
          <h3 style={{ margin: "0 0 1rem", fontWeight: 500, fontSize: "15px" }}>New onboarding project</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div>
              <label style={{ fontSize: "13px", color: "var(--color-text-secondary)", display: "block", marginBottom: "4px" }}>Client name</label>
              <input value={newClient.name} onChange={e => setNewClient(n => ({ ...n, name: e.target.value }))} placeholder="e.g. Acme Corp" style={{ width: "100%", padding: "6px 10px", fontSize: "14px", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "8px", background: "transparent", color: "var(--color-text-primary)", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ fontSize: "13px", color: "var(--color-text-secondary)", display: "block", marginBottom: "4px" }}>Assigned technician</label>
              <input value={newClient.tech} onChange={e => setNewClient(n => ({ ...n, tech: e.target.value }))} placeholder="e.g. John D." style={{ width: "100%", padding: "6px 10px", fontSize: "14px", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "8px", background: "transparent", color: "var(--color-text-primary)", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ fontSize: "13px", color: "var(--color-text-secondary)", display: "block", marginBottom: "4px" }}>Template</label>
              <select value={newClient.template} onChange={e => setNewClient(n => ({ ...n, template: e.target.value }))} style={{ width: "100%", padding: "6px 10px", fontSize: "14px", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "8px", background: "var(--color-background-primary)", color: "var(--color-text-primary)" }}>
                {Object.keys(TEMPLATES).map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
              <button onClick={createProject} style={{ padding: "7px 18px", fontSize: "14px", borderRadius: "8px", border: "0.5px solid var(--color-border-secondary)", background: "transparent", cursor: "pointer", color: "var(--color-text-primary)" }}>Create project</button>
              <button onClick={() => setShowNew(false)} style={{ padding: "7px 18px", fontSize: "14px", borderRadius: "8px", border: "none", background: "none", cursor: "pointer", color: "var(--color-text-secondary)" }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {data.projects.length === 0 ? (
        <div style={{ textAlign: "center", padding: "3rem", color: "var(--color-text-secondary)", fontSize: "14px" }}>
          No projects yet. Click "+ New client" to get started.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {data.projects.map(p => {
            const pr = getProgress(p);
            const blocked = p.categories.flatMap(c => c.tasks).filter(t => t.status === "Blocked").length;
            return (
              <div key={p.id} onClick={() => { setActiveProject(p.id); setView("project"); }} style={{ border: "0.5px solid var(--color-border-tertiary)", borderRadius: "12px", padding: "1rem 1.25rem", cursor: "pointer", background: "var(--color-background-primary)", display: "flex", alignItems: "center", gap: "1rem" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: "15px", marginBottom: "2px" }}>{p.client}</div>
                  <div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>{p.template}{p.tech ? ` · ${p.tech}` : ""}</div>
                </div>
                {blocked > 0 && (
                  <span style={{ fontSize: "12px", padding: "3px 8px", borderRadius: "6px", background: "#FCEBEB", color: "#A32D2D", border: "0.5px solid #F09595" }}>{blocked} blocked</span>
                )}
                <div style={{ textAlign: "right", minWidth: "80px" }}>
                  <div style={{ fontSize: "15px", fontWeight: 500, color: pr.pct === 100 ? "#3B6D11" : "var(--color-text-primary)" }}>{pr.pct}%</div>
                  <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>{pr.done}/{pr.total} tasks</div>
                </div>
                <div style={{ width: "60px", height: "4px", borderRadius: "2px", background: "var(--color-border-tertiary)", flexShrink: 0 }}>
                  <div style={{ height: "4px", borderRadius: "2px", background: pr.pct === 100 ? "#639922" : "#378ADD", width: `${pr.pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}