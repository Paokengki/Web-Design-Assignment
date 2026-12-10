<?php
/** Bills & receipts — every order's receipt snapshot: search / filter, view, billing notes, re-issue, archive. Place in admin/. */
require __DIR__ . '/../app/layout/master.php';
require_staff(ADMIN_ROLES);

layout_start(['title' => 'Bills & receipts', 'nav' => 'admin', 'active' => 'bills', 'styles' => ['pages/admin.css', 'pages/shop.css']]);
?>
<div class="page-head" data-reveal>
	<div>
		<span class="eyebrow">Control panel</span>
		<h1>Bills &amp; receipts</h1>
		<p>A receipt is saved automatically for every checkout. Search past bills, add billing notes, re-issue receipts, and archive refunded, failed or year-old bills.</p>
	</div>
</div>

<div class="stats">
	<div class="glass stat card-glow" data-reveal><small>Active bills</small><strong data-stat="active">–</strong><div class="stat-bar"></div></div>
	<div class="glass stat card-glow" style="--c:var(--ok)" data-reveal><small>Paid revenue</small><strong data-stat="revenue">–</strong><div class="stat-bar"></div></div>
	<div class="glass stat card-glow" style="--c:var(--warn)" data-reveal><small>Refunded</small><strong data-stat="refunded">–</strong><div class="stat-bar"></div></div>
	<div class="glass stat card-glow" style="--c:var(--violet)" data-reveal><small>Archived</small><strong data-stat="archived">–</strong><div class="stat-bar"></div></div>
</div>

<form class="toolbar glass" id="bill-filters" data-reveal onsubmit="return false" novalidate>
	<label class="search"><?= icon('search') ?><span class="sr-only">Search bills</span>
		<input class="input" type="search" name="q" placeholder="Order ID, customer name or email…" autocomplete="off" maxlength="80"><kbd>/</kbd></label>
	<label><span class="sr-only">Payment status</span>
		<select class="select" name="status"><option value="">Any status</option><option value="SUCCEEDED">Paid</option><option value="PENDING">Pending</option><option value="FAILED">Failed</option><option value="REFUNDED">Refunded</option></select></label>
	<label title="From date"><span class="sr-only">From date</span><input class="input" type="date" name="from"></label>
	<label class="field" title="To date"><span class="sr-only">To date</span><input class="input" type="date" name="to"><span class="field-error"></span></label>
	<label><span class="sr-only">Show</span>
		<select class="select" name="archived"><option value="0">Active bills</option><option value="1">Archived bills</option></select></label>
	<label><span class="sr-only">Sort by</span>
		<select class="select" name="sort"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="highest">Highest total</option><option value="lowest">Lowest total</option></select></label>
	<button type="reset" class="btn btn-ghost btn-sm">Clear</button>
</form>

<div class="glass table-card" data-reveal>
	<div class="table-scroll">
		<table class="table" id="bill-table">
			<thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Café</th><th>Total</th><th>Status</th><th>Note</th><th><span class="sr-only">Actions</span></th></tr></thead>
			<tbody><?php for ($i = 0; $i < 4; $i++): ?><tr><td colspan="8"><div class="skeleton" style="height:28px"></div></td></tr><?php endfor; ?></tbody>
		</table>
	</div>
	<div class="table-foot">
		<span id="bill-summary">Loading…</span>
		<div class="pager">
			<button class="btn btn-sm btn-glass" data-page="prev" aria-label="Previous page">←</button>
			<button class="btn btn-sm btn-glass" data-page="next" aria-label="Next page">→</button>
		</div>
	</div>
</div>

<!-- View receipt -->
<div class="modal" id="bill-modal">
	<div class="modal-backdrop"></div>
	<div class="modal-panel wide" role="dialog" aria-modal="true" aria-labelledby="bill-title">
		<div class="modal-head">
			<div><h2 id="bill-title">Receipt</h2><p id="bill-sub"></p></div>
			<button class="icon-btn" data-close-modal aria-label="Close"><?= icon('x') ?></button>
		</div>
		<div id="bill-body"></div>
	</div>
</div>

<!-- Edit billing note / re-issue receipt -->
<div class="modal" id="note-modal">
	<div class="modal-backdrop"></div>
	<div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="note-title">
		<div class="modal-head">
			<div><h2 id="note-title">Update bill</h2><p>Add a billing note for staff, or re-issue the customer's receipt.</p></div>
			<button class="icon-btn" data-close-modal aria-label="Close"><?= icon('x') ?></button>
		</div>
		<form id="note-form" novalidate>
			<input type="hidden" name="action" value="update">
			<input type="hidden" name="Payment_ID" value="">
			<div class="form-grid">
				<label class="field span-2"><span>Billing note</span>
					<textarea class="textarea" name="Billing_note" rows="3" maxlength="255" placeholder="e.g. Customer asked for the company name on the receipt"></textarea><span class="field-error"></span></label>
				<label class="field span-2 check-row"><input type="checkbox" name="Reissue" value="1"> <span>Re-issue receipt (records the time it was sent again)</span><span class="field-error"></span></label>
			</div>
			<div class="form-actions">
				<button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
				<button type="submit" class="btn btn-primary">Save changes</button>
			</div>
		</form>
	</div>
</div>
<?php layout_end(['pages/admin-bills.js']);
