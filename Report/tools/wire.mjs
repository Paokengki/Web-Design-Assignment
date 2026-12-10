// Low-fidelity wireframe mockups for every CafeDash screen, rendered to ../Mockups/<name>.png
// Usage: node wire.mjs [nameFilter]
import { launch } from './cdp.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '..', 'Mockups');
mkdirSync(outDir, { recursive: true });

/* ------------------------------------------------------------------ kit */
const CSS = `
*{box-sizing:border-box} body{margin:0;font:15px/1.4 "Comic Sans MS","Segoe Print",Arial,sans-serif;color:#222;background:#fff}
.frame{width:1280px;border:2px solid #333;border-radius:10px;overflow:hidden;position:relative;background:#fff}
.bar{height:34px;background:#e6e6e6;border-bottom:2px solid #333;display:flex;align-items:center;gap:8px;padding:0 12px}
.bar i{width:12px;height:12px;border-radius:50%;border:1.5px solid #333;display:inline-block}
.bar .url{flex:1;margin-left:14px;height:20px;border:1.5px solid #333;border-radius:10px;background:#fff;font:12px Arial;padding:1px 10px;color:#555}
.nav{height:58px;border-bottom:2px solid #333;display:flex;align-items:center;padding:0 22px;gap:22px}
.logo{font-weight:bold;font-size:20px;border:2px solid #333;padding:4px 10px;border-radius:6px}
.nav .sp{flex:1} .nav a{text-decoration:underline;color:#222}
.av{width:34px;height:34px;border-radius:50%;border:2px solid #333;background:#ddd}
.wrap{display:flex;min-height:690px} .side{width:220px;border-right:2px solid #333;padding:16px;background:#f4f4f4}
.side div{padding:8px 10px;margin-bottom:4px;border-radius:6px} .side .on{border:2px solid #333;background:#fff;font-weight:bold}
.main{flex:1;padding:22px 26px}
h1{font-size:24px;margin:0 0 4px} .sub{color:#666;margin:0 0 16px;font-size:14px}
.row{display:flex;gap:14px;align-items:flex-start} .col{display:flex;flex-direction:column;gap:12px} .f1{flex:1} .f2{flex:2}
.card{border:2px solid #333;border-radius:10px;padding:14px;background:#fff}
.stat{border:2px solid #333;border-radius:10px;padding:10px 14px;flex:1} .stat b{display:block;font-size:22px}
.img{background:repeating-linear-gradient(45deg,#e4e4e4 0 10px,#f4f4f4 10px 20px);border:2px solid #333;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#777;font-size:12px}
label{display:block;font-size:13px;font-weight:bold;margin:0 0 4px}
.in{height:36px;border:2px solid #333;border-radius:6px;padding:7px 10px;color:#777;font-size:13px;background:#fff}
.in.err{border-color:#c00;background:#fff3f3} .msg{color:#c00;font-size:12px;margin-top:3px}
.ta{height:80px} .sel::after{content:" ▾";float:right}
.btn{display:inline-block;border:2px solid #333;border-radius:8px;padding:7px 16px;font-weight:bold;background:#fff}
.btn.p{background:#333;color:#fff} .btn.d{border-color:#c00;color:#c00}
.pill{display:inline-block;border:1.5px solid #333;border-radius:12px;padding:1px 9px;font-size:12px}
.pill.g{background:#e3f3e3} .pill.r{background:#fbe3e3} .pill.y{background:#fdf3d6} .pill.b{background:#e3ecfb}
table{border-collapse:collapse;width:100%;font-size:13px} th,td{border:1.5px solid #333;padding:7px 9px;text-align:left} th{background:#eee}
.tabs{display:flex;gap:6px;margin-bottom:14px} .tabs span{border:2px solid #333;border-radius:16px;padding:4px 14px;font-size:13px} .tabs .on{background:#333;color:#fff}
.shade{z-index:50;position:absolute;left:0;right:0;top:36px;bottom:0;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}
.modal{width:560px;background:#fff;border:2.5px solid #222;border-radius:12px;padding:20px;box-shadow:6px 6px 0 #333}
.modal h2{margin:0 0 12px;font-size:20px}
.toast{z-index:60;position:absolute;right:24px;bottom:24px;border:2px solid #333;border-radius:10px;padding:10px 16px;background:#fff;box-shadow:4px 4px 0 #333}
.note{position:absolute;border:2px dashed #b00;color:#b00;border-radius:8px;padding:2px 8px;font-size:12px;background:#fff}
.line{height:10px;background:#ddd;border-radius:5px;margin:6px 0}
.map{background:#eef3ea;border:2px solid #333;border-radius:10px;position:relative}
.dot{position:absolute;width:22px;height:22px;border-radius:50%;border:2px solid #333}
`;
const field = (l, v = '', o = {}) => `<div class="${o.cls || ''}"><label>${l}</label><div class="in ${o.sel ? 'sel' : ''} ${o.err ? 'err' : ''} ${o.ta ? 'ta' : ''}">${v}</div>${o.err ? `<div class="msg">${o.err}</div>` : ''}</div>`;
const page = (url, body) => `<div class="frame"><div class="bar"><i></i><i></i><i></i><div class="url">${url}</div></div>${body}</div>`;
const custNav = (on = '') => `<div class="nav"><span class="logo">☕ CafeDash</span>${['Home', 'Cafés', 'My orders', 'Messages', 'Contact'].map((x) => `<a style="${x === on ? 'font-weight:bold' : ''}">${x}</a>`).join('')}<span class="sp"></span><div class="in" style="width:240px">🔍 Search cafés or dishes</div><span class="btn">🛒 Cart (2)</span><div class="av"></div></div>`;
const ADMIN = ['Overview', 'Members', 'Staff & roles', 'Restaurants', 'Applications', 'Promotions', 'Reviews', 'Bills & receipts', 'Deliveries'];
const admin = (url, on, body) => page(url, `<div class="nav"><span class="logo">☕ CafeDash Admin</span><span class="sp"></span><span>Signed in as Aina (Manager)</span><div class="av"></div></div><div class="wrap"><div class="side">${ADMIN.map((x) => `<div class="${x === on ? 'on' : ''}">▸ ${x}</div>`).join('')}</div><div class="main">${body}</div></div>`);
const cust = (url, on, body) => page(url, custNav(on) + `<div class="main" style="min-height:690px">${body}</div>`);
const staff = (url, who, body) => page(url, `<div class="nav"><span class="logo">☕ CafeDash ${who}</span><span class="sp"></span><a>Messages</a><a>Sign out</a><div class="av"></div></div><div class="main" style="min-height:690px">${body}</div>`);
const modal = (title, inner, w = 560) => `<div class="shade"><div class="modal" style="width:${w}px"><h2>${title}</h2>${inner}</div></div>`;
const btns = (...b) => `<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px">${b.join('')}</div>`;
const lines = (n, w = 100) => Array.from({ length: n }, (_, i) => `<div class="line" style="width:${w - i * 9}%"></div>`).join('');
const tbl = (head, rows) => `<table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const stats = (...s) => `<div class="row" style="margin-bottom:14px">${s.map(([k, v]) => `<div class="stat">${k}<b>${v}</b></div>`).join('')}</div>`;
const menu = '<span class="btn" style="padding:2px 10px">⋯</span>';

/* ------------------------------------------------------------------ screens */
const S = {};
// ---------- M1 Customer Profile & Loyalty
S.M1_Sign_Up = page('cafedash/auth/register.php', `<div class="nav"><span class="logo">☕ CafeDash</span><span class="sp"></span><a>Log in</a></div>
<div class="main" style="min-height:690px;display:flex;justify-content:center;align-items:center"><div class="card" style="width:520px">
<h1>Create your account</h1><p class="sub">Earn points on every order.</p><div class="col">
${field('Username', 'e.g. sarah_lee')}${field('Email', 'you@example.com')}${field('Phone', '012-345 6789')}
<div class="row">${field('Password', '••••••••', { cls: 'f1' })}${field('Confirm password', '••••••••', { cls: 'f1' })}</div>
<div class="btn p" style="text-align:center">Create account</div><div style="text-align:center;font-size:13px">Already a member? <u>Log in</u></div></div></div></div>`);
S.M1_Login = page('cafedash/auth/login.php', `<div class="nav"><span class="logo">☕ CafeDash</span><span class="sp"></span><a>Sign up</a></div>
<div class="main" style="min-height:690px;display:flex;justify-content:center;align-items:center"><div class="row" style="gap:0">
<div class="img" style="width:420px;height:440px;border-radius:10px 0 0 10px">café photo</div><div class="card" style="width:420px;height:440px;border-radius:0 10px 10px 0">
<h1>Welcome back</h1><p class="sub">Log in to order and track.</p><div class="col">${field('Username or email')}${field('Password', '••••••••')}
<div style="font-size:13px;text-align:right"><u>Forgot password?</u></div><div class="btn p" style="text-align:center">Log in</div><div style="font-size:13px;text-align:center">New here? <u>Create an account</u> · <u>Staff login</u></div></div></div></div></div>`);
S.M1_My_Profile = cust('cafedash/customer/profile.php', '', `<h1>My profile</h1><p class="sub">Your account, addresses and rewards.</p>
<div class="tabs"><span class="on">Profile</span><span>Addresses</span><span>Rewards</span><span>Security</span></div>
<div class="row"><div class="card" style="width:300px;text-align:center"><div class="av" style="width:110px;height:110px;margin:6px auto"></div><b>sarah_lee</b><div class="sub">Member since Mar 2026</div>
<div class="pill y">🥈 Silver member</div><div style="margin:14px 0 4px">Points balance</div><b style="font-size:30px">1,240</b><div class="line" style="width:100%;height:14px"></div><div style="font-size:12px">760 pts to Gold</div></div>
<div class="card f1"><h3 style="margin-top:0">Contact details</h3><div class="col">${field('Username', 'sarah_lee')}${field('Email', 'sarah@example.com')}${field('Phone', '012-345 6789')}
${btns('<span class="btn">Change photo</span>', '<span class="btn p">Save changes</span>')}</div>
<hr style="border:1px dashed #999;margin:18px 0"><h3 style="margin:0 0 6px;color:#c00">Danger zone</h3><div class="row" style="align-items:center"><span class="f1 sub" style="margin:0">Deactivate your account. You will be signed out.</span><span class="btn d">Deactivate account</span></div></div></div>`);
S.M1_Addresses = cust('cafedash/customer/profile.php#addresses', '', `<h1>My profile</h1><p class="sub">Saved delivery addresses (up to 5).</p>
<div class="tabs"><span>Profile</span><span class="on">Addresses</span><span>Rewards</span><span>Security</span></div>
<div class="row">${['Home <span class="pill g">Default</span>', 'Office', 'Hostel'].map((l) => `<div class="card f1"><b>${l}</b>${lines(3)}<div style="margin-top:10px"><span class="btn">Edit</span> <span class="btn">Set default</span> <span class="btn d">Delete</span></div></div>`).join('')}
<div class="card f1" style="border-style:dashed;text-align:center;padding:50px 0"><b>＋ Add address</b></div></div>`
	+ modal('Add delivery address', `<div class="col"><div class="row">${field('Label', 'Home', { sel: 1, cls: 'f1' })}${field('Recipient', 'Sarah Lee', { cls: 'f1' })}</div>${field('Phone', '012-345 6789')}${field('Street address (line 1)', '12, Jalan Genting Kelang')}${field('Line 2 (optional)')}
