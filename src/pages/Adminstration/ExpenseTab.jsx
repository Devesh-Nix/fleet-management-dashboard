import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Tabs,
  TabsHeader,
  TabsBody,
  Tab,
  TabPanel,
  Typography,
  Button,
  Input,
  Dialog,
} from "@material-tailwind/react";

export default function ExpenseTabs() {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("add-expense");
  const [expenses, setExpenses] = useState([]);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [editData, setEditData] = useState({ amount: "", remarks: "" });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);

  const [formData, setFormData] = useState({
    selectedVehicle: "",
    selectedDriver: "",
    expenseType: "",
    expenseDate: "",
    expenseAmount: "",
    remarks: "",
    uploadedFile: null,
  });

  useEffect(() => {
    fetch("https://api.veyza.in/veyza-api/v0/get-live-location")
      .then((res) => res.json())
      .then((data) => setVehicles(data.slice(0, 5)))
      .catch(console.error);
  }, []);

  useEffect(() => {
    async function fetchDrivers() {
      try {
        const response = await fetch("https://api.veyza.in/veyza-api/v0/driver/all-locations");
        const data = await response.json();
        if (data?.status) {
          setDrivers(data.data);
        } else {
          setError(data.message || "Failed to fetch driver data");
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingDrivers(false);
      }
    }
    fetchDrivers();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (
      file &&
      file.size <= 5 * 1024 * 1024 &&
      ["image/jpeg", "image/png", "image/jpg", "application/pdf"].includes(file.type)
    ) {
      setFormData((prev) => ({ ...prev, uploadedFile: file }));
    } else {
      alert("Invalid file. Max 5MB. Allowed: JPEG, PNG, PDF.");
    }
  };

  const removeFile = () => setFormData((prev) => ({ ...prev, uploadedFile: null }));

  const handleAddExpense = () => {
    if (formData.expenseAmount && formData.expenseType && formData.expenseDate) {
      const newExpense = {
        id: Date.now(),
        ...formData,
        amount: parseFloat(formData.expenseAmount),
        approvalStatus: null,
      };
      setExpenses((prev) => [...prev, newExpense]);
      setFormData({
        selectedVehicle: "",
        selectedDriver: "",
        expenseType: "",
        expenseDate: "",
        expenseAmount: "",
        remarks: "",
        uploadedFile: null,
      });
    }
  };

  const updateApprovalStatus = (id, status) => {
    setExpenses((prev) =>
      prev.map((exp) => (exp.id === id ? { ...exp, approvalStatus: status } : exp))
    );
  };

  const handlePartialClick = (expense) => {
    setEditingExpenseId(expense.id);
    setEditData({ amount: expense.amount.toFixed(2), remarks: expense.remarks || "" });
  };

  const savePartialUpdate = (id) => {
    setExpenses((prev) =>
      prev.map((exp) =>
        exp.id === id
          ? {
            ...exp,
            amount: parseFloat(editData.amount),
            remarks: editData.remarks,
            approvalStatus: "Partially Approved",
          }
          : exp
      )
    );
    setEditingExpenseId(null);
    setEditData({ amount: "", remarks: "" });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePreview = (file) => {
    setPreviewFile(file);
    setPreviewOpen(true);
  };

  const getExpenseCounts = () => {
    const approved = expenses.filter((e) => e.approvalStatus === "Approved").length;
    const rejected = expenses.filter((e) => e.approvalStatus === "Rejected").length;
    const partial = expenses.filter((e) => e.approvalStatus === "Partially Approved").length;
    const pending = expenses.filter((e) => !e.approvalStatus).length;
    return { total: expenses.length, approved, rejected, partial, pending };
  };

  const tabsData = [
    { label: "Add Expense", value: "add-expense" },
    { label: "All Expenses", value: "all-expenses" },
  ];

  const renderForm = () => (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <Typography variant="small" className="mb-3 font-semibold text-gray-700">Select Vehicle</Typography>
          <select
            name="selectedVehicle"
            value={formData.selectedVehicle}
            onChange={handleInputChange}
            className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all h-14"
          >
            <option value="">Select Vehicle</option>
            {vehicles.map((vehicle, index) => (
              <option key={index} value={vehicle.vehicleNumber}>
                {vehicle.vehicleNumber}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Typography variant="small" className="mb-3 font-semibold text-gray-700">Select Driver</Typography>
          <select
            name="selectedDriver"
            value={formData.selectedDriver}
            onChange={handleInputChange}
            className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all h-14"
            disabled={loadingDrivers}
          >
            <option value="">
              {loadingDrivers ? "Loading drivers..." : "Select Driver"}
            </option>
            {drivers.map((driver, index) => (
              <option key={index} value={driver.name || driver.driverName || driver.id}>
                {driver.name || driver.driverName || `Driver ${driver.id}`}
              </option>
            ))}
          </select>
          {error && (
            <Typography variant="small" color="red" className="mt-2">
              {error}
            </Typography>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <Typography variant="small" className="mb-3 font-semibold text-gray-700">Select Expense Type *</Typography>
          <select
            name="expenseType"
            value={formData.expenseType}
            onChange={handleInputChange}
            className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all h-14"
          >
            <option value="">Select Expense Type</option>
            <option value="maintenance">Maintenance</option>
            <option value="repair">Repair</option>
            <option value="service">Service</option>
            <option value="toll">Toll tax or Green Tax</option>
            <option value="fuel">CNG or Diesel</option>
            <option value="labour">Labour Charges</option>
            <option value="conveyance">Conveyance</option>
            <option value="fine">Police Challan</option>
            <option value="pass">Monthly Entry Pass</option>
            <option value="insurance">Insurance</option>
            <option value="food">Food</option>
            <option value="salary">Salary</option>
            <option value="parking">Parking</option>
            <option value="advance">Advance Payment</option>
            <option value="tyre">Tyre</option>
          </select>
        </div>
        <div>
          <Typography variant="small" className="mb-3 font-semibold text-gray-700">Expense Date *</Typography>
          <input
            type="date"
            name="expenseDate"
            value={formData.expenseDate}
            onChange={handleInputChange}
            className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all h-14"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <Typography variant="small" className="mb-3 font-semibold text-gray-700">Expense Amount *</Typography>
          <div className="relative">
            <Input
              name="expenseAmount"
              type="number"
              value={formData.expenseAmount}
              onChange={handleInputChange}
              placeholder="Enter amount"
              className="!h-14 !text-base"
              labelProps={{
                className: "hidden",
              }}
              containerProps={{
                className: "min-w-0",
              }}
            />
          </div>
        </div>
        <div>
          <Typography variant="small" className="mb-3 font-semibold text-gray-700">Upload Receipt</Typography>
          {!formData.uploadedFile ? (
            <label htmlFor="file-upload" className="block border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer h-14 flex items-center justify-center hover:border-blue-400 transition-colors">
              <input type="file" id="file-upload" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
              <div className="text-gray-500 text-sm">Click to upload or drag file here</div>
            </label>
          ) : (
            <div className="flex justify-between items-center border border-gray-300 p-3 rounded-lg h-14 bg-gray-50">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{formData.uploadedFile.name}</p>
                <p className="text-xs text-gray-500">{(formData.uploadedFile.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <Button size="sm" variant="text" color="red" onClick={removeFile} className="ml-2 flex-shrink-0">
                Remove
              </Button>
            </div>
          )}
        </div>
      </div>

      <div>
        <Typography variant="small" className="mb-3 font-semibold text-gray-700">Remarks</Typography>
        <textarea
          name="remarks"
          value={formData.remarks}
          onChange={handleInputChange}
          rows={4}
          className="w-full p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
          placeholder="Enter any remarks..."
        />
      </div>
    </div>
  );

  return (
    <div className="w-full max-w-6xl mx-auto p-4">
      <Card>
        <CardBody>
          <Tabs value={activeTab} onChange={setActiveTab}>
            <TabsHeader>
              {tabsData.map(({ label, value }) => (
                <Tab key={value} value={value}><Typography variant="h6">{label}</Typography></Tab>
              ))}
            </TabsHeader>
            <TabsBody>
              <TabPanel value="add-expense">
                {renderForm()}
                <div className="flex justify-end mt-6 gap-3">
                  <Button variant="outlined" color="gray" onClick={() => setActiveTab("all-expenses")}>Cancel</Button>
                  <Button color="blue" onClick={handleAddExpense}>Add Expense</Button>
                </div>
              </TabPanel>
              <TabPanel value="all-expenses">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                  {Object.entries(getExpenseCounts()).map(([key, val]) => (
                    <div key={key} className="bg-gray-50 p-4 rounded-lg border shadow-sm text-center">
                      <p className="text-sm capitalize">{key}</p>
                      <p className="text-lg font-bold">{val}</p>
                    </div>
                  ))}
                </div>
                <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
                  <table className="min-w-full table-auto text-sm text-gray-700 bg-white">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3 text-left">Action</th>
                        <th className="px-4 py-3 text-left">Vehicle</th>
                        <th className="px-4 py-3 text-left">Driver</th>
                        <th className="px-4 py-3 text-left">Date</th>
                        <th className="px-4 py-3 text-left">Expense Type</th>
                        <th className="px-4 py-3 text-left">Amount (₹)</th>
                        <th className="px-4 py-3 text-left">Remarks</th>
                        <th className="px-4 py-3 text-left">File</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenses.map((expense) => (
                        <tr key={expense.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            {expense.approvalStatus ? (
                              <div className="text-green-700 font-medium flex items-center gap-1">
                                ✅ {expense.approvalStatus}
                              </div>
                            ) : editingExpenseId === expense.id ? (
                              <div className="flex flex-col gap-2">
                                <Input
                                  type="number"
                                  name="amount"
                                  value={editData.amount}
                                  onChange={handleEditChange}
                                  size="sm"
                                  placeholder="Edit amount"
                                />
                                <Input
                                  type="text"
                                  name="remarks"
                                  value={editData.remarks}
                                  onChange={handleEditChange}
                                  size="sm"
                                  placeholder="Edit remarks"
                                />
                                <Button
                                  size="sm"
                                  color="amber"
                                  className="text-xs capitalize mt-1"
                                  onClick={() => savePartialUpdate(expense.id)}
                                >
                                  Save
                                </Button>
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                <Button size="sm" variant="outlined" color="green" className="text-xs" onClick={() => updateApprovalStatus(expense.id, "Approved")}>Approve</Button>
                                <Button size="sm" variant="outlined" color="red" className="text-xs" onClick={() => updateApprovalStatus(expense.id, "Rejected")}>Reject</Button>
                                <Button size="sm" variant="outlined" color="amber" className="text-xs" onClick={() => handlePartialClick(expense)}>Partial</Button>
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">{expense.selectedVehicle || "-"}</td>
                          <td className="px-4 py-3">{expense.selectedDriver || "-"}</td>
                          <td className="px-4 py-3">{expense.expenseDate}</td>
                          <td className="px-4 py-3 capitalize">{expense.expenseType}</td>
                          <td className="px-4 py-3">{expense.amount.toFixed(2)}</td>
                          <td className="px-4 py-3">{expense.remarks || "-"}</td>
                          <td className="px-4 py-3">
                            {expense.uploadedFile ? (
                              <button
                                onClick={() => handlePreview(expense.uploadedFile)}
                                className="text-blue-600 underline text-sm"
                              >
                                {expense.uploadedFile.type.startsWith("image/") ? "View Image" : "View PDF"}
                              </button>
                            ) : (
                              "-"
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TabPanel>
            </TabsBody>
          </Tabs>
        </CardBody>
      </Card>

      {/* File Preview Modal */}
      <Dialog open={previewOpen} size="lg" handler={() => setPreviewOpen(false)}>
        <div className="flex justify-between items-center px-4 py-2 border-b">
          <Typography variant="h6">File Preview</Typography>
          <Button size="sm" variant="text" color="red" onClick={() => setPreviewOpen(false)}>
            Close
          </Button>
        </div>
        <div className="p-4">
          {previewFile && previewFile instanceof File ? (
            previewFile.type.startsWith("image/") ? (
              <img
                src={URL.createObjectURL(previewFile)}
                alt="Preview"
                className="w-full max-h-[70vh] object-contain rounded"
              />
            ) : (
              <iframe
                src={URL.createObjectURL(previewFile)}
                title="PDF Preview"
                className="w-full h-[70vh] border rounded"
              />
            )
          ) : (
            <Typography className="text-center">Invalid or missing file</Typography>
          )}
        </div>
      </Dialog>
    </div>
  );
}