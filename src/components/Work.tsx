import "./styles/Work.css";
import { useEffect } from "react";
import gsap from "gsap";

const CYBER_PROJECTS = [
  {
    num: "01",
    name: "Sentinel KQL Detections",
    category: "SOC / SIEM (SC-200)",
    tools: "Microsoft Sentinel, Defender XDR, KQL, SOAR Playbooks",
    tag: "BLUE TEAM // DETECTION",
    lines: [
      "SecurityIncident",
      "| where Severity == 'High'",
      "| join kind=inner IdentityLogonEvents",
      "| summarize count() by AccountUpn",
      "// ✓ Alert rule + Logic App triage",
    ],
  },
  {
    num: "02",
    name: "Entra ID Zero Trust Lab",
    category: "IAM / Cloud Security (SC-300)",
    tools: "Microsoft Entra ID, Conditional Access, PIM, MFA / SSO",
    tag: "ZERO TRUST // IDENTITY",
    lines: [
      "policy: require-phishing-resistant-mfa",
      "elevation: PIM Just-In-Time (2h max)",
      "device: compliant-only // hybrid-join",
      "risk: block high-risk sign-in events",
      "// ✓ SC-300 & SC-900 aligned",
    ],
  },
  {
    num: "03",
    name: "AD Attack & Defense Lab",
    category: "Active Directory / Red Team",
    tools: "Nmap, BloodHound, NetExec, Impacket, Responder, Evil-WinRM",
    tag: "OFFENSIVE // ACTIVE DIRECTORY",
    lines: [
      "$ nxc smb 10.10.11.42 --users",
      "$ bloodhound-python -c All -d corp.local",
      "[+] Path: USER -> GenericWrite -> DA",
      "[!] Kerberoasting SPN detected",
      "// Paired with Defender detection",
    ],
  },
  {
    num: "04",
    name: "Web App Pentesting Labs",
    category: "Web Application Security",
    tools: "Burp Suite, Caido, ffuf, SQLMap, OWASP Top 10",
    tag: "WEB SECURITY // PROXY",
    lines: [
      "PROXY: Burp Suite & Caido active",
      "GET /api/user?id=1' OR 1=1-- HTTP/1.1",
      "[!] SQLi | SSRF | IDOR | JWT bypass",
      "$ ffuf -u https://target/FUZZ -w list",
      "// Web application security testing",
    ],
  },
  {
    num: "05",
    name: "C Raw Socket Sniffer",
    category: "Networking & Systems (CCNA)",
    tools: "C Programming, Raw Sockets, TCP/IP, Wireshark, Linux",
    tag: "SYSTEMS // PACKETS",
    lines: [
      "int fd = socket(AF_PACKET, SOCK_RAW,",
      "         htons(ETH_P_ALL));",
      "struct iphdr *ip = (void*)(buf + 14);",
      "printf(\"%s -> %s\", src, dst);",
      "// L2-L4 packet parser in pure C",
    ],
  },
  {
    num: "06",
    name: "x86-64 Reverse Eng. Labs",
    category: "Binary Analysis",
    tools: "C, Assembly (x86/x64), GDB, Ghidra, objdump",
    tag: "REV ENG // LOW-LEVEL",
    lines: [
      "$ objdump -d -M intel ./crackme",
      "401146: push   rbp",
      "401147: mov    rbp, rsp",
      "40114a: call   <check_license>",
      "// Stack frames, pointers & patching",
    ],
  },
];

const Work = () => {
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(min-width: 1025px)", () => {
      const flex = document.querySelector<HTMLElement>(".work-flex");
      const container = document.querySelector<HTMLElement>(".work-container");
      if (!flex || !container) return;
      const distance = () => {
        const cards = flex.querySelectorAll<HTMLElement>(".work-box");
        const last = cards[cards.length - 1];
        if (!last) return 1;
        const style = getComputedStyle(flex);
        return Math.max(1, last.offsetLeft + last.offsetWidth +
          parseFloat(style.paddingRight) + parseFloat(style.marginLeft) - container.clientWidth);
      };
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: ".work-section",
          start: "top top",
          end: () => `+=${distance()}`,
          scrub: true,
          pin: true,
          invalidateOnRefresh: true,
        },
      });
      timeline.to(flex, { x: () => -distance(), ease: "none" });
    });
    return () => media.revert();
  }, []);

  return (
    <div className="work-section" id="work">
      <div className="work-container section-container">
        <h2>
          Labs &amp; <span>Work</span>
        </h2>
        <p className="work-lab-note">Illustrative security lab scenarios</p>
        <div className="work-flex">
          {CYBER_PROJECTS.map((proj) => (
            <div className="work-box" key={proj.num}>
              <div className="work-info">
                <div className="work-title">
                  <h3>{proj.num}</h3>
                  <div>
                    <h4>{proj.name}</h4>
                    <p>{proj.category}</p>
                  </div>
                </div>
                <h4>Tools and features</h4>
                <p>{proj.tools}</p>
              </div>
              <div className="work-terminal">
                <div className="work-terminal-bar">
                  <span className="wt-dot red"></span>
                  <span className="wt-dot yellow"></span>
                  <span className="wt-dot green"></span>
                  <span className="wt-tag">{proj.tag}</span>
                </div>
                <pre className="work-terminal-body">
                  {proj.lines.join("\n")}
                </pre>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Work;
