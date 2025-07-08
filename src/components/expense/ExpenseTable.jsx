import React, { useState } from 'react';
import {
  Typography,
  Button,
  Input,
  Select,
  Option,
  Textarea,
} from '@material-tailwind/react';
import LoadingSpinner from '../common/LoadingSpinner';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getExpenseTypeLabel,
  calculateSavings,
  getVehicleNumber,
  getDriverName,
  EXPENSE_STATUS,
  getDurationDifference // Added getDurationDifference import
} from '../../utils/expenseUtils';

const ExpenseTable = ({
  expenses = [],
  loading = false,
  onStatusUpdate,
  onFilePreview
}) => {
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [editData, setEditData] = useState({
    approvedAmount: '',
    adminRemarks: ''
  });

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
                className="text-xs px-2 py-1"
                onClick={() => handleEditSave(expense._id)}
                disabled={loading}
              >
                Save
              </Button>
              <Button
                size="sm"
                variant="outlined"
                className="text-xs px-2 py-1"
                onClick={handleEditCancel}
              >
                Cancel
              </Button>
            </div>
          </div>
        );
      }

      return (
        <div className="flex gap-1 whitespace-nowrap">
          <Button
            size="sm"
            variant="outlined"
            color="green"
            className="text-xs px-2 py-1"
            onClick={() => handleStatusChange(expense._id, EXPENSE_STATUS.APPROVED)}
            disabled={loading}
          >
            ✓ Approve
          </Button>
          <Button
            size="sm"
            variant="outlined"
            color="red"
            className="text-xs px-2 py-1"
            onClick={() => handleStatusChange(expense._id, EXPENSE_STATUS.REJECTED)}
            disabled={loading}
          >
            ✗ Reject
          </Button>
          <Button
            size="sm"
            variant="outlined"
            color="amber"
            className="text-xs px-2 py-1"
            onClick={() => handlePartialClick(expense)}
          >
            ⚠ Partial
          </Button>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2">
        <Typography variant="small" className="text-gray-500">
          {expense.status.replace('_', ' ').toUpperCase()}
        </Typography>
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
              <th className="px-4 py-3 text-left font-semibold">Submit Date/Time</th>
              <th className="px-4 py-3 text-left font-semibold">Type</th>
              <th className="px-4 py-3 text-left font-semibold">Original Amount</th>
              <th className="px-4 py-3 text-left font-semibold">Approved Amount</th>
              <th className="px-4 py-3 text-left font-semibold">Savings</th>
              <th className="px-4 py-3 text-left font-semibold">Action Date/Time</th> {/* New Header */}
              <th className="px-4 py-3 text-left font-semibold">Resolve Duration</th> {/* New Header */}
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
                    <Typography variant="small" className="font-medium whitespace-nowrap">
                      {getVehicleNumber(expense)}
                    </Typography>
                  </td>

                  <td className="px-4 py-3">
                    <Typography variant="small" className="whitespace-nowrap">
                      {getDriverName(expense)}
                    </Typography>
                  </td>
                  <td className="px-4 py-3">
                    <Typography variant="small" className="whitespace-nowrap">
                      {formatDateTime(expense.expenseDate)}
                    </Typography>
                  </td>
                  <td className="px-4 py-3">
                    <Typography variant="small" className="capitalize whitespace-nowrap">
                      {getExpenseTypeLabel(expense.expenseType)}
                    </Typography>
                  </td>

                  <td className="px-4 py-3">
                    <Typography variant="small" className="font-medium whitespace-nowrap">
                      {formatCurrency(expense.originalAmount)}
                    </Typography>
                  </td>

                  <td className="px-4 py-3">
                    <Typography
                      variant="small"
                      className={`font-medium whitespace-nowrap ${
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
                      <div className={`text-xs whitespace-nowrap ${savings.isSaving ? 'text-green-600' : 'text-red-600'}`}>
                        {savings.isSaving ? '↓' : '↑'} {formatCurrency(Math.abs(savings.amount))} ({Math.abs(savings.percentage).toFixed(1)}%)
                      </div>
                    )}
                  </td>
                  {/* Action Date/Time column */}
                  <td className="px-4 py-3">
                    <div className="whitespace-nowrap">
                      {expense.status !== 'pending' && expense.approvalDate ?
                        formatDateTime(expense.approvalDate) :
                        expense.status !== 'pending' && expense.updatedAt ?
                          formatDateTime(expense.updatedAt) :
                          "-"
                      }
                    </div>
                  </td>
                  {/* Duration column */}
                  <td className="px-4 py-3">
                    <Typography variant="small" className="whitespace-nowrap text-gray-700">
                      {getDurationDifference(
                        expense.expenseDate,
                        expense.approvalDate || expense.updatedAt
                      )}
                    </Typography>
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <div className="truncate whitespace-nowrap">
                      {expense.remarks && expense.adminRemarks ? (
                        <span title={`User: ${expense.remarks} | Admin: ${expense.adminRemarks}`}>
                          <strong>User:</strong> {expense.remarks} | <strong>Admin:</strong> {expense.adminRemarks}
                        </span>
                      ) : expense.remarks ? (
                        <span title={expense.remarks}>
                          <strong>User:</strong> {expense.remarks}
                        </span>
                      ) : expense.adminRemarks ? (
                        <span title={expense.adminRemarks}>
                          <strong>Admin:</strong> {expense.adminRemarks}
                        </span>
                      ) : (
                        '-'
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {expense.receiptFile ? (
                      <Button
                        size="sm"
                        variant="text"
                        color="blue"
                        onClick={() => onFilePreview(expense)}
                        className="text-xs whitespace-nowrap"
                      >
                        {expense.receiptFile.mimetype?.startsWith('image/') ? '🖼️ Image' : '🖼️ Image'}
                      </Button>
                    ) : (
                      <Typography variant="small" className="text-gray-400 whitespace-nowrap">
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
    </>
  );
};

export default ExpenseTable;