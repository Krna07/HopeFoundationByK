/**
 * Payment Processing Utilities
 * Handles Stripe payment integration
 */
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_...');

/**
 * Create payment intent
 * @param {Object} options - Payment options
 * @returns {Promise} Payment intent
 */
const createPaymentIntent = async (options) => {
  try {
    const {
      amount,
      currency = 'usd',
      metadata = {},
      description = 'Charity donation'
    } = options;

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      metadata,
      description,
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return paymentIntent;
  } catch (error) {
    console.error('Create payment intent error:', error);
    throw error;
  }
};

/**
 * Confirm payment intent
 * @param {string} paymentIntentId - Payment intent ID
 * @returns {Promise} Payment intent
 */
const confirmPaymentIntent = async (paymentIntentId) => {
  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    return paymentIntent;
  } catch (error) {
    console.error('Confirm payment intent error:', error);
    throw error;
  }
};

/**
 * Create refund
 * @param {string} paymentIntentId - Payment intent ID
 * @param {number} amount - Refund amount in cents
 * @param {string} reason - Refund reason
 * @returns {Promise} Refund object
 */
const createRefund = async (paymentIntentId, amount, reason = 'requested_by_customer') => {
  try {
    const refund = await stripe.refunds.create({
      payment_intent: paymentIntentId,
      amount,
      reason,
    });

    return refund;
  } catch (error) {
    console.error('Create refund error:', error);
    throw error;
  }
};

/**
 * Get payment method details
 * @param {string} paymentMethodId - Payment method ID
 * @returns {Promise} Payment method
 */
const getPaymentMethod = async (paymentMethodId) => {
  try {
    const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);
    return paymentMethod;
  } catch (error) {
    console.error('Get payment method error:', error);
    throw error;
  }
};

/**
 * Process webhook event
 * @param {Object} event - Stripe webhook event
 * @returns {Promise} Processing result
 */
const processWebhookEvent = async (event) => {
  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        console.log('Payment succeeded:', event.data.object.id);
        // Handle successful payment
        break;
      
      case 'payment_intent.payment_failed':
        console.log('Payment failed:', event.data.object.id);
        // Handle failed payment
        break;
      
      case 'charge.dispute.created':
        console.log('Dispute created:', event.data.object.id);
        // Handle dispute
        break;
      
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return { received: true };
  } catch (error) {
    console.error('Process webhook error:', error);
    throw error;
  }
};

module.exports = {
  createPaymentIntent,
  confirmPaymentIntent,
  createRefund,
  getPaymentMethod,
  processWebhookEvent
};