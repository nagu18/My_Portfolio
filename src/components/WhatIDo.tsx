import { FiActivity, FiCpu, FiCrosshair, FiGitBranch, FiKey } from "react-icons/fi";
import "./styles/WhatIDo.css";

const areas = [
  {
    name: "Offensive Security",
    category: "Web & infrastructure",
    style: "offensive",
    icon: FiCrosshair,
    description:
      "I hunt for web vulnerabilities and practice web application and Active Directory testing in labs. I assess findings, document their impact and suggest fixes.",
  },
  {
    name: "Security Operations",
    category: "SOC & detection",
    style: "soc",
    icon: FiActivity,
    description:
      "At TCS, I monitor security events, hunt threats, investigate alerts and escalate incidents with clear findings.",
  },
  {
    name: "Identity & Access",
    category: "IAM & cloud",
    style: "identity",
    icon: FiKey,
    description:
      "I support identity hardening across on-premises and cloud environments, with a focus on access controls, privileged access and identity governance.",
  },
  {
    name: "Networking",
    category: "Routing & switching",
    style: "network",
    icon: FiGitBranch,
    description:
      "In CCNA labs, I configure VLANs and trunks across switches, set up inter-VLAN communication and practice DNS, VoIP and secure device access. I also examine MAC tables and link settings.",
  },
  {
    name: "Reverse Engineering",
    category: "Systems & binaries",
    style: "reverse",
    icon: FiCpu,
    description:
      "I analyze x86 and x64 binaries in labs, tracing program flow and memory behavior through C and assembly concepts.",
  },
];

const WhatIDo = () => (
  <section className="whatIDO" aria-labelledby="what-heading">
    <header className="what-intro">
      <p className="what-eyebrow"><span aria-hidden="true" /> Security practice</p>
      <h2 className="what-heading title" id="what-heading">
        <span>WHAT</span>
        <span>I <em>DO</em></span>
      </h2>
      <p className="what-summary">
        The areas I work in, practice and explore.
      </p>
    </header>

    <div className="what-grid">
      {areas.map(({ name, category, style, icon: Icon, description }, index) => (
        <article className={`what-card what-card--${style}`} key={name}>
          <div className="what-card-top">
            <span className="what-card-icon" aria-hidden="true"><Icon /></span>
            <span className="what-card-number" aria-hidden="true">
              {String(index + 1).padStart(2, "0")} / 05
            </span>
          </div>
          <p className="what-card-category">{category}</p>
          <h3>{name}</h3>
          <p className="what-card-description">{description}</p>
        </article>
      ))}
    </div>
  </section>
);

export default WhatIDo;
