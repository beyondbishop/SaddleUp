-- One OPEN sale per saddle. Before, any order with status 'paid' blocked the saddle forever,
-- even after the seller was paid, so a relisted saddle could be charged at checkout but its
-- order never recorded (checkout.session.completed failed on this index).
-- A finished sale (seller paid, or cancelled) no longer blocks a relisted saddle.
drop index if exists idx_orders_listing_live;
create unique index idx_orders_listing_live
  on orders(listing_id)
  where status = 'paid' and payout_status not in ('transferred', 'cancelled');
