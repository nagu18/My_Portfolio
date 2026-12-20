export const ARSENAL_GROUPS = [
  {
    title: "Security Operations & Detection",
    accent: "#00e5ff",
    items: [
      "Microsoft Sentinel", "Defender XDR", "KQL", "Threat Hunting",
      "Alert Triage", "Incident Escalation", "SIEM / SOAR", "Detection Rules",
      "SC-200",
    ],
  },
  {
    title: "Identity & Infrastructure",
    accent: "#00ff9d",
    items: [
      "Active Directory", "Microsoft Entra ID", "IAM", "Conditional Access",
      "PIM", "Zero Trust", "Microsoft Compliance", "Cloud Security",
      "On-Premises Security", "IoT Security", "System Hardening", "SC-300", "SC-900",
    ],
  },
  {
    title: "Web Security",
    accent: "#ff7a2f",
    items: [
      "Burp Suite", "Caido", "OWASP Top 10",
      "Vulnerability Assessment", "SQL Injection", "XSS", "CSRF", "SSRF",
      "Access Control / IDOR", "Authentication", "JWT / OAuth", "API Security",
      "File Uploads", "Path Traversal", "Command Injection", "XXE",
      "Server-Side Template Injection", "Deserialization", "CORS", "Business Logic",
      "Request Smuggling", "Web Cache Poisoning", "Race Conditions", "ffuf", "SQLMap",
    ],
  },
  {
    title: "Red Team Security",
    accent: "#00ff9d",
    items: [
      "Reconnaissance", "Enumeration", "Penetration Testing", "Active Directory",
      "Privilege Escalation", "Pivoting / Tunneling", "Reporting", "Kali Linux",
      "Nmap", "BloodHound", "NetExec", "Metasploit", "Impacket", "Responder",
      "Hashcat", "LinPEAS / WinPEAS", "Evil-WinRM",
    ],
  },
  {
    title: "Systems & Reverse Engineering",
    accent: "#00e5ff",
    items: [
      "C Programming", "x86/x64 Assembly", "Binary Analysis", "GDB / objdump",
      "Ghidra", "Linux", "Windows", "TCP/IP", "Wireshark", "CCNA Fundamentals",
    ],
  },
  {
    title: "Programming & Automation",
    accent: "#ff7a2f",
    items: [
      "Python", "Shell Scripting", "TypeScript", "Django / DRF", "React",
      "Docker", "Kubernetes", "Terraform", "CI/CD",
    ],
  },
];

export const CyberArsenalGrid = () => (
  <div className="arsenal-grid">
    {ARSENAL_GROUPS.map((group) => (
      <div className="arsenal-card" key={group.title}>
        <h3 style={{ color: group.accent }}>{group.title}</h3>
        <div className="arsenal-tags">
          {group.items.map((tool) => <span key={tool}>{tool}</span>)}
        </div>
      </div>
    ))}
  </div>
);
