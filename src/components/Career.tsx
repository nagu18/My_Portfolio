import { useState, useEffect, useRef } from "react";
import "./styles/Career.css";

type CertModalData = {
  title: string;
  image: string;
  credentialId: string;
  certNumber: string;
};

const Career = () => {
  const [selectedCert, setSelectedCert] = useState<CertModalData | null>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const dot = dotRef.current;
    if (!section || !dot || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      // The timeline glow uses a large shadow. Avoid repainting it offscreen.
      dot.style.animationPlayState = entry.isIntersecting ? "running" : "paused";
    }, { rootMargin: "120px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedCert(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="career-section section-container" id="certifications" ref={sectionRef}>
      <div className="career-container">
        <h2>
          Certifications <span>&amp;</span>
          <br /> credentials
        </h2>
        <div className="career-info">
          <div className="career-timeline">
            <div className="career-dot" ref={dotRef}></div>
          </div>

          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Google Certifications</h4>
                <h5>Google</h5>
              </div>
              <h3>2024</h3>
            </div>
            <div className="career-desc-wrap">
              <p>Listed on LinkedIn &bull; May 2024 – Dec 2034.</p>
            </div>
          </div>

          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Security Operations Analyst Associate (SC-200)</h4>
                <h5>Microsoft Certified — ID: D2C9644DF7B71AFF</h5>
              </div>
              <h3>2025</h3>
            </div>
            <div className="career-desc-wrap">
              <p>
                Cert #X2212B-C886A0 &bull; Earned Jun 20, 2025 &bull; Expires
                Jun 21, 2027. Threat hunting, KQL analytics, Microsoft Sentinel
                SIEM/SOAR, and Microsoft Defender XDR.
              </p>
              <button
                type="button"
                className="cert-view-btn"
                onClick={() =>
                  setSelectedCert({
                    title:
                      "Microsoft Certified: Security Operations Analyst Associate (SC-200)",
                    image: "/certs/sc200-soc.jpg",
                    credentialId: "D2C9644DF7B71AFF",
                    certNumber: "X2212B-C886A0",
                  })
                }
              >
                View Official Certificate ↗
              </button>
            </div>
          </div>

          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Identity &amp; Access Administrator Associate (SC-300)</h4>
                <h5>Microsoft Certified — ID: 4A0F86FE5827087E</h5>
              </div>
              <h3>2026</h3>
            </div>
            <div className="career-desc-wrap">
              <p>
                Cert #140E6D-W8A08E &bull; Earned Oct 10, 2026 &bull; Expires
                Oct 11, 2027. Microsoft Entra ID, Conditional Access, PIM and
                identity governance.
              </p>
              <div className="cert-btn-group">
                <button
                  type="button"
                  className="cert-view-btn"
                  onClick={() =>
                    setSelectedCert({
                      title:
                        "Microsoft Certified: Identity and Access Administrator Associate (SC-300)",
                      image: "/certs/sc300-iam.jpg",
                      credentialId: "4A0F86FE5827087E",
                      certNumber: "140E6D-W8A08E",
                    })
                  }
                >
                  View SC-300 Certificate ↗
                </button>
              </div>
            </div>
          </div>

          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Security, Compliance &amp; Identity Fundamentals (SC-900)</h4>
                <h5>Microsoft Certified — ID: 8787F4856C1A698C</h5>
              </div>
              <h3>2026</h3>
            </div>
            <div className="career-desc-wrap">
              <p>
                Cert #94D163-03E32D &bull; Earned Oct 13, 2026 &bull; Expires
                Oct 2027. Fundamentals of Microsoft security, compliance and identity.
              </p>
              <button
                type="button"
                className="cert-view-btn"
                onClick={() => setSelectedCert({
                  title: "Microsoft Certified: Security, Compliance, and Identity Fundamentals (SC-900)",
                  image: "/certs/sc900-fundamentals.jpg",
                  credentialId: "8787F4856C1A698C",
                  certNumber: "94D163-03E32D",
                })}
              >
                View SC-900 Certificate ↗
              </button>
            </div>
          </div>

          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>OSCP Track</h4>
                <h5>Offensive Security Certified Professional</h5>
              </div>
              <h3>NOW</h3>
            </div>
            <div className="career-desc-wrap">
              <p>
                Preparing for the OSCP certification.
              </p>
            </div>
          </div>
        </div>
      </div>

      {selectedCert && (
        <div
          className="cert-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedCert(null)}
        >
          <div
            className="cert-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cert-modal-head">
              <div>
                <h4>{selectedCert.title}</h4>
                <span>
                  Credential ID: {selectedCert.credentialId} &bull; Cert #
                  {selectedCert.certNumber}
                </span>
              </div>
              <button
                type="button"
                className="cert-modal-close"
                aria-label="Close certificate preview"
                onClick={() => setSelectedCert(null)}
              >
                &times;
              </button>
            </div>
            <img src={selectedCert.image} alt={selectedCert.title} />
          </div>
        </div>
      )}
    </div>
  );
};

export default Career;
