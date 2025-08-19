// src/utils/subscriptionUtils.js

/**
 * Get the number of days per payment based on subscription plan
 * @param {string} subscriptionPlan - The subscription plan (Monthly, Yearly, etc.)
 * @returns {number} - Number of days per payment
 */
export const getDaysPerPayment = (subscriptionPlan) => {
  const plan = subscriptionPlan?.toLowerCase() || 'monthly';
  
  switch (plan) {
    case 'yearly':
    case 'annual':
      return 365;
    case 'quarterly':
    case 'semi-annual':
      return 90; // 3 months
    case 'monthly':
    default:
      return 30;
  }
};

/**
 * Get a human-readable description of the subscription plan
 * @param {string} subscriptionPlan - The subscription plan
 * @returns {string} - Human-readable description
 */
export const getSubscriptionPlanDescription = (subscriptionPlan) => {
  const plan = subscriptionPlan?.toLowerCase() || 'monthly';
  
  switch (plan) {
    case 'yearly':
    case 'annual':
      return 'Yearly (365 days per payment)';
    case 'quarterly':
    case 'semi-annual':
      return 'Quarterly (90 days per payment)';
    case 'monthly':
    default:
      return 'Monthly (30 days per payment)';
  }
};

/**
 * Calculate total extended days for a given number of approved payments
 * @param {number} approvedPayments - Number of approved payments
 * @param {string} subscriptionPlan - The subscription plan
 * @returns {number} - Total extended days
 */
export const calculateExtendedDays = (approvedPayments, subscriptionPlan) => {
  const daysPerPayment = getDaysPerPayment(subscriptionPlan);
  return (approvedPayments || 0) * daysPerPayment;
};

/**
 * Calculate subscription end date based on start date, approved payments, and plan
 * @param {Date} startDate - Subscription start date
 * @param {number} approvedPayments - Number of approved payments
 * @param {string} subscriptionPlan - The subscription plan
 * @returns {Date} - Calculated end date
 */
export const calculateSubscriptionEndDate = (startDate, approvedPayments, subscriptionPlan) => {
  const extendedDays = calculateExtendedDays(approvedPayments, subscriptionPlan);
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + extendedDays);
  return endDate;
};

/**
 * Check if a subscription is active based on end date
 * @param {Date} endDate - Subscription end date
 * @returns {boolean} - Whether the subscription is active
 */
export const isSubscriptionActive = (endDate) => {
  const now = new Date();
  return now <= new Date(endDate);
};

/**
 * Calculate remaining days for a subscription
 * @param {Date} endDate - Subscription end date
 * @returns {number} - Days remaining (0 if expired)
 */
export const calculateDaysRemaining = (endDate) => {
  const now = new Date();
  const timeDiff = new Date(endDate) - now;
  const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
  return Math.max(0, daysDiff);
};

/**
 * Get subscription plan options for dropdowns
 * @returns {Array} - Array of subscription plan options
 */
export const getSubscriptionPlanOptions = () => [
  { value: 'Monthly', label: 'Monthly (30 days per payment)', days: 30 },
  { value: 'Quarterly', label: 'Quarterly (90 days per payment)', days: 90 },
  { value: 'Yearly', label: 'Yearly (365 days per payment)', days: 365 }
];
