/**
 * Domain State Machine for Order Tracking
 * 
 * Valid Order Statuses:
 * - PLACED: Initial state when order is created by customer.
 * - CONFIRMED: Store/restaurant has accepted the order.
 * - PACKED: Order items have been gathered and packed.
 * - OUT_FOR_DELIVERY: Delivery rider has picked up the order and is en route.
 * - DELIVERED: Order successfully handed over to customer (Terminal state).
 * - CANCELLED: Order was cancelled (Terminal state).
 */

const ORDER_STATUSES = {
  PLACED: 'PLACED',
  CONFIRMED: 'CONFIRMED',
  PACKED: 'PACKED',
  OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
};

const VALID_TRANSITIONS = {
  [ORDER_STATUSES.PLACED]: [
    ORDER_STATUSES.CONFIRMED,
    ORDER_STATUSES.CANCELLED,
  ],
  [ORDER_STATUSES.CONFIRMED]: [
    ORDER_STATUSES.PACKED,
    ORDER_STATUSES.CANCELLED,
  ],
  [ORDER_STATUSES.PACKED]: [
    ORDER_STATUSES.OUT_FOR_DELIVERY,
    ORDER_STATUSES.CANCELLED,
  ],
  [ORDER_STATUSES.OUT_FOR_DELIVERY]: [
    ORDER_STATUSES.DELIVERED,
    ORDER_STATUSES.CANCELLED,
  ],
  [ORDER_STATUSES.DELIVERED]: [], // Terminal state
  [ORDER_STATUSES.CANCELLED]: [], // Terminal state
};

/**
 * Custom error thrown when an invalid status transition is attempted.
 */
class InvalidStatusTransitionError extends Error {
  constructor(orderId, currentStatus, targetStatus) {
    super(`Invalid status transition for order ${orderId}: cannot transition from '${currentStatus}' to '${targetStatus}'.`);
    this.name = 'InvalidStatusTransitionError';
    this.orderId = orderId;
    this.currentStatus = currentStatus;
    this.targetStatus = targetStatus;
    this.statusCode = 400;
  }
}

/**
 * Custom error thrown when an order is not found during transition.
 */
class OrderNotFoundError extends Error {
  constructor(orderId) {
    super(`Order with ID '${orderId}' was not found.`);
    this.name = 'OrderNotFoundError';
    this.orderId = orderId;
    this.statusCode = 404;
  }
}

/**
 * Check whether a status transition is valid according to the state machine.
 * @param {string} currentStatus 
 * @param {string} targetStatus 
 * @returns {boolean}
 */
function isValidTransition(currentStatus, targetStatus) {
  const allowed = VALID_TRANSITIONS[currentStatus];
  if (!allowed) return false;
  return allowed.includes(targetStatus);
}

/**
 * Validate status transition and throw InvalidStatusTransitionError if invalid.
 * @param {string} orderId 
 * @param {string} currentStatus 
 * @param {string} targetStatus 
 */
function validateTransition(orderId, currentStatus, targetStatus) {
  if (!isValidTransition(currentStatus, targetStatus)) {
    throw new InvalidStatusTransitionError(orderId, currentStatus, targetStatus);
  }
}

/**
 * Atomically transition an order's status in the database within a transaction.
 * Updates `orders.status` and appends an immutable audit entry to `order_status_events`.
 * 
 * @param {object} connection - MySQL database connection (inside an active transaction)
 * @param {string} orderId - ID of the order to update
 * @param {string} targetStatus - New status to transition to
 * @param {string} [notes=''] - Optional notes/reason for the status transition
 * @returns {Promise<{ orderId: string, previousStatus: string, newStatus: string, notes: string }>}
 */
async function transitionOrderStatus(connection, orderId, targetStatus, notes = '') {
  // 1. Lock the order row (`FOR UPDATE`) to prevent concurrent race conditions during status check
  const [rows] = await connection.query(
    'SELECT id, status FROM orders WHERE id = ? FOR UPDATE',
    [orderId]
  );

  if (rows.length === 0) {
    throw new OrderNotFoundError(orderId);
  }

  const currentStatus = rows[0].status;

  // 2. Validate against state machine rules
  validateTransition(orderId, currentStatus, targetStatus);

  // 3. Update orders table with new status
  await connection.query(
    'UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?',
    [targetStatus, orderId]
  );

  // 4. Append immutable event to order_status_events audit log
  await connection.query(
    `INSERT INTO order_status_events (order_id, previous_status, new_status, notes, created_at)
     VALUES (?, ?, ?, ?, NOW())`,
    [orderId, currentStatus, targetStatus, notes || null]
  );

  return {
    orderId,
    previousStatus: currentStatus,
    newStatus: targetStatus,
    notes: notes || null,
  };
}

module.exports = {
  ORDER_STATUSES,
  VALID_TRANSITIONS,
  InvalidStatusTransitionError,
  OrderNotFoundError,
  isValidTransition,
  validateTransition,
  transitionOrderStatus,
};
