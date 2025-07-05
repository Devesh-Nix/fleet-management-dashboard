import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  Tabs,
  TabsHeader,
  Tab,
  Typography,
  Button,
  Input,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
} from "@material-tailwind/react";

export default function ExpenseReport() {
  const [vehicles, setVehicles] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [editData, setEditData] = useState({ amount: "", remarks: "" });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const [formData, setFormData] = useState({
    selectedVehicle: "",
    expenseType: "",
    expenseDate: "",
    expenseAmount: "",
    remarks: "",
    uploadedFile: null,
  });

  useEffect(() => {
    // Mock vehicles data
    setVehicles([
      { vehicleNumber: "MH12AB1234" },
      { vehicleNumber: "MH14CD5678" },
      { vehicleNumber: "DL8CAF9101" },
      { vehicleNumber: "KA05GH2345" },
      { vehicleNumber: "GJ01IJ6789" },
    ]);

    // Mock expenses data
    setExpenses([
      {
        id: 1,
        selectedVehicle: "MH12AB1234",
        expenseType: "fuel",
        expenseDate: "2025-06-20",
        amount: 1500,
        remarks: "Refueled at BPCL",
        approvalStatus: null,
        uploadedFile: new File(["dummy"], "receipt1.pdf", { type: "application/pdf" })
      },
      {
        id: 2,
        selectedVehicle: "MH14CD5678",
        expenseType: "repair",
        expenseDate: "2025-06-18",
        amount: 3200,
        remarks: "Brake pads replacement",
        approvalStatus: "Approved",
        uploadedFile: new File(["dummy"], "receipt2.jpg", { type: "image/jpeg" })
      },
      {
        id: 3,
        selectedVehicle: "DL8CAF9101",
        expenseType: "fine",
        expenseDate: "2025-06-17",
        amount: 500,
        remarks: "Parking violation",
        approvalStatus: "Rejected",
        uploadedFile: null
      },
    ]);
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
        expenseType: "",
        expenseDate: "",
        expenseAmount: "",
        remarks: "",
        uploadedFile: null,
      });
      setAddDialogOpen(false);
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

  const renderAddExpenseForm = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Typography variant="small">Select Vehicle</Typography>
          <select
            name="selectedVehicle"
            value={formData.selectedVehicle}
            onChange={handleInputChange}
            className="w-full p-2 border border-gray-300 rounded-lg"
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
          <Typography variant="small">Expense Type *</Typography>
          <select
            name="expenseType"
            value={formData.expenseType}
            onChange={handleInputChange}
            className="w-full p-2 border border-gray-300 rounded-lg"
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
          <Typography variant="small">Expense Date *</Typography>
          <input
            type="date"
            name="expenseDate"
            value={formData.expenseDate}
            onChange={handleInputChange}
            className="w-full p-2 border border-gray-300 rounded-lg"
          />
        </div>
        <div>
          <Typography variant="small">Expense Amount *</Typography>
          <Input
            name="expenseAmount"
            type="number"
            value={formData.expenseAmount}
            onChange={handleInputChange}
            placeholder="Enter amount"
          />
        </div>
      </div>
      <div>
        <Typography variant="small">Upload Receipt</Typography>
        {!formData.uploadedFile ? (
          <label htmlFor="file-upload" className="block border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer">
            <input type="file" id="file-upload" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
            <div className="text-gray-500">Click to upload or drag file here</div>
          </label>
        ) : (
          <div className="flex justify-between items-center border p-2 rounded-lg">
            <div>
              <p className="text-sm font-medium">{formData.uploadedFile.name}</p>
              <p className="text-xs text-gray-500">{(formData.uploadedFile.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
            <Button size="sm" variant="text" color="red" onClick={removeFile}>Remove</Button>
          </div>
        )}
      </div>
      <div>
        <Typography variant="small">Remarks</Typography>
        <textarea
          name="remarks"
          value={formData.remarks}
          onChange={handleInputChange}
          rows={3}
          className="w-full p-2 border border-gray-300 rounded-lg resize-none"
          placeholder="Enter any remarks"
        />
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <Typography variant="h5">Expense Report</Typography>
        <Button color="blue" onClick={() => setAddDialogOpen(true)}>
          Add Expense
        </Button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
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

      {/* Add Expense Modal */}
      <Dialog open={addDialogOpen} handler={() => setAddDialogOpen(false)} size="xl">
        <DialogHeader>Add New Expense</DialogHeader>
        <DialogBody className="overflow-y-auto max-h-[70vh]">{renderAddExpenseForm()}</DialogBody>
        <DialogFooter>
          <Button variant="text" color="gray" onClick={() => setAddDialogOpen(false)} className="mr-2">Cancel</Button>
          <Button color="blue" onClick={handleAddExpense}>Add Expense</Button>
        </DialogFooter>
      </Dialog>

      {/* File Preview Modal */}
      <Dialog open={previewOpen} size="lg" handler={() => setPreviewOpen(false)}>
        <div className="flex justify-between items-center px-4 py-2 border-b">
          <Typography variant="h6">File Preview</Typography>
          <Button size="sm" variant="text" color="red" onClick={() => setPreviewOpen(false)}>Close</Button>
        </div>
        <div className="p-4">
          {previewFile && previewFile instanceof File ? (
            previewFile.type.startsWith("image/") ? (
              <img src={URL.createObjectURL(previewFile)} alt="Preview" className="w-full max-h-[70vh] object-contain rounded" />
            ) : (
              <iframe src={URL.createObjectURL(previewFile)} title="PDF Preview" className="w-full h-[70vh] border rounded" />
            )
          ) : (
            <Typography className="text-center">Invalid or missing file</Typography>
          )}
        </div>
      </Dialog>
    </div>
  );
}
