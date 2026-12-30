SELECT w.item_id,w.weekday,t.id,t.title,t.done,t.archived,
  d.id,d.title,d.due,d.lead,d.months,d.note,d.history,d.version,d.closed,
  l.id,l.name,o.log_id,o.operation,o.location,o.destination,o.amount_milli,o.change_milli,o.request,
  c.item_id,c.details,c.mark,c.rev,c.stamp
FROM work_weekdays w,manager_todos t,store_deadlines d,stock_locations l,stock_operations o,stock_cards c
LIMIT 0;
