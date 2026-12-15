// ==============================================================================
// SpendWise - Sample Data Loader (6 Months Demo Dataset)
// ==============================================================================
// Description:
// Generates and inserts 6 months of realistic Indian Rupee (INR) transactions,
// category budgets, and savings goals into Supabase for the logged-in user.
// All dashboard totals, charts, budgets, and insights are computed from these
// real database rows using the app's live formulas.
// ==============================================================================

import { supabase } from './supabase';

// Helper to build a YYYY-MM-DD date string for (monthsAgo, dayOfMonth)
const buildDate = (monthsAgo, day) => {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const safeDay = Math.min(day, maxDay, monthsAgo === 0 ? now.getDate() : maxDay);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const dayStr = String(safeDay).padStart(2, '0');
  return `${year}-${month}-${dayStr}`;
};

// Build 6 months (current month + 5 previous months) of realistic transactions
const generateSampleTransactions = (userId) => {
  const rows = [];

  // Monthly templates for monthsAgo = 0..5
  const monthlyPlans = [
    // Month 0 (Current month)
    [
      { type: 'income', amount: 45000, category: 'Salary', day: 1, note: 'Monthly salary credit', is_recurring: true },
      { type: 'income', amount: 8500, category: 'Freelance', day: 6, note: 'UI design freelance project', is_recurring: false },
      { type: 'expense', amount: 12000, category: 'Rent', day: 2, note: 'Apartment monthly rent', is_recurring: true },
      { type: 'expense', amount: 2450, category: 'Bills', day: 4, note: 'Electricity, Wi-Fi & mobile recharge', is_recurring: true },
      { type: 'expense', amount: 3200, category: 'Food', day: 5, note: 'Weekly groceries & vegetables', is_recurring: false },
      { type: 'expense', amount: 1450, category: 'Travel', day: 7, note: 'Metro pass & cab rides', is_recurring: false },
      { type: 'expense', amount: 2800, category: 'Shopping', day: 9, note: 'Running shoes & essentials', is_recurring: false },
      { type: 'expense', amount: 1650, category: 'Food', day: 11, note: 'Dinner with friends', is_recurring: false },
      { type: 'expense', amount: 999, category: 'Entertainment', day: 12, note: 'Movie tickets & streaming', is_recurring: true },
    ],
    // Month 1 (1 month ago)
    [
      { type: 'income', amount: 45000, category: 'Salary', day: 1, note: 'Monthly salary credit', is_recurring: true },
      { type: 'income', amount: 5000, category: 'Gift', day: 14, note: 'Family festival gift', is_recurring: false },
      { type: 'expense', amount: 12000, category: 'Rent', day: 2, note: 'Apartment monthly rent', is_recurring: true },
      { type: 'expense', amount: 2300, category: 'Bills', day: 5, note: 'Electricity, Wi-Fi & water bill', is_recurring: true },
      { type: 'expense', amount: 4800, category: 'Food', day: 8, note: 'Groceries & dining out', is_recurring: false },
      { type: 'expense', amount: 3500, category: 'Shopping', day: 15, note: 'Clothing & accessories', is_recurring: false },
      { type: 'expense', amount: 1800, category: 'Health', day: 19, note: 'Pharmacy & dental checkup', is_recurring: false },
      { type: 'expense', amount: 2100, category: 'Travel', day: 23, note: 'Weekend train trip', is_recurring: false },
      { type: 'expense', amount: 1200, category: 'Entertainment', day: 26, note: 'Concert & snacks', is_recurring: false },
    ],
    // Month 2 (2 months ago)
    [
      { type: 'income', amount: 45000, category: 'Salary', day: 1, note: 'Monthly salary credit', is_recurring: true },
      { type: 'income', amount: 12000, category: 'Freelance', day: 18, note: 'React dashboard gig', is_recurring: false },
      { type: 'expense', amount: 12000, category: 'Rent', day: 2, note: 'Apartment monthly rent', is_recurring: true },
      { type: 'expense', amount: 2600, category: 'Bills', day: 4, note: 'Utilities & broadband', is_recurring: true },
      { type: 'expense', amount: 5200, category: 'Food', day: 10, note: 'Supermarket groceries & cafes', is_recurring: false },
      { type: 'expense', amount: 4500, category: 'Education', day: 12, note: 'Online certification course', is_recurring: false },
      { type: 'expense', amount: 1900, category: 'Travel', day: 21, note: 'Fuel & local commute', is_recurring: false },
      { type: 'expense', amount: 2400, category: 'Shopping', day: 25, note: 'Home desk lamp & stationery', is_recurring: false },
    ],
    // Month 3 (3 months ago)
    [
      { type: 'income', amount: 42000, category: 'Salary', day: 1, note: 'Monthly salary credit', is_recurring: true },
      { type: 'income', amount: 3000, category: 'Pocket Money', day: 5, note: 'Extra allowance', is_recurring: false },
      { type: 'expense', amount: 12000, category: 'Rent', day: 2, note: 'Apartment monthly rent', is_recurring: true },
      { type: 'expense', amount: 2250, category: 'Bills', day: 6, note: 'Electricity & phone bill', is_recurring: true },
      { type: 'expense', amount: 4100, category: 'Food', day: 11, note: 'Groceries & tiffin service', is_recurring: false },
      { type: 'expense', amount: 6500, category: 'Travel', day: 16, note: 'Intercity bus & hotel stay', is_recurring: false },
      { type: 'expense', amount: 1500, category: 'Entertainment', day: 22, note: 'OTT subscriptions & outing', is_recurring: true },
      { type: 'expense', amount: 1100, category: 'Health', day: 27, note: 'Gym membership', is_recurring: true },
    ],
    // Month 4 (4 months ago)
    [
      { type: 'income', amount: 42000, category: 'Salary', day: 1, note: 'Monthly salary credit', is_recurring: true },
      { type: 'income', amount: 6500, category: 'Freelance', day: 20, note: 'Portfolio website build', is_recurring: false },
      { type: 'expense', amount: 12000, category: 'Rent', day: 2, note: 'Apartment monthly rent', is_recurring: true },
      { type: 'expense', amount: 2100, category: 'Bills', day: 5, note: 'Internet & electricity', is_recurring: true },
      { type: 'expense', amount: 3900, category: 'Food', day: 9, note: 'Monthly groceries & lunches', is_recurring: false },
      { type: 'expense', amount: 4200, category: 'Shopping', day: 14, note: 'Backpack & headphones', is_recurring: false },
      { type: 'expense', amount: 2200, category: 'Education', day: 18, note: 'Textbooks & reference guides', is_recurring: false },
      { type: 'expense', amount: 1300, category: 'Travel', day: 24, note: 'Auto & metro commute', is_recurring: false },
    ],
    // Month 5 (5 months ago)
    [
      { type: 'income', amount: 42000, category: 'Salary', day: 1, note: 'Monthly salary credit', is_recurring: true },
      { type: 'expense', amount: 12000, category: 'Rent', day: 2, note: 'Apartment monthly rent', is_recurring: true },
      { type: 'expense', amount: 2400, category: 'Bills', day: 4, note: 'Power & broadband', is_recurring: true },
      { type: 'expense', amount: 4600, category: 'Food', day: 8, note: 'Groceries & weekend dining', is_recurring: false },
      { type: 'expense', amount: 1700, category: 'Travel', day: 13, note: 'Cab & metro pass', is_recurring: false },
      { type: 'expense', amount: 2900, category: 'Health', day: 17, note: 'Annual health checkup', is_recurring: false },
      { type: 'expense', amount: 1800, category: 'Other', day: 23, note: 'Gift for friend birthday', is_recurring: false },
      { type: 'expense', amount: 999, category: 'Entertainment', day: 28, note: 'Movies & games', is_recurring: false },
    ],
  ];

  monthlyPlans.forEach((plan, monthsAgo) => {
    plan.forEach((item) => {
      rows.push({
        user_id: userId,
        type: item.type,
        amount: item.amount,
        category: item.category,
        date: buildDate(monthsAgo, item.day),
        note: item.note,
        is_recurring: item.is_recurring,
      });
    });
  });

  return rows;
};

