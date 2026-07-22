import { MOCK_INITIAL_ORDERS } from '../mock/mockData';

const BASE_URL = import.meta.env.VITE_API_URL || '';

/**
 * Fetches full order state from REST endpoint `GET /orders/:id`.
 * Falls back to mock data if network request fails or if dev mode mock is enabled.
 */
export async function fetchOrderById(orderId = 'ord_1001', simulateError = false) {
  // Simulate delay to make loading state visually testable
  await new Promise((resolve) => setTimeout(resolve, 600));

  if (simulateError) {
    throw new Error('Simulated Network Failure (500 Internal Server Error)');
  }

  try {
    const res = await fetch(`${BASE_URL}/orders/${orderId}`, {
      headers: { 'Accept': 'application/json' }
    });

    if (res.ok) {
      const data = await res.json();
      return data;
    }
  } catch (err) {
    console.warn(`[API] REST fetch /orders/${orderId} failed or offline. Falling back to local mock data.`, err);
  }

  // Fallback to mock data for standalone local demo
  const mockOrder = MOCK_INITIAL_ORDERS[orderId] || {
    ...MOCK_INITIAL_ORDERS['ord_1001'],
    id: orderId
  };

  return mockOrder;
}
