import { useState, useEffect, useCallback } from 'react';
import { expenseAPI } from '../services/api';

export const useExpenses = (initialFilters = {}) => {
  const [expenses, setExpenses] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    partially_approved: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    limit: 10,
  });
  const [filters, setFilters] = useState(initialFilters);
  // Fetch expenses with current filters and pagination
  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const queryParams = {
        page: pagination.currentPage,
        limit: pagination.limit,
        ...filters,
      };
      
      console.log('useExpenses: Fetching with params:', queryParams);
      
      const response = await expenseAPI.getExpenses(queryParams);
      
      console.log('useExpenses: API response:', response);
      
      if (response.success) {
        const expenses = response.data.expenses || [];
        console.log('useExpenses: Setting expenses:', expenses.length, 'items');
        setExpenses(expenses);
        setPagination(prev => ({
          ...prev,
          totalPages: response.data.pagination?.totalPages || 1,
          currentPage: response.data.pagination?.currentPage || 1,
        }));
      } else {
        console.error('useExpenses: API returned non-success response:', response);
        setExpenses([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch expenses');
      console.error('Error fetching expenses:', err);
      // Set empty array on error to prevent UI issues
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.currentPage, pagination.limit]);
  // Fetch expense statistics
  const fetchStats = useCallback(async () => {
    try {
      console.log('useExpenses: Fetching stats with filters:', filters);
      const response = await expenseAPI.getExpenseStats(filters);
      console.log('useExpenses: Stats response:', response);
      
      if (response.success) {
        console.log('useExpenses: Setting stats:', response.data);
        setStats(response.data);
      } else {
        console.error('useExpenses: Stats API returned non-success response:', response);
        setStats({
          total: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
          partially_approved: 0,
          totalOriginalAmount: 0,
          totalApprovedAmount: 0,
          totalPendingAmount: 0,
          totalRejectedAmount: 0,
          totalSavings: 0,
        });
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
      // Set default stats on error
      setStats({
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        partially_approved: 0,
        totalOriginalAmount: 0,
        totalApprovedAmount: 0,
        totalPendingAmount: 0,
        totalRejectedAmount: 0,
        totalSavings: 0,
      });
    }
  }, [filters]);

  // Create new expense
  const createExpense = useCallback(async (formData) => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🎯 useExpenses: Creating expense...');
      
      const response = await expenseAPI.createExpense(formData);
      
      console.log('📨 useExpenses: API response:', response);
      
      if (response.success) {
        console.log('✅ useExpenses: Expense created successfully');
        // Refresh data
        await Promise.all([fetchExpenses(), fetchStats()]);
        return { success: true, data: response.data };
      }
      
      console.log('❌ useExpenses: API returned non-success response');
      return { success: false, error: response.message || 'Failed to create expense' };
    } catch (err) {
      const errorMessage = err.message || 'Failed to create expense';
      console.error('💥 useExpenses: Error creating expense:', err);
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [fetchExpenses, fetchStats]);

  // Update expense status
  const updateExpenseStatus = useCallback(async (expenseId, statusData) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await expenseAPI.updateExpenseStatus(expenseId, statusData);
      
      if (response.success) {
        // Refresh data
        await Promise.all([fetchExpenses(), fetchStats()]);
        return { success: true, data: response.data };
      }
      
      return { success: false, error: 'Failed to update expense status' };
    } catch (err) {
      const errorMessage = err.message || 'Failed to update expense status';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [fetchExpenses, fetchStats]);

  // Delete expense
  const deleteExpense = useCallback(async (expenseId) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await expenseAPI.deleteExpense(expenseId);
      
      if (response.success) {
        // Refresh data
        await Promise.all([fetchExpenses(), fetchStats()]);
        return { success: true };
      }
      
      return { success: false, error: 'Failed to delete expense' };
    } catch (err) {
      const errorMessage = err.message || 'Failed to delete expense';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [fetchExpenses, fetchStats]);

  // Update filters
  const updateFilters = useCallback((newFilters) => {
    // Clean up empty string values - use original field names as backend now supports them
    const cleanedFilters = Object.entries({ ...filters, ...newFilters })
      .reduce((acc, [key, value]) => {
        if (value !== "" && value !== null && value !== undefined) {
          acc[key] = value;
        }
        return acc;
      }, {});
    
    console.log('useExpenses: Updating filters from:', filters, 'to:', cleanedFilters);
    setFilters(cleanedFilters);
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  }, [filters]);

  // Reset filters
  const resetFilters = useCallback(() => {
    setFilters(initialFilters);
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  }, [initialFilters]);

  // Change page
  const changePage = useCallback((newPage) => {
    setPagination(prev => ({ ...prev, currentPage: newPage }));
  }, []);

  // Retry on error
  const retry = useCallback(() => {
    setError(null);
    fetchExpenses();
    fetchStats();
  }, [fetchExpenses, fetchStats]);

  // Initial data fetch
  useEffect(() => {
    fetchExpenses();
    fetchStats();
  }, [fetchExpenses, fetchStats]);

  return {
    // Data
    expenses,
    stats,
    loading,
    error,
    pagination,    filters,
    
    // Actions
    createExpense,
    updateExpenseStatus,
    updateFilters,
    resetFilters,
    changePage,
    retry,
    refetch: fetchExpenses,
  };
};

export default useExpenses;