export const loadSampleData = async (userId) => {
  if (!userId) throw new Error('User must be logged in.');

  // 1. Insert 6 months of transactions
  const sampleTransactions = generateSampleTransactions(userId);
  const { error: txError } = await supabase
    .from('transactions')
    .insert(sampleTransactions);

  if (txError) throw txError;

  // 2. Insert sample category budgets (check existing first to avoid constraint issues)
  const sampleBudgets = [
    { user_id: userId, category: 'Food', monthly_limit: 5000 },
    { user_id: userId, category: 'Rent', monthly_limit: 12000 },
    { user_id: userId, category: 'Shopping', monthly_limit: 2500 },
    { user_id: userId, category: 'Travel', monthly_limit: 2000 },
    { user_id: userId, category: 'Bills', monthly_limit: 3000 },
  ];

  const { data: existingBudgets, error: fetchBudgetError } = await supabase
    .from('budgets')
    .select('category')
    .eq('user_id', userId);

  if (fetchBudgetError) throw fetchBudgetError;

  const existingCategories = new Set((existingBudgets || []).map((b) => b.category));
  const newBudgets = sampleBudgets.filter((b) => !existingCategories.has(b.category));

  if (newBudgets.length > 0) {
    const { error: budgetError } = await supabase
      .from('budgets')
      .insert(newBudgets);

    if (budgetError) throw budgetError;
  }

  // 3. Insert sample savings goals (with schema fallback if current_amount missing)
  const sampleGoalsFull = [
    { user_id: userId, title: 'Emergency Fund', target_amount: 100000, current_amount: 45000 },
    { user_id: userId, title: 'New Laptop', target_amount: 65000, current_amount: 28000 },
    { user_id: userId, title: 'Goa Trip', target_amount: 25000, current_amount: 18500 },
  ];

  const { error: goalError } = await supabase
    .from('goals')
    .insert(sampleGoalsFull);

  if (goalError && goalError.message?.includes('current_amount')) {
    const sampleGoalsFallback = sampleGoalsFull.map(({ current_amount, ...rest }) => rest);
    const { error: fallbackError } = await supabase
      .from('goals')
      .insert(sampleGoalsFallback);
    if (fallbackError) throw fallbackError;
  } else if (goalError) {
    throw goalError;
  }

  return sampleTransactions.length;
};
