// ==============================================================================
// SpendWise - Transaction List Component
// ==============================================================================
// Description:
// Fetches and displays all user transactions ordered by date descending.
// Includes real-time multi-filters (search, type, category, date range),
// live filtered totals, CSV export, and a 6-month sample data loader.
// ==============================================================================

import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { loadSampleData } from '../../lib/sampleData';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from './TransactionModal';
import {
  Pencil,
  Trash2,
  Plus,
  Repeat,
  Inbox,
  AlertCircle,
  Search,
  RotateCcw,
  Download,
  Sparkles,
} from 'lucide-react';
import '../../styles/transactions.css';

// Helper function to format numeric currency to Indian Rupees (₹)
export const formatCurrency = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(num);
};

// Helper function to format YYYY-MM-DD date strings to DD/MM/YYYY
export const formatDisplayDate = (dateStr) => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};

const ALL_CATEGORIES = Array.from(
  new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])
);

const TransactionList = ({
  onOpenAddModal,
  onEditTransaction,
  refreshTrigger,
  onRefresh,
}) => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [loadingSample, setLoadingSample] = useState(false);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Fetch transactions from Supabase
  const fetchTransactions = async () => {
    if (!user) return;
    setLoading(true);
    setError('');

    try {
      const { data, error: fetchError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setTransactions(data || []);
    } catch (err) {
      console.error('Error fetching transactions:', err);
      setError('Could not load transactions. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [user, refreshTrigger]);

  // Available categories for the Category dropdown based on selected Type
  const availableCategories = useMemo(() => {
    if (typeFilter === 'income') return INCOME_CATEGORIES;
    if (typeFilter === 'expense') return EXPENSE_CATEGORIES;
    return ALL_CATEGORIES;
  }, [typeFilter]);

  // Apply real filters to transactions
  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (startDate && tx.date < startDate) return false;
      if (endDate && tx.date > endDate) return false;

      if (query) {
        const noteMatch = (tx.note || '').toLowerCase().includes(query);
        const categoryMatch = (tx.category || '').toLowerCase().includes(query);
        if (!noteMatch && !categoryMatch) return false;
      }

      return true;
    });
  }, [transactions, searchQuery, typeFilter, categoryFilter, startDate, endDate]);

  // Real-time formula totals for the filtered list
  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    filteredTransactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'income') income += amt;
      else if (tx.type === 'expense') expense += amt;
    });
    return {
      income,
      expense,
      net: income - expense,
    };
  }, [filteredTransactions]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      typeFilter !== 'all' ||
      categoryFilter !== 'all' ||
      startDate ||
      endDate
  );

  const handleResetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setStartDate('');
    setEndDate('');
  };

  // Export currently filtered transactions to CSV
  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) return;

    const headers = ['Date', 'Type', 'Category', 'Note', 'Recurring', 'Amount (INR)'];
    const rows = filteredTransactions.map((tx) => [
      formatDisplayDate(tx.date),
      tx.type,
      tx.category,
      `"${(tx.note || '').replace(/"/g, '""')}"`,
      tx.is_recurring ? 'Yes' : 'No',
      Number(tx.amount).toFixed(2),
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `spendwise-transactions-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Load 6 months of realistic demo data
  const handleLoadSampleData = async () => {
    const confirmed = window.confirm(
      'This will add 6 months of realistic sample transactions, budgets, and savings goals to your account. Continue?'
    );
    if (!confirmed) return;

    setLoadingSample(true);
    setError('');
    try {
      await loadSampleData(user.id);
      await fetchTransactions();
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Error loading sample data:', err);
      setError(err.message || 'Failed to load sample data.');
    } finally {
      setLoadingSample(false);
    }
  };

  // Handle Deleting a Transaction
  const handleDelete = async (tx) => {
    const isConfirmed = window.confirm(
      `Are you sure you want to delete this ${tx.type} of ${formatCurrency(
        tx.amount
      )} (${tx.category})?`
    );

    if (!isConfirmed) return;

    setDeletingId(tx.id);
    try {
      const { error: deleteError } = await supabase
        .from('transactions')
        .delete()
        .eq('id', tx.id);

      if (deleteError) throw deleteError;

      setTransactions((prev) => prev.filter((item) => item.id !== tx.id));
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Error deleting transaction:', err);
      alert('Failed to delete transaction. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  // 1. Loading State
  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your transactions...</p>
      </div>
    );
  }

  return (
    <div className="transactions-container">
      {/* Header bar */}
      <div className="transactions-header-bar">
        <div>
          <h2 className="transactions-header-title">Transactions</h2>
          <p className="transactions-subtitle">
            View, filter, export, and organize all your financial activities
          </p>
        </div>
        <div className="transactions-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleLoadSampleData}
            disabled={loadingSample}
            title="Insert 6 months of sample transactions, budgets, and goals"
          >
            <Sparkles size={16} />
            <span>{loadingSample ? 'Loading...' : 'Load Sample Data'}</span>
          </button>
          {transactions.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExportCSV}
              disabled={filteredTransactions.length === 0}
              title="Download filtered transactions as CSV"
            >
              <Download size={16} />
              <span>Export CSV</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={onOpenAddModal}
          >
            <Plus size={18} />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Multi-Filter Bar (shown whenever user has transactions) */}
      {transactions.length > 0 && (
        <div className="filters-card">
          <div className="filters-grid">
            {/* Search by Note or Category */}
            <div className="filter-field">
              <label className="filter-label" htmlFor="filter-search">
                Search
              </label>
              <div className="filter-input-wrapper">
                <Search size={15} className="filter-input-icon" />
                <input
                  id="filter-search"
                  type="text"
                  className="form-control filter-search-input"
                  placeholder="Search note or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Type Filter */}
            <div className="filter-field">
              <label className="filter-label" htmlFor="filter-type">
                Type
              </label>
              <select
                id="filter-type"
                className="form-control"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setCategoryFilter('all');
                }}
              >
                <option value="all">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            {/* Category Filter */}
            <div className="filter-field">
              <label className="filter-label" htmlFor="filter-category">
                Category
              </label>
              <select
                id="filter-category"
                className="form-control"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">All Categories</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Start Date */}
            <div className="filter-field">
              <label className="filter-label" htmlFor="filter-start-date">
                From Date
              </label>
              <input
                id="filter-start-date"
                type="date"
                className="form-control"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            {/* End Date */}
            <div className="filter-field">
              <label className="filter-label" htmlFor="filter-end-date">
                To Date
              </label>
              <input
                id="filter-end-date"
                type="date"
                className="form-control"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            {/* Reset Filters Button */}
            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleResetFilters}
                title="Clear all filters"
              >
                <RotateCcw size={15} />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Real-time Filtered Formula Summary */}
          <div className="filtered-summary-bar">
            <span>
              Showing <strong>{filteredTransactions.length}</strong> of{' '}
              <strong>{transactions.length}</strong> transactions
            </span>
            <div className="filtered-summary-metrics">
              <span>
                Income:{' '}
                <strong className="amount-income">
                  + {formatCurrency(filteredTotals.income)}
                </strong>
              </span>
              <span>
                Expenses:{' '}
                <strong className="amount-expense">
                  - {formatCurrency(filteredTotals.expense)}
                </strong>
              </span>
              <span>
                Net:{' '}
                <strong
                  className={
                    filteredTotals.net >= 0 ? 'amount-income' : 'amount-expense'
                  }
                >
                  {filteredTotals.net >= 0 ? '+ ' : ''}
                  {formatCurrency(filteredTotals.net)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Empty State: No transactions at all */}
      {transactions.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Inbox size={28} />
          </div>
          <h3 className="empty-state-title">No transactions yet</h3>
          <p className="empty-state-desc">
            Keep track of where your money goes. Add your first entry or load 6 months of sample data to explore!
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onOpenAddModal}
            >
              <Plus size={18} />
              <span>Add Your First Transaction</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleLoadSampleData}
              disabled={loadingSample}
            >
              <Sparkles size={16} />
              <span>{loadingSample ? 'Loading...' : 'Load 6-Month Sample Data'}</span>
            </button>
          </div>
        </div>
      ) : filteredTransactions.length === 0 ? (
        /* Empty State: Filters matched nothing */
        <div className="empty-state">
          <div className="empty-state-icon">
            <Search size={26} />
          </div>
          <h3 className="empty-state-title">No matching transactions</h3>
          <p className="empty-state-desc">
            No transactions matched your current search or filter criteria.
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleResetFilters}
          >
            <RotateCcw size={16} />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        /* Transactions Table */
        <div className="table-responsive">
          <table className="transactions-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Note / Details</th>
                <th>Type</th>
                <th>Amount</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((tx) => {
                const isIncome = tx.type === 'income';
                return (
                  <tr key={tx.id}>
                    {/* Date (DD/MM/YYYY) */}
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {formatDisplayDate(tx.date)}
                    </td>

                    {/* Category & Recurring Tag */}
                    <td>
                      <span className="category-pill">
                        {tx.category}
                      </span>
                      {tx.is_recurring && (
                        <span className="recurring-tag" title="Monthly recurring">
                          <Repeat size={12} />
                          <span>Monthly</span>
                        </span>
                      )}
                    </td>

                    {/* Note / Description */}
                    <td>
                      {tx.note ? (
                        <span>{tx.note}</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>

                    {/* Type Badge */}
                    <td>
                      <span
                        className={`badge ${
                          isIncome ? 'badge-income' : 'badge-expense'
                        }`}
                      >
                        {isIncome ? 'Income' : 'Expense'}
                      </span>
                    </td>

                    {/* Amount formatted with ₹ */}
                    <td>
                      <span
                        className={`amount-text ${
                          isIncome ? 'amount-income' : 'amount-expense'
                        }`}
                      >
                        {isIncome ? '+ ' : '- '}
                        {formatCurrency(tx.amount)}
                      </span>
                    </td>

                    {/* Action buttons (Edit & Delete) */}
                    <td style={{ textAlign: 'right' }}>
                      <div
                        className="action-buttons"
                        style={{ justifyContent: 'flex-end' }}
                      >
                        <button
                          type="button"
                          className="btn-icon-action"
                          onClick={() => onEditTransaction(tx)}
                          title="Edit transaction"
                          aria-label="Edit transaction"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon-action delete-action"
                          onClick={() => handleDelete(tx)}
                          disabled={deletingId === tx.id}
                          title="Delete transaction"
                          aria-label="Delete transaction"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TransactionList;
