-- Fixed-date fixture (not CURRENT_DATE - N): a transaction with a NULL fulfilment_date.
-- Runs inside the @Transactional test method and is rolled back afterwards.
INSERT INTO transactions (id, transaction_type, supplier_id, source_id, reference_type, reference_id, reference, description, status, currency, amount, net_amount, fee_amount, tax_amount, payment_method, fulfilment_date, pay_at_venue, new_customer, created, updated)
VALUES ('00000000-0000-0000-0000-000000000999', 'ORDER', 1001, '99', 'ORDER_ID', 'REF-99', 'REF-99', 'Null fulfilment date', 'COMPLETED', 'EUR', 10.00, 8.50, 1.50, 0.00, 'CARD', NULL, FALSE, FALSE, TIMESTAMP '2024-01-01 00:00:00', TIMESTAMP '2024-01-01 00:00:00');