<div class="row">${field('City', 'Setapak', { cls: 'f1' })}${field('Postcode', '531', { cls: 'f1', err: 'Malaysian postcodes have 5 digits.' })}${field('State', 'Kuala Lumpur', { sel: 1, cls: 'f1' })}</div>
<div class="img" style="height:110px">map – drag the pin</div><label><input type="checkbox"> Make this my default address</label></div>${btns('<span class="btn">Cancel</span>', '<span class="btn p">Save address</span>')}`, 640));
S.M1_Rewards = cust('cafedash/customer/profile.php#rewards', '', `<h1>Rewards</h1><p class="sub">Spend your points on vouchers. Earn 1 point for every RM1 on completed orders.</p>
<div class="tabs"><span>Profile</span><span>Addresses</span><span class="on">Rewards</span><span>Security</span></div>
${stats(['Points balance', '1,240'], ['Tier', 'Silver'], ['My vouchers', '2 unused'])}
<div class="row">${[['RM5 OFF', '500 pts', ''], ['15% OFF drinks', '800 pts', ''], ['Free delivery', '1,500 pts', 'Need 260 more pts']].map(([t, c, w]) => `<div class="card f1"><div class="img" style="height:90px">voucher art</div><b style="font-size:18px">${t}</b><div class="sub" style="margin:2px 0">${c} · 1 per member · until 31 Dec</div>${w ? `<span class="btn" style="opacity:.5">Redeem</span> <span class="msg">${w}</span>` : '<span class="btn p">Redeem</span>'}</div>`).join('')}</div>
<h3>My vouchers</h3>${tbl(['Voucher', 'Code', 'Points spent', 'Redeemed', 'Status'], [['RM5 OFF', 'RM5OFF', '500', '2 Dec 2026', '<span class="pill g">Unused</span>'], ['15% OFF drinks', 'DRINK15', '800', '20 Nov 2026', '<span class="pill">Used</span>']])}`
	+ '<div class="toast">✅ Redeemed RM5 OFF. New balance: 740 points.</div>');
S.M1_Deactivate_Confirm = S.M1_My_Profile.replace(/<\/div>$/, modal('Deactivate your account?', `<p>You will be signed out and won’t be able to log in again. Your order history is kept.</p>${field('Type your password to confirm', '••••••', { err: 'Password is wrong. Account not deactivated.' })}${btns('<span class="btn">Cancel</span>', '<span class="btn d">Deactivate</span>')}`) + '</div>');

// ---------- M2 Promotions
const promoCard = (code, t, st, cls) => `<div class="card f1"><div class="row" style="justify-content:space-between"><b>${code}</b>${menu}</div><div>${t}</div><span class="pill ${cls}">${st}</span><div class="sub" style="margin:6px 0 0">Used 12 / 100 · min RM20</div><div class="line" style="width:40%"></div></div>`;
S.M2_Promotion_Board = admin('cafedash/admin/promos.php', 'Promotions', `<div class="row" style="justify-content:space-between"><div><h1>Promotions</h1><p class="sub">Voucher codes and point rewards.</p></div><span class="btn p">＋ New promotion</span></div>
${stats(['Live', '5'], ['Scheduled', '2'], ['Paused', '1'], ['Redemptions this month', '86'])}
<div class="row" style="margin-bottom:12px"><div class="tabs" style="margin:0"><span class="on">All</span><span>Live</span><span>Scheduled</span><span>Paused</span><span>Expired</span></div><span class="sp f1"></span><div class="in" style="width:260px">🔍 Search code or title</div></div>
<div class="row" style="margin-bottom:14px">${promoCard('WELCOME10', '10% off first order', 'Live', 'g')}${promoCard('RM5OFF', 'RM5 reward · 500 pts', 'Live', 'g')}${promoCard('XMAS20', '20% off', 'Scheduled', 'b')}</div>
<div class="row">${promoCard('DRINK15', '15% off drinks', 'Paused', 'y')}${promoCard('MERDEKA', '31% off', 'Expired', 'r')}<div class="card f1" style="position:relative"><b>Card menu</b><div class="col" style="margin-top:8px"><span>✏️ Edit</span><span>⏸ Pause / Resume</span><span style="color:#c00">🗑 Delete</span></div></div></div>`);
S.M2_Promotion_Form = S.M2_Promotion_Board.replace(/<\/div>$/, modal('New promotion', `<div class="col"><div class="row">${field('Code', 'WELCOME10', { cls: 'f1', err: 'This code already exists.' })}${field('Title', '10% off first order', { cls: 'f2' })}</div>${field('Description (optional)')}
<div class="row">${field('Discount %', '10', { cls: 'f1' })}${field('Max redemptions', 'empty = unlimited', { cls: 'f1' })}${field('Minimum spend (RM)', '20.00', { cls: 'f1' })}</div>
<div class="row">${field('Points cost (0 = free code)', '0', { cls: 'f1' })}${field('Per-member limit', '1', { cls: 'f1' })}</div>
<div class="row"><label style="flex:1"><input type="radio" checked> Release now</label><label style="flex:1"><input type="radio"> Schedule</label></div>
<div class="row">${field('Release date & time', '10/12/2026 09:00', { cls: 'f1' })}${field('Expiry date & time', '31/12/2026 23:59', { cls: 'f1' })}</div></div>${btns('<span class="btn">Cancel</span>', '<span class="btn p">Save</span>')}`, 700) + '</div>');
S.M2_Delete_Promotion = S.M2_Promotion_Board.replace(/<\/div>$/, modal('Delete RM5OFF?', `<p>This removes the promotion for good.</p><div class="card" style="border-color:#c00;color:#c00">Members have redeemed this 3 times with points, so it can’t be deleted. Deactivate it instead.</div>${btns('<span class="btn">Cancel</span>', '<span class="btn d">Delete</span>')}`) + '</div>');

// ---------- M3 Admin users & staff
const staffRows = [['Aina Rahman', 'aina.manager@cafedash.com', '<span class="pill b">Manager</span>', '—', '<span class="pill g">Active</span>', menu], ['Lim Wei', 'kitchen.cafe1@cafedash.com', '<span class="pill y">Kitchen Staff</span>', 'Brew Lab', '<span class="pill g">Active</span>', menu],
	['Raj Kumar', 'driver01.cafe1@cafedash.com', '<span class="pill">Courier</span>', 'WXY 1234', '<span class="pill r">Suspended</span>', menu], ['Admin', 'admin@cafedash.com', '<span class="pill">Super Admin</span>', '—', '<span class="pill g">Active</span>', '🔒']];
S.M3_Staff_and_Roles = admin('cafedash/admin/staff.php', 'Staff & roles', `<div class="row" style="justify-content:space-between"><div><h1>Staff & roles</h1><p class="sub">Super Admin only.</p></div><span class="btn p">＋ Add staff</span></div>
${stats(['Managers', '3'], ['Kitchen staff', '9'], ['Couriers', '90'], ['Suspended', '2'])}
<div class="row" style="margin-bottom:12px"><div class="in f1">🔍 Search name or email</div><div class="in sel" style="width:170px">All roles</div><div class="in sel" style="width:170px">All statuses</div></div>
${tbl(['Name', 'Email', 'Role', 'Café / Plate', 'Status', ''], staffRows)}<div style="margin-top:10px;text-align:right">‹ 1 2 3 … 11 ›</div>
<div class="card" style="position:absolute;right:60px;top:430px;width:230px"><b>Row menu</b><div class="col" style="margin-top:8px"><span>✏️ Edit details</span><span>🔁 Change role</span><span>🔑 Reset password</span><span>⏸ Suspend</span><span style="color:#c00">⛔ Deactivate</span></div></div>`);
S.M3_Add_Staff = S.M3_Staff_and_Roles.replace(/<\/div>$/, modal('Add staff', `<div class="col">${field('Full name', 'Lim Wei')}${field('Work email', 'kitchen.cafe1@cafedash.com', { err: 'Another staff member uses this email.' })}<div class="row">${field('Phone', '012-345 6789', { cls: 'f1' })}${field('Role', 'Kitchen Staff', { sel: 1, cls: 'f1' })}</div>
<div class="row">${field('Café (kitchen staff)', 'Brew Lab', { sel: 1, cls: 'f1' })}${field('Plate number (couriers)', '—', { cls: 'f1' })}</div>${field('Password (leave empty to generate one)', '')}</div>${btns('<span class="btn">Cancel</span>', '<span class="btn p">Create</span>')}`) + '</div>');
S.M3_Temporary_Password = S.M3_Staff_and_Roles.replace(/<\/div>$/, modal('Staff account created', `<p>Give this temporary password to <b>Lim Wei</b>. It is shown only once.</p><div class="in" style="font-size:20px;text-align:center;color:#222;height:auto">K7m-p2Qx-9fRb</div>${btns('<span class="btn">Copy</span>', '<span class="btn p">Done</span>')}`, 480) + '</div>');
S.M3_Members = admin('cafedash/admin/members.php', 'Members', `<h1>Members</h1><p class="sub">Customer accounts, tiers and status.</p>${stats(['Members', '3'], ['Active', '2'], ['Suspended', '1'], ['Deactivated', '0'])}
<div class="row" style="margin-bottom:12px"><div class="in f1">🔍 Search username or email</div><div class="in sel" style="width:170px">All tiers</div><div class="in sel" style="width:170px">All statuses</div></div>
${tbl(['', 'Username', 'Email', 'Tier', 'Orders', 'Joined', 'Status', ''], [['<div class="av"></div>', 'sarah_lee', 'sarah@example.com', 'Silver', '12', '3 Mar 2026', '<span class="pill g">Active</span>', menu], ['<div class="av"></div>', 'pao', 'pao@example.com', 'Gold', '18', '1 Jan 2026', '<span class="pill g">Active</span>', menu], ['<div class="av"></div>', 'john88', 'john@example.com', 'Bronze', '1', '9 Nov 2026', '<span class="pill r">Suspended</span>', menu]])}
<div class="toast">Member john88 suspended.</div>`);

// ---------- M4 Cart & order placement
const dish = (n, p, sold) => `<div class="card f1" style="${sold ? 'opacity:.55' : ''}"><div class="img" style="height:110px">${sold ? 'SOLD OUT' : 'dish photo'}</div><b>${n}</b><div class="row" style="justify-content:space-between;align-items:center;margin-top:6px"><span>RM ${p}</span>${sold ? '<span class="pill r">Sold out</span>' : '<span class="btn p" style="padding:3px 12px">＋</span>'}</div></div>`;
S.M4_Cafe_Menu = cust('cafedash/customer/cafe.php?id=1', 'Cafés', `<div class="img" style="height:140px;margin-bottom:14px">café banner</div><div class="row" style="justify-content:space-between"><div><h1>Brew Lab</h1><p class="sub">Coffee · ★ 4.6 (128 reviews) · Setapak</p></div><div class="in" style="width:280px">🔍 Search this menu</div></div>
<div class="tabs"><span class="on">All</span><span>Coffee</span><span>Non-coffee</span><span>Pastry</span><span>Main</span></div>
<div class="row" style="margin-bottom:14px">${dish('Iced Latte', '11.90')}${dish('Mocha', '12.90')}${dish('Matcha Latte', '13.50', 1)}${dish('Americano', '8.90')}</div><div class="row">${dish('Croissant', '7.50')}${dish('Chicken Pie', '9.90')}${dish('Carbonara', '18.90')}${dish('Cheesecake', '12.00')}</div>`);
S.M4_Dish_Options = S.M4_Cafe_Menu.replace(/<\/div>$/, modal('Iced Latte — RM 11.90', `<div class="img" style="height:150px;margin-bottom:12px">dish photo</div><div class="sub">Double shot espresso with cold milk.</div><div class="row">${field('Sugar level', 'Normal', { sel: 1, cls: 'f1' })}${field('Ice level', 'Less', { sel: 1, cls: 'f1' })}</div>${field('Remark (optional)', 'No straw please')}
<div class="row" style="align-items:center;margin-top:12px"><span class="btn">−</span><b style="font-size:18px">2</b><span class="btn">＋</span><span class="f1"></span><span class="btn p">Add to cart · RM 23.80</span></div>`) + '</div>');
S.M4_Cart = cust('cafedash/customer/cart.php', '', `<h1>Your cart</h1><p class="sub">2 cafés · 4 items</p><div class="row"><div class="col f2">${[['Iced Latte', 'Less ice · Normal sugar', '2', '23.80'], ['Croissant', '', '1', '7.50'], ['Carbonara', 'No onion', '1', '18.90']].map(([n, o, q, t]) => `<div class="card row" style="align-items:center"><div class="img" style="width:70px;height:60px">img</div><div class="f1"><b>${n}</b><div class="sub" style="margin:0">${o}</div></div><span class="btn">−</span><b>${q}</b><span class="btn">＋</span><b style="width:80px;text-align:right">RM ${t}</b><span class="btn d">✕</span></div>`).join('')}<div><span class="btn d">Clear cart</span></div></div>
<div class="card f1"><h3 style="margin-top:0">Summary</h3><div class="row">${field('Voucher code', 'SAVE50', { cls: 'f1', err: 'Spend at least RM60.00 to use this voucher.' })}<span class="btn" style="margin-top:22px">Apply</span></div><div style="margin:8px 0"><u>Choose from my vouchers (2)</u></div>
<table style="margin:10px 0"><tr><td>Subtotal</td><td>RM 50.20</td></tr><tr><td>Discount</td><td>– RM 0.00</td></tr><tr><td>SST 6%</td><td>RM 3.01</td></tr><tr><th>Total</th><th>RM 53.21</th></tr></table><div class="btn p" style="display:block;text-align:center">Checkout</div></div></div>`);
S.M4_Checkout = cust('cafedash/customer/checkout.php', '', `<h1>Checkout</h1><p class="sub">Step 1 of 2 — then pay securely with Stripe.</p><div class="row"><div class="col f2"><div class="card"><h3 style="margin-top:0">Order type</h3><div class="row"><div class="card f1" style="border-width:3px"><b>🛵 Delivery</b><div class="sub" style="margin:0">30–40 min</div></div><div class="card f1"><b>🏃 Pickup</b><div class="sub" style="margin:0">Collect with QR code</div></div></div></div>
<div class="card"><h3 style="margin-top:0">Deliver to</h3>${['Home · 12, Jalan Genting Kelang, 53300 KL', 'Office · Menara TARUMT, 53300 KL'].map((a, i) => `<label style="font-weight:normal;margin:6px 0"><input type="radio" ${i ? '' : 'checked'}> ${a}</label>`).join('')}<u>＋ Add new address</u><div class="img" style="height:130px;margin-top:10px">map preview</div></div></div>
<div class="card f1"><h3 style="margin-top:0">Order summary</h3>${lines(4)}<table style="margin:10px 0"><tr><td>Subtotal</td><td>RM 50.20</td></tr><tr><td>Voucher WELCOME10</td><td>– RM 5.02</td></tr><tr><td>SST 6%</td><td>RM 2.71</td></tr><tr><th>Total</th><th>RM 47.89</th></tr></table><div class="btn p" style="display:block;text-align:center">Pay with Stripe →</div></div></div>`);

// ---------- M5 Delivery & dispatch
const ord = (id, st, cls, extra) => `<div class="card f1"><div class="row" style="justify-content:space-between"><b>Order #${id}</b><span class="pill ${cls}">${st}</span></div><div class="sub" style="margin:4px 0">Brew Lab · 3 items · RM 47.89</div>${lines(2)}<div style="margin-top:8px">${extra}</div></div>`;
S.M5_Manager_Deliveries = admin('cafedash/tracking/manager/deliveries.php', 'Deliveries', `<h1>Deliveries</h1><p class="sub">Assign couriers to ready orders and watch active deliveries.</p>${stats(['Ready for pickup', '2'], ['Assigned', '1'], ['Out for delivery', '3'], ['Couriers free', '14'])}
<h3>Ready for pickup</h3><div class="row" style="margin-bottom:14px">${ord(41, 'Ready for Pickup', 'b', '<span class="btn p">Assign Courier</span>')}${ord(42, 'Ready for Pickup', 'b', '<span class="btn p">Assign Courier</span>')}</div>
<h3>Active deliveries</h3><div class="row">${ord(39, 'Assigned · Raj', 'y', '<span class="btn">Reassign Courier</span> <span class="btn d">Remove Courier</span>')}${ord(38, 'Out for Delivery · Ali', 'g', '<span class="sub">Assignment can no longer be changed.</span>')}</div>`);
S.M5_Assign_Courier = S.M5_Manager_Deliveries.replace(/<\/div>$/, modal('Assign courier — Order #41', `${field('Search courier', 'Raj')}<div class="col" style="margin-top:10px">${['Raj Kumar · WXY 1234 · 0 active', 'Ali Hassan · VBN 5678 · 1 active', 'Mei Ling · JKL 9012 · 0 active'].map((c, i) => `<label style="font-weight:normal" class="card"><input type="radio" ${i ? '' : 'checked'}> ${c}</label>`).join('')}</div>${btns('<span class="btn">Cancel</span>', '<span class="btn p">Assign</span>')}`) + '</div>');
S.M5_Remove_Courier = S.M5_Manager_Deliveries.replace(/<\/div>$/, modal('Remove courier from Order #39?', `<p>The order goes back to <b>Ready for Pickup</b>.</p>${field('Reason (e.g. driver unavailable)', 'flu', { err: 'Give a reason of at least 5 characters.' })}${btns('<span class="btn">Cancel</span>', '<span class="btn d">Remove courier</span>')}`) + '</div>');
S.M5_Courier_Deliveries = staff('cafedash/tracking/courier/deliveries.php', 'Courier', `<h1>My deliveries</h1><p class="sub">Raj Kumar · WXY 1234 · sharing location ●</p><div class="row">${[['39', 'Assigned', 'y', '<span class="btn p">Start delivery (Out for Delivery)</span>'], ['36', 'Out for Delivery', 'g', '<span class="btn p">Mark Delivered</span>']].map(([id, st, c, b]) => `<div class="card f1"><div class="row" style="justify-content:space-between"><b>Order #${id}</b><span class="pill ${c}">${st}</span></div><div style="margin:8px 0">👤 sarah_lee · 012-345 6789<br>📍 12, Jalan Genting Kelang, 53300 KL<br>☕ Pick up at Brew Lab</div>${lines(3)}<div class="row" style="margin:8px 0"><span class="pill">PIN 4821</span><span class="pill">3 items</span></div><div class="img" style="height:150px;margin-bottom:10px">route map</div>${b} <span class="btn">💬 Chat</span></div>`).join('')}</div>`);
S.M5_Live_Tracking = cust('cafedash/tracking/customer/track.php?order=36', 'My orders', `<div class="row"><div class="f2"><h1>Order #36 is on the way</h1><p class="sub">Courier Raj · WXY 1234 · ETA <b>12 min</b></p>
<div class="map" style="height:520px"><div class="dot" style="left:120px;top:380px;background:#333"></div><span class="note" style="left:90px;top:410px">café</span><div class="dot" style="left:380px;top:240px;background:#ffd34d"></div><span class="note" style="left:350px;top:270px">courier (live)</span><div class="dot" style="left:640px;top:90px;background:#fff"></div><span class="note" style="left:620px;top:120px">home</span>
<svg width="100%" height="100%" style="position:absolute;left:0;top:0"><polyline points="131,391 391,251 651,101" fill="none" stroke="#333" stroke-width="3" stroke-dasharray="8 6"/></svg></div></div>
<div class="card f1"><h3 style="margin-top:0">Progress</h3>${['✔ Order placed 12:01', '✔ Accepted 12:03', '✔ Preparing 12:05', '✔ Ready for pickup 12:18', '✔ Courier assigned 12:20', '● Out for delivery 12:24', '○ Delivered'].map((s) => `<div style="margin:8px 0">${s}</div>`).join('')}<hr><b>Delivery PIN: 4821</b><div class="sub">Tell the courier this PIN.</div><span class="btn">💬 Chat with courier</span></div></div>`);

// ---------- M6 Kitchen
const ticket = (id, st, btn) => `<div class="card" style="margin-bottom:10px"><div class="row" style="justify-content:space-between"><b>#${id}</b><span class="sub" style="margin:0">4 min ago · Delivery</span></div><div>2× Iced Latte <span class="sub">(less ice)</span><br>1× Croissant<br><i style="font-size:12px">“No straw please”</i></div><div style="margin-top:8px">${btn}</div></div>`;
S.M6_Kitchen_Queue = staff('cafedash/tracking/kitchen/orders.php', 'Kitchen · Brew Lab', `<h1>Kitchen queue</h1><p class="sub">Brew Lab · auto-refreshes every 10 s</p><div class="row">
<div class="f1"><h3>New (2)</h3>${ticket(43, 'Pending', '<span class="btn p">Accept</span> <span class="btn d">Cancel ticket</span>')}${ticket(44, 'Pending', '<span class="btn p">Accept</span> <span class="btn d">Cancel ticket</span>')}</div>
<div class="f1"><h3>Preparing (1)</h3>${ticket(41, 'Preparing', '<span class="btn p">Mark ready</span> <span class="btn d">Cancel ticket</span>')}</div>
<div class="f1"><h3>Ready (1)</h3>${ticket(40, 'Ready', '<span class="pill b">Waiting for courier</span>')}</div></div><div class="toast">✅ Order #41 is now Preparing.</div>`);
S.M6_Cancel_Ticket = S.M6_Kitchen_Queue.replace(/<\/div>$/, modal('Cancel ticket #43?', `<p>The customer is refunded in full and told the reason.</p>${field('Reason (e.g. out of fresh milk)', 'milk', { err: 'Give a reason of at least 5 characters.' })}${btns('<span class="btn">Keep ticket</span>', '<span class="btn d">Cancel ticket</span>')}`) + '</div>');

// ---------- M7 Food menu
S.M7_Home_and_Search = cust('cafedash/customer/home.php?q=latte', 'Home', `<div class="img" style="height:150px;margin-bottom:14px">hero banner – “Good coffee, delivered”</div><div class="row" style="margin-bottom:12px"><div class="in f1" style="color:#222">🔍 latte</div><div class="in sel" style="width:180px">All categories</div><span class="btn p">Search</span></div>
<p class="sub">6 dishes match “latte”</p><div class="row" style="margin-bottom:14px">${dish('Iced Latte · Brew Lab', '11.90')}${dish('Hot Latte · Bean There', '10.50')}${dish('Matcha Latte · Brew Lab', '13.50', 1)}${dish('Oat Latte · Kopi Kita', '12.90')}</div>
<h3>Top cafés</h3><div class="row">${['Brew Lab ★4.6', 'Bean There ★4.4', 'Kopi Kita ★4.3', 'Daily Grind ★4.1'].map((c) => `<div class="card f1"><div class="img" style="height:70px">logo</div><b>${c}</b></div>`).join('')}</div>`);
S.M7_Admin_Menu = admin('cafedash/admin/restaurants.php', 'Restaurants', `<div class="row" style="justify-content:space-between"><div><h1>Restaurants</h1><p class="sub">Cafés and their menus.</p></div><span class="btn p">＋ Add café</span></div>
<div class="row"><div class="card" style="width:260px">${['Brew Lab', 'Bean There', 'Kopi Kita', 'Daily Grind', 'Leaf & Bean'].map((c, i) => `<div style="padding:8px;border-radius:6px;${i ? '' : 'border:2px solid #333;font-weight:bold'}">${c}</div>`).join('')}</div>
<div class="f1"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h3 style="margin:0">Brew Lab — menu (12 dishes)</h3><span class="btn p">＋ Add dish</span></div>
${tbl(['Dish', 'Category', 'Price', 'Availability', ''], [['Iced Latte', 'Coffee', 'RM 11.90', '<span class="pill g">In stock</span>', '<span class="btn">Edit</span> <span class="btn d">Delete</span>'], ['Matcha Latte', 'Non-coffee', 'RM 13.50', '<span class="pill r">Sold out</span>', '<span class="btn">Edit</span> <span class="btn d">Delete</span>'], ['Croissant', 'Pastry', 'RM 7.50', '<span class="pill g">In stock</span>', '<span class="btn">Edit</span> <span class="btn d">Delete</span>'], ['Carbonara', 'Main', 'RM 18.90', '<span class="pill g">In stock</span>', '<span class="btn">Edit</span> <span class="btn d">Delete</span>']])}</div></div>`);
S.M7_Dish_Form = S.M7_Admin_Menu.replace(/<\/div>$/, modal('Add dish — Brew Lab', `<div class="row"><div class="img" style="width:150px;height:150px">upload photo</div><div class="col f1">${field('Dish name', 'Iced Latte', { err: 'This café already has a dish with this name.' })}<div class="row">${field('Category', 'Coffee', { sel: 1, cls: 'f1' })}${field('Price (RM)', '11.90', { cls: 'f1' })}</div></div></div>${field('Description', 'Double shot espresso with cold milk.', { ta: 1 })}${field('Availability', 'In stock', { sel: 1 })}${btns('<span class="btn">Cancel</span>', '<span class="btn p">Save</span>')}`, 640) + '</div>');
S.M7_Delete_Dish = S.M7_Admin_Menu.replace(/<\/div>$/, modal('Delete Croissant?', `<p>The dish is removed from the menu. Past receipts keep its name and price.</p>${btns('<span class="btn">Cancel</span>', '<span class="btn d">Delete</span>')}`, 460) + '</div>');

// ---------- M8 Feedback
S.M8_Rate_Order = cust('cafedash/customer/orders.php', 'My orders', `<h1>My orders</h1><div class="card">${lines(4)}</div>` + modal('Rate order #36 — Brew Lab', `<div style="font-size:34px;letter-spacing:6px">★★★★☆</div><div class="msg" style="display:none"></div>${field('Your review', 'Good', { ta: 1, err: 'Please write at least 10 characters.' })}<div class="sub">You can edit your review for 24 hours.</div>${btns('<span class="btn">Cancel</span>', '<span class="btn p">Submit review</span>')}`));
S.M8_My_Reviews = cust('cafedash/customer/reviews.php', '', `<h1>My reviews</h1><p class="sub">Reviews you wrote and replies from CafeDash.</p>${[['Brew Lab', '★★★★☆', 'Latte was great but arrived a bit late.', 'Sorry about the wait! We have added more couriers at lunchtime. — CafeDash', 'Resolved', 'g', 1], ['Kopi Kita', '★★★★★', 'Best kopi in Setapak, still hot on arrival.', '', 'Pending', 'y', 0]].map(([c, s, t, r, st, cls, e]) => `<div class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><b>${c} · Order #3${e ? 6 : 1}</b><span class="pill ${cls}">${st}</span></div><div style="font-size:20px">${s}</div><div>${t}</div>${r ? `<div class="card" style="margin-top:8px;background:#f4f4f4">💬 ${r}</div>` : ''}<div style="margin-top:8px">${e ? '<span class="sub">Edit window closed</span>' : '<span class="btn">Edit review (18 h left)</span>'}</div></div>`).join('')}`);
S.M8_Admin_Reviews = admin('cafedash/admin/reviews.php', 'Reviews', `<h1>Reviews</h1><p class="sub">Reply to customers, track issues and hide abuse.</p>${stats(['Average rating', '4.4 ★'], ['Pending issues', '3'], ['Resolved', '21'], ['Hidden', '1'])}
<div class="row" style="margin-bottom:12px"><div class="in f1">🔍 Search comment or customer</div><div class="in sel" style="width:150px">All ratings</div><div class="in sel" style="width:150px">All statuses</div><div class="in sel" style="width:150px">All cafés</div></div>
${tbl(['Customer', 'Café', 'Rating', 'Comment', 'Status', 'Visibility', ''], [['sarah_lee', 'Brew Lab', '★★★★☆', 'Latte was great but arrived a bit late.', '<span class="pill y">Investigating</span>', 'Visible', '<span class="btn">Reply</span> <span class="btn">Hide</span>'], ['john88', 'Kopi Kita', '★☆☆☆☆', '(abusive language)', '<span class="pill">Pending</span>', '<span class="pill r">Hidden</span>', '<span class="btn">Reply</span> <span class="btn">Restore</span>']])}`);
S.M8_Reply_Review = S.M8_Admin_Reviews.replace(/<\/div>$/, modal('Reply to sarah_lee', `<div class="card" style="background:#f4f4f4">★★★★☆ “Latte was great but arrived a bit late.”</div>${field('Reply to the customer', '', { ta: 1, err: 'Write a reply for the customer.' })}${field('Issue status', 'Resolved', { sel: 1 })}${btns('<span class="btn">Cancel</span>', '<span class="btn p">Save reply</span>')}`) + '</div>');

// ---------- M9 Bills & history
const receipt = `<div style="text-align:center"><b>☕ CafeDash</b><div class="sub" style="margin:0">Receipt · Order #36 · 9 Dec 2026 12:01</div></div><hr>${tbl(['Item', 'Qty', 'Price'], [['Iced Latte (less ice)', '2', 'RM 23.80'], ['Croissant', '1', 'RM 7.50'], ['Carbonara', '1', 'RM 18.90']])}<table style="margin-top:8px"><tr><td>Subtotal</td><td>RM 50.20</td></tr><tr><td>Voucher WELCOME10</td><td>– RM 5.02</td></tr><tr><td>SST 6%</td><td>RM 2.71</td></tr><tr><th>Total paid (Visa ••4242)</th><th>RM 47.89</th></tr></table>`;
S.M9_Order_Success_Receipt = cust('cafedash/customer/order_success.php', '', `<div style="display:flex;justify-content:center"><div class="card" style="width:560px"><div style="text-align:center;font-size:40px">✅</div><h1 style="text-align:center">Thank you! Order placed.</h1><p class="sub" style="text-align:center">You will earn 48 points when it is delivered.</p>${receipt}${btns('<span class="btn">🖨 Print receipt</span>', '<span class="btn p">Track order</span>')}</div></div>`);
S.M9_My_Orders = cust('cafedash/customer/orders.php', 'My orders', `<h1>My orders</h1><p class="sub">Your order history and receipts.</p><div class="row" style="margin-bottom:6px"><div class="in f1">🔍 Order ID or café</div><div class="in sel" style="width:170px">All statuses</div>${field('From', '01/12/2026', { cls: '' })}${field('To', '30/11/2026', { err: 'The end date is before the start date.' })}</div><p class="sub">Showing 3 of 18 orders</p>
${[['#36', 'Brew Lab', 'Delivered', 'g', 'RM 47.89'], ['#35', 'Kopi Kita', 'Cancelled · refunded', 'r', 'RM 22.40'], ['#34', 'Bean There', 'Delivered', 'g', 'RM 31.10']].map(([id, c, st, cls, t]) => `<div class="card row" style="align-items:center;margin-bottom:10px"><b style="width:60px">${id}</b><div class="f1">${c}<div class="sub" style="margin:0">8 Dec 2026 · 3 items</div></div><span class="pill ${cls}">${st}</span><b style="width:100px;text-align:right">${t}</b><span class="btn">Receipt</span><span class="btn">Rate</span></div>`).join('')}`);
S.M9_Admin_Bills = admin('cafedash/admin/bills.php', 'Bills & receipts', `<h1>Bills & receipts</h1><p class="sub">Search, annotate and archive customer bills.</p>${stats(['Active bills', '15'], ['Paid', '12'], ['Revenue', 'RM 612.40'], ['Refunded', '2'], ['Archived', '1'])}
<div class="row" style="margin-bottom:12px"><div class="in f1">🔍 Order ID, customer name or email</div><div class="in sel" style="width:140px">All statuses</div><div class="in" style="width:130px">From</div><div class="in" style="width:130px">To</div><div class="in sel" style="width:130px">Newest</div><label style="margin-top:8px"><input type="checkbox"> Archived</label></div>
${tbl(['Order', 'Customer', 'Date', 'Total', 'Status', 'Note', ''], [['#36', 'sarah_lee', '9 Dec 2026', 'RM 47.89', '<span class="pill g">Paid</span>', 'Corporate claim', menu], ['#35', 'pao', '8 Dec 2026', 'RM 22.40', '<span class="pill r">Refunded</span>', '—', menu], ['#34', 'pao', '8 Dec 2026', 'RM 31.10', '<span class="pill g">Paid</span>', '—', menu]])}
<div class="card" style="position:absolute;right:60px;top:470px;width:260px"><b>Row menu</b><div class="col" style="margin-top:8px"><span>🧾 View receipt</span><span>✏️ Edit note / re-issue receipt</span><span>🗄 Archive</span><span>♻ Restore</span></div></div>`);
S.M9_Bill_Receipt = S.M9_Admin_Bills.replace(/<\/div>$/, modal('Bill #36', receipt + btns('<span class="btn">🖨 Print</span>', '<span class="btn p">Close</span>'), 520) + '</div>');
S.M9_Bill_Note = S.M9_Admin_Bills.replace(/<\/div>$/, modal('Edit note — Bill #36', `${field('Billing note', 'ok', { ta: 1, err: 'Use 3–255 characters, or leave it empty.' })}<label style="font-weight:normal"><input type="checkbox" checked> Re-issue the receipt (paid bills only)</label>${btns('<span class="btn">Cancel</span>', '<span class="btn p">Save</span>')}`) + '</div>');
S.M9_Archive_Bill = S.M9_Admin_Bills.replace(/<\/div>$/, modal('Archive bill #36?', `<p>Archived bills are hidden from the customer’s order history. You can restore them later.</p><div class="card" style="border-color:#c00;color:#c00">Only refunded or failed bills, or bills older than 1 year, can be archived.</div>${btns('<span class="btn">Cancel</span>', '<span class="btn d">Archive</span>')}`, 520) + '</div>');

/* ------------------------------------------------------------------ render */
const filter = process.argv[2] ? new RegExp(process.argv[2]) : null;
const pg = await launch({ width: 1320, height: 900, scale: 1.5, port: 9335 });
const html = join(here, '_wire.html');
for (const [name, body] of Object.entries(S)) {
	if (filter && !filter.test(name)) continue;
	writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${CSS}</style><div id="w" style="display:inline-block;padding:16px">${body}</div>`);
	await pg.goto(pathToFileURL(html).href, 250);
	const box = await pg.eval(`(() => { const r = document.getElementById('w').getBoundingClientRect(); return { x: r.x, y: r.y, width: Math.ceil(r.width), height: Math.ceil(r.height) }; })()`);
	await pg.shot(join(outDir, name + '.png'), { clip: box });
	console.log('saved', name, box.width + 'x' + box.height);
}
await pg.close();
