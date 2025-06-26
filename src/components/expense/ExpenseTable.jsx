import React, { useState } from 'react';
import {
  Typography,
  Button,
  Input,
  Select,
  Option,
  Dialog,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Textarea,
} from '@material-tailwind/react';
import StatusBadge from '../common/StatusBadge';
import LoadingSpinner from '../common/LoadingSpinner';
import { 
  formatCurrency, 
  formatDate, 
  getExpenseTypeLabel,
  calculateSavings,
  EXPENSE_STATUS 
} from '../../utils/expenseUtils';

const ExpenseTable = ({ 
  expenses = [], 
  loading = false, 
  onStatusUpdate, 
  onDelete,
  onFilePreview 
}) => {
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [editData, setEditData] = useState({ 
    approvedAmount: '', 
    adminRemarks: '' 
  });
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState(null);

  const handlePartialClick = (expense) => {
    setEditingExpenseId(expense._id);
    setEditData({
      approvedAmount: expense.originalAmount.toString(),
      adminRemarks: expense.adminRemarks || ''
    });
  };

  const handleEditCancel = () => {
    setEditingExpenseId(null);
    setEditData({ approvedAmount: '', adminRemarks: '' });
  };
  const handleEditSave = async (expenseId) => {
    if (!editData.approvedAmount || parseFloat(editData.approvedAmount) < 0) {
      alert('Please enter a valid approved amount');
      return;
    }

    const result = await onStatusUpdate(expenseId, {
      status: EXPENSE_STATUS.PARTIALLY_APPROVED,
      approvedAmount: parseFloat(editData.approvedAmount),
      adminRemarks: editData.adminRemarks,
    });

    if (result?.success) {
      setEditingExpenseId(null);
      setEditData({ approvedAmount: '', adminRemarks: '' });
    } else {
      alert('Failed to update expense status. Please try again.');
    }
  };
  const handleStatusChange = async (expenseId, status) => {
    const result = await onStatusUpdate(expenseId, { status });
    if (!result?.success) {
      alert('Failed to update expense status. Please try again.');
    }
  };

  const handleDeleteClick = (expense) => {
    setExpenseToDelete(expense);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (expenseToDelete) {
      const result = await onDelete(expenseToDelete._id);
      if (result?.success) {
        setDeleteConfirmOpen(false);
        setExpenseToDelete(null);
      }
    }
  };

  const renderActionCell = (expense) => {
    if (expense.status === EXPENSE_STATUS.PENDING) {
      if (editingExpenseId === expense._id) {
        return (
          <div className="flex flex-col gap-2 min-w-48">
            <Input
              type="number"
              step="0.01"
              min="0"
              value={editData.approvedAmount}
              onChange={(e) => setEditData(prev => ({ ...prev, approvedAmount: e.target.value }))}
              size="sm"
              label="Approved Amount"
            />
            <Textarea
              value={editData.adminRemarks}
              onChange={(e) => setEditData(prev => ({ ...prev, adminRemarks: e.target.value }))}
              size="sm"
              label="Admin Remarks"
              rows={2}
            />
            <div className="flex gap-1">
              <Button
                size="sm"
                color="amber"
                className="text-xs"
                onClick={() => handleEditSave(expense._id)}
                disabled={loading}
              >
                Save
              </Button>
              <Button
                size="sm"
                variant="outlined"
                className="text-xs"
                onClick={handleEditCancel}
              >
                Cancel
              </Button>
            </div>
          </div>
        );
      }

      return (
        <div className="flex flex-wrap gap-1">
          <Button
            size="sm"
            variant="outlined"
            color="green"
            className="text-xs"
            onClick={() => handleStatusChange(expense._id, EXPENSE_STATUS.APPROVED)}
            disabled={loading}
          >
            ✓ Approve
          </Button>
          <Button
            size="sm"
            variant="outlined"
            color="red"
            className="text-xs"
            onClick={() => handleStatusChange(expense._id, EXPENSE_STATUS.REJECTED)}
            disabled={loading}
          >
            ✗ Reject
          </Button>
          <Button
            size="sm"
            variant="outlined"
            color="amber"
            className="text-xs"
            onClick={() => handlePartialClick(expense)}
          >
            ⚠ Partial
          </Button>
          <Button
            size="sm"
            variant="outlined"
            color="red"
            className="text-xs"
            onClick={() => handleDeleteClick(expense)}
          >
            🗑 Delete
          </Button>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2">
        <StatusBadge status={expense.status} />
        {(expense.status === EXPENSE_STATUS.APPROVED || expense.status === EXPENSE_STATUS.REJECTED) && (
          <Button
            size="sm"
            variant="outlined"
            color="red"
            className="text-xs"
            onClick={() => handleDeleteClick(expense)}
          >
            🗑
          </Button>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Typography variant="h6" className="mb-2">No expenses found</Typography>
        <Typography variant="small">Try adjusting your filters or add a new expense</Typography>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        <table className="min-w-full table-auto text-sm text-gray-700 bg-white">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Actions</th>
              <th className="px-4 py-3 text-left font-semibold">Vehicle</th>
              <th className="px-4 py-3 text-left font-semibold">Driver</th>
              <th className="px-4 py-3 text-left font-semibold">Date</th>
              <th className="px-4 py-3 text-left font-semibold">Type</th>
              <th className="px-4 py-3 text-left font-semibold">Original Amount</th>
              <th className="px-4 py-3 text-left font-semibold">Approved Amount</th>
              <th className="px-4 py-3 text-left font-semibold">Savings</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-left font-semibold">Remarks</th>
              <th className="px-4 py-3 text-left font-semibold">Receipt</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((expense) => {
              const savings = calculateSavings(expense.originalAmount, expense.approvedAmount);
              
              return (
                <tr key={expense._id} className="hover:bg-gray-50 border-b border-gray-100">
                  <td className="px-4 py-3 align-top">
                    {renderActionCell(expense)}
                  </td>
                  
                  <td className="px-4 py-3">
                    <Typography variant="small" className="font-medium">
                      {expense.vehicleNumber || '-'}
                    </Typography>
                  </td>
                  
                  <td className="px-4 py-3">
                    <Typography variant="small">
                      {expense.driverName || '-'}
                    </Typography>
                  </td>
                  
                  <td className="px-4 py-3">
                    <Typography variant="small">
                      {formatDate(expense.expenseDate)}
                    </Typography>
                  </td>
                  
                  <td className="px-4 py-3">
                    <Typography variant="small" className="capitalize">
                      {getExpenseTypeLabel(expense.expenseType)}
                    </Typography>
                  </td>
                  
                  <td className="px-4 py-3">
                    <Typography variant="small" className="font-medium">
                      {formatCurrency(expense.originalAmount)}
                    </Typography>
                  </td>
                  
                  <td className="px-4 py-3">
                    <Typography 
                      variant="small" 
                      className={`font-medium ${
                        expense.originalAmount !== expense.approvedAmount 
                          ? 'text-amber-600' 
                          : ''
                      }`}
                    >
                      {formatCurrency(expense.approvedAmount)}
                    </Typography>
                  </td>
                  
                  <td className="px-4 py-3">
                    {savings.amount !== 0 && (
                      <div className={`text-xs ${savings.isSaving ? 'text-green-600' : 'text-red-600'}`}>
                        {savings.isSaving ? '↓' : '↑'} {formatCurrency(Math.abs(savings.amount))}
                        <br />
                        ({Math.abs(savings.percentage).toFixed(1)}%)
                      </div>
                    )}
                  </td>
                  
                  <td className="px-4 py-3">
                    <StatusBadge status={expense.status} />
                    {expense.approvalDate && (
                      <Typography variant="small" className="text-gray-500 mt-1">
                        {formatDate(expense.approvalDate)}
                      </Typography>
                    )}
                  </td>
                  
                  <td className="px-4 py-3 max-w-xs">
                    <div className="space-y-1">
                      {expense.remarks && (
                        <div className="truncate text-gray-600" title={expense.remarks}>
                          <strong>User:</strong> {expense.remarks}
                        </div>
                      )}
                      {expense.adminRemarks && (
                        <div className="truncate text-blue-600" title={expense.adminRemarks}>
                          <strong>Admin:</strong> {expense.adminRemarks}
                        </div>
                      )}
                      {!expense.remarks && !expense.adminRemarks && '-'}
                    </div>
                  </td>
                  
                  <td className="px-4 py-3">
                    {expense.receiptFile ? (
                      <Button
                        size="sm"
                        variant="text"
                        color="blue"
                        onClick={() => onFilePreview(expense)}
                        className="text-xs"
                      >
                        {expense.receiptFile.mimetype?.startsWith('image/') ? '🖼️ Image' : '📄 PDF'}
                      </Button>
                    ) : (
                      <Typography variant="small" className="text-gray-400">
                        No file
                      </Typography>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} handler={() => setDeleteConfirmOpen(false)}>
        <DialogHeader>Confirm Delete</DialogHeader>
        <DialogBody>
          Are you sure you want to delete this expense? This action cannot be undone.
          {expenseToDelete && (
            <div className="mt-4 p-4 bg-gray-50 rounded">
              <Typography variant="small">
                <strong>Vehicle:</strong> {expenseToDelete.vehicleNumber}<br />
                <strong>Amount:</strong> {formatCurrency(expenseToDelete.originalAmount)}<br />
                <strong>Type:</strong> {getExpenseTypeLabel(expenseToDelete.expenseType)}<br />
                <strong>Date:</strong> {formatDate(expenseToDelete.expenseDate)}
              </Typography>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button 
            variant="text" 
            color="gray" 
            onClick={() => setDeleteConfirmOpen(false)}
            className="mr-2"
          >
            Cancel
          </Button>
          <Button 
            variant="gradient" 
            color="red" 
            onClick={handleDeleteConfirm}
            disabled={loading}
          >
            {loading ? <LoadingSpinner size="sm" /> : 'Delete'}
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
};

export default ExpenseTable;
