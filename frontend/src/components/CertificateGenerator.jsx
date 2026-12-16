import { useState, useRef } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { FaCertificate, FaDownload } from "react-icons/fa";
import { Select, DatePicker, Input, AutoComplete } from "antd";
import dayjs from "dayjs";
import "./CertificateGenerator.css";

import engineering from "../assets/eram-engineering.png";
import talent from "../assets/eram-talent.png";
import arabia from "../assets/eram-arabia.png";
import holdings from "../assets/eram-holdings.png";
import motors from "../assets/eram-motors.png";
import properties from "../assets/eram-properties.png";
import education from "../assets/eram-education.png";

function CertificateGenerator() {
  const generateId = () =>
    "CRT-" + Math.floor(100000 + Math.random() * 900000);

  const emptyForm = {
    name: "",
    course: "",
    date: "",
    instructor: "",
    director: "",
    certificateType: "completion",
    customType: "",
    template: "engineering",
  };

  const [form, setForm] = useState(emptyForm);
  const [certificateId] = useState(generateId());
  const [userSuggestions, setUserSuggestions] = useState([]);

  const certRef = useRef(null);

  const templates = {
    engineering,
    talent,
    arabia,
    holdings,
    motors,
    properties,
    education,
  };

  const templateOptions = [
    { value: "engineering", label: "ERAM Engineering" },
    { value: "talent", label: "ERAM Talent" },
    { value: "arabia", label: "ERAM Arabia" },
    { value: "holdings", label: "ERAM Holdings" },
    { value: "motors", label: "ERAM Motors" },
    { value: "properties", label: "ERAM Properties" },
    { value: "education", label: "ERAM Education" },
  ];

  const content = {
    completion: ["CERTIFICATE", "OF COMPLETION", "For successfully completing the course"],
    participation: ["CERTIFICATE", "OF PARTICIPATION", "For active participation in"],
    achievement: ["CERTIFICATE", "OF ACHIEVEMENT", "For outstanding achievement in"],
    excellence: ["CERTIFICATE", "OF EXCELLENCE", "In recognition of excellence in"],
    training: ["TRAINING", "CERTIFICATE", "For successfully completing training in"],
  };

  const certTypeOptions = [
    ...Object.keys(content).map((x) => ({
      value: x,
      label: x.charAt(0).toUpperCase() + x.slice(1),
    })),
    { value: "custom", label: "Custom (type below)" },
  ];

  const [title, subtitle, text] =
    form.certificateType === "custom"
      ? [form.customType || "CERTIFICATE", "", "This certificate is proudly presented to"]
      : content[form.certificateType] || content["completion"];

  const fetchAllUsers = async () => {
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const res = await fetch(
        `${process.env.REACT_APP_API_URL}/api/auth?page=1&limit=50&q=`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      setUserSuggestions(data.users || []);
    } catch (err) {
      console.log(err);
    }
  };

  const fetchUsers = async (query) => {
    if (!query) return fetchAllUsers();

    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const res = await fetch(
        `${process.env.REACT_APP_API_URL}/api/auth?page=1&limit=50&q=${query}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      setUserSuggestions(data.users || []);
    } catch (err) {
      console.log(err);
    }
  };

  const change = (field, value) => {
    const safeVal = value ?? "";
    setForm((prev) => ({
      ...prev,
      [field]:
        field === "date" ||
        field === "certificateType" ||
        field === "template"
          ? safeVal
          : String(safeVal).toUpperCase(),
    }));
  };

  const download = async () => {
    const canvas = await html2canvas(certRef.current, { scale: 2 });

    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "px",
      format: [canvas.width, canvas.height],
    });

    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0);
    pdf.save(`${form.name || "certificate"}.pdf`);
  };

  const recipientOptions = userSuggestions.map((u) => {
    const displayName = u.fullName || u.name || u.email;
    return {
      value: displayName,
      label: (
        <div style={{ display: "flex", flexDirection: "column", padding: "2px 0" }}>
          <span style={{ fontWeight: 600, fontSize: 13 }}>{displayName}</span>
          <span style={{ fontSize: 11, opacity: 0.7 }}>{u.email}</span>
        </div>
      ),
    };
  });

  return (
    <div className="certificate-generator-wrapper">
      {/* Page Header */}
      <div className="cert-header">
        <div className="cert-header-left">
          <div className="cert-icon-box">
            <FaCertificate size={22} />
          </div>
          <div>
            <h1 className="page-title">Certificate Generator</h1>
            <p className="page-subtitle">
              Create, customize, preview, and export official ERAM certificates as PDF.
            </p>
          </div>
        </div>
        <button className="cert-download-btn" onClick={download}>
          <FaDownload />
          <span>Download PDF</span>
        </button>
      </div>

      {/* Form Card */}
      <div className="cert-form-card">
        <div className="cert-form-grid">
          <div className="cert-field">
            <label>Company Template</label>
            <Select
              size="large"
              style={{ width: "100%" }}
              value={form.template}
              options={templateOptions}
              onChange={(val) => change("template", val)}
              showSearch
              optionFilterProp="label"
            />
          </div>

          <div className="cert-field">
            <label>Certificate Type</label>
            <Select
              size="large"
              style={{ width: "100%" }}
              value={form.certificateType}
              options={certTypeOptions}
              onChange={(val) => change("certificateType", val)}
            />
          </div>

          {form.certificateType === "custom" && (
            <div className="cert-field cert-field-full">
              <label>Custom Certificate Title</label>
              <Input
                size="large"
                value={form.customType}
                placeholder="e.g. OF HONOR / OF DISTINCTION"
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    customType: e.target.value.toUpperCase(),
                  }))
                }
              />
            </div>
          )}

          <div className="cert-field">
            <label>Recipient Name</label>
            <AutoComplete
              size="large"
              style={{ width: "100%" }}
              value={form.name}
              options={recipientOptions}
              placeholder="Search or enter recipient name"
              onFocus={fetchAllUsers}
              onSearch={(val) => {
                change("name", val);
                fetchUsers(val);
              }}
              onSelect={(val) => change("name", val)}
              onChange={(val) => change("name", val)}
              allowClear
            />
          </div>

          <div className="cert-field">
            <label>Course Name</label>
            <Input
              size="large"
              value={form.course}
              placeholder="Enter course name"
              onChange={(e) => change("course", e.target.value)}
            />
          </div>

          <div className="cert-field">
            <label>Issue Date</label>
            <DatePicker
              size="large"
              style={{ width: "100%" }}
              format="DD-MM-YYYY"
              placeholder="Select issue date"
              value={form.date ? dayjs(form.date, "YYYY-MM-DD") : null}
              onChange={(dateObj) =>
                change("date", dateObj ? dateObj.format("YYYY-MM-DD") : "")
              }
            />
          </div>

          <div className="cert-field">
            <label>Instructor</label>
            <Input
              size="large"
              value={form.instructor}
              placeholder="Instructor name"
              onChange={(e) => change("instructor", e.target.value)}
            />
          </div>

          <div className="cert-field">
            <label>Director</label>
            <Input
              size="large"
              value={form.director}
              placeholder="Director name"
              onChange={(e) => change("director", e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Preview Card */}
      <div className="cert-preview-card">
        <div className="cert-preview-label">Live Preview</div>
        <div className="cert-preview-scroll">
          <div ref={certRef} className="certificate">
            <div className="certificate-border">
              <div className="certificate-logo">
                <img
                  src={templates[form.template]}
                  alt="ERAM Certificate"
                  className="logo-img"
                />
              </div>

              <h1 className="title">CERTIFICATE</h1>

              <h2 className="subtitle">
                {form.certificateType === "custom"
                  ? form.customType || "OF ..."
                  : title === "CERTIFICATE"
                    ? subtitle
                    : `${title} ${subtitle}`}
              </h2>

              <p className="text">This certificate is proudly presented to</p>

              <div className="name">{form.name || "STUDENT NAME"}</div>

              <p className="text">{text}</p>

              <div className="course">{form.course || "COURSE NAME"}</div>

              <div className="info">
                <div className="info-box">
                  <div className="label">DATE</div>
                  <div className="value">
                    {form.date
                      ? new Date(form.date).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        })
                      : "—"}
                  </div>
                </div>

                <div className="info-box">
                  <div className="label">CERTIFICATE ID</div>
                  <div className="value" style={{ fontSize: "16px" }}>
                    {certificateId}
                  </div>
                </div>

                <div className="info-box">
                  <div className="sub-label">INSTRUCTOR</div>
                  <div className="sub-value">{form.instructor || "—"}</div>

                  <div className="sub-label" style={{ marginTop: "20px" }}>
                    DIRECTOR
                  </div>
                  <div className="sub-value">{form.director || "—"}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CertificateGenerator;
