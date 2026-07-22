const {
  ORDER_STATUSES,
  VALID_TRANSITIONS,
  InvalidStatusTransitionError,
  OrderNotFoundError,
  isValidTransition,
  validateTransition,
  transitionOrderStatus,
} = require('../src/domain/orderStateMachine');
const { pool, withTransaction } = require('../src/config/db');
const { migrate } = require('../src/db/migrate');

describe('Order State Machine Domain Logic (Unit Tests)', () => {
  test('allows valid status transitions according to state machine', () => {
    expect(isValidTransition('PLACED', 'CONFIRMED')).toBe(true);
    expect(isValidTransition('CONFIRMED', 'PACKED')).toBe(true);
    expect(isValidTransition('PACKED', 'OUT_FOR_DELIVERY')).toBe(true);
    expect(isValidTransition('OUT_FOR_DELIVERY', 'DELIVERED')).toBe(true);
    expect(isValidTransition('PLACED', 'CANCELLED')).toBe(true);
  });

  test('rejects invalid transitions (skipping states or moving backward)', () => {
    expect(isValidTransition('PLACED', 'DELIVERED')).toBe(false);
    expect(isValidTransition('PLACED', 'OUT_FOR_DELIVERY')).toBe(false);
    expect(isValidTransition('PACKED', 'CONFIRMED')).toBe(false);
    expect(isValidTransition('DELIVERED', 'CANCELLED')).toBe(false);
    expect(isValidTransition('CANCELLED', 'PLACED')).toBe(false);
  });

  test('validateTransition throws InvalidStatusTransitionError with proper metadata', () => {
    expect(() => validateTransition('order-123', 'PLACED', 'DELIVERED'))
      .toThrow(InvalidStatusTransitionError);

    try {
      validateTransition('order-123', 'PLACED', 'DELIVERED');
    } catch (err) {
      expect(err.name).toBe('InvalidStatusTransitionError');
      expect(err.orderId).toBe('order-123');
      expect(err.currentStatus).toBe('PLACED');
      expect(err.targetStatus).toBe('DELIVERED');
      expect(err.statusCode).toBe(400);
    }
  });
});

describe('Database Schema & State Machine ACID Integration Tests', () => {
  let dbAvailable = false;

  beforeAll(async () => {
    try {
      const connection = await pool.getConnection();
      connection.release();
      dbAvailable = true;
      await migrate();
    } catch (err) {
      console.warn('MySQL not reachable or not running locally. Skipping DB integration test suite.', err.message);
    }
  });

  afterAll(async () => {
    await pool.end();
  });

  test('executes transactional status update and appends audit event correctly', async () => {
    if (!dbAvailable) {
      console.log('Skipping DB test because database connection is not active.');
      return;
    }

    const testOrderId = `test-order-${Date.now()}`;
    const customerId = 'cust-101';

    // Insert test order
    await pool.query(
      'INSERT INTO orders (id, customer_id, status) VALUES (?, ?, ?)',
      [testOrderId, customerId, 'PLACED']
    );

    // Perform valid transition inside transaction
    const result = await withTransaction(async (conn) => {
      return await transitionOrderStatus(conn, testOrderId, 'CONFIRMED', 'Store accepted order');
    });

    expect(result.previousStatus).toBe('PLACED');
    expect(result.newStatus).toBe('CONFIRMED');
    expect(result.notes).toBe('Store accepted order');

    // Verify canonical status in `orders` table
    const [orders] = await pool.query('SELECT status FROM orders WHERE id = ?', [testOrderId]);
    expect(orders[0].status).toBe('CONFIRMED');

    // Verify audit log in `order_status_events` table
    const [events] = await pool.query(
      'SELECT previous_status, new_status, notes FROM order_status_events WHERE order_id = ? ORDER BY id DESC LIMIT 1',
      [testOrderId]
    );
    expect(events.length).toBe(1);
    expect(events[0].previous_status).toBe('PLACED');
    expect(events[0].new_status).toBe('CONFIRMED');
    expect(events[0].notes).toBe('Store accepted order');

    // Cleanup test order
    await pool.query('DELETE FROM order_status_events WHERE order_id = ?', [testOrderId]);
    await pool.query('DELETE FROM orders WHERE id = ?', [testOrderId]);
  });

  test('rejects invalid transition and leaves DB unchanged', async () => {
    if (!dbAvailable) return;

    const testOrderId = `test-order-invalid-${Date.now()}`;
    await pool.query(
      'INSERT INTO orders (id, customer_id, status) VALUES (?, ?, ?)',
      [testOrderId, 'cust-102', 'PLACED']
    );

    // Attempt invalid transition PLACED -> DELIVERED inside transaction
    await expect(
      withTransaction(async (conn) => {
        return await transitionOrderStatus(conn, testOrderId, 'DELIVERED', 'Attempting jump');
      })
    ).rejects.toThrow(InvalidStatusTransitionError);

    // Verify `orders` status is still PLACED
    const [orders] = await pool.query('SELECT status FROM orders WHERE id = ?', [testOrderId]);
    expect(orders[0].status).toBe('PLACED');

    // Verify no audit event was created
    const [events] = await pool.query('SELECT id FROM order_status_events WHERE order_id = ?', [testOrderId]);
    expect(events.length).toBe(0);

    // Cleanup
    await pool.query('DELETE FROM orders WHERE id = ?', [testOrderId]);
  });
});
