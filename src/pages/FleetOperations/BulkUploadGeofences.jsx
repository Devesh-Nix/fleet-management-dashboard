// src/components/BulkUpload.jsx
import React, { useState } from "react";

export default function BulkUploadGeofences() {
  const [selectedFile, setSelectedFile] = useState(null);

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = "/path/to/sample-template.xlsx"; // update to actual file path
    link.download = "sample-template.xlsx";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
  };

  const handleSubmit = () => {
    if (!selectedFile) return alert("Please upload a file first.");

    const formData = new FormData();
    formData.append("file", selectedFile);

    fetch("/api/upload-geofence-data", {
      method: "POST",
      body: formData,
    })
      .then((res) => res.json())
      .then((data) => {
        alert("File uploaded successfully!");
      })
      .catch((err) => {
        console.error("Upload error:", err);
        alert("Error uploading file.");
      });
  };

  return (
    <div className="max-w-7xl mx-auto mt-0 p-8 bg-white rounded-2xl shadow-xl min-h-[30vh] flex flex-col justify-between gap-8">
      <div>
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Bulk Upload Geofences</h2>

        {/* Download Section */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">
            Download Sample Template
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            Download a sample Excel template and populate it with geofence data.
          </p>
          <button
            onClick={handleDownload}
            className="flex items-center px-4 py-2 bg-cyan-100 text-cyan-700 rounded-lg hover:bg-cyan-200 transition"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 mr-2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3"
              />
            </svg>
            Download Template
          </button>
        </div>

        {/* Upload Section */}
        <div className="mb-0">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Upload File</h3>
          <p className="text-sm text-gray-500 mb-4">
            Upload your completed template file below.
          </p>
          <label className="flex items-center justify-center w-full px-4 py-4 border-2 border-dashed rounded-md cursor-pointer hover:border-cyan-400 transition">
            <input type="file" onChange={handleFileChange} className="hidden" />
            <div className="flex items-center space-x-2 text-cyan-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <span>Choose File</span>
            </div>
          </label>
          {selectedFile && (
            <p className="text-sm mt-2 text-gray-600">
              Selected File: <strong>{selectedFile.name}</strong>
            </p>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end space-x-4">
        <button className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition">
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          className="px-4 py-2 rounded-lg bg-cyan-200 text-cyan-800 hover:bg-cyan-300 transition disabled:opacity-50"
          disabled={!selectedFile}
        >
          Submit
        </button>
      </div>
    </div>
  );
}
